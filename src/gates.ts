import type axe from "axe-core";
import { contrast, over, parseColor, type Color } from "./color.ts";
import { parseCss, type Declaration } from "./css.ts";
import { selector, type Page } from "./page.ts";

export interface Finding {
  file: string;
  selector: string;
  message: string;
  /** Empty for a best practice that is not a WCAG failure by itself. */
  wcag: string[];
  rule: string;
}
/** What one gate saw on one page. `undecided` means: not a pass, a person or a browser has to look. */
export interface Outcome {
  checked: number;
  findings: Finding[];
  undecided: string[];
  /** The criteria that something on this page was checked for. */
  evaluated: string[];
}
export interface Gate {
  name: string;
  about: string;
  wcag: string[];
  /** What was missing when there was nothing to check. */
  subject: string;
  rules?: string[];
  check?: (page: Page) => Outcome;
}

const CLICK = /^(onclick|x-on:click|@click|ng-click)(\.|$)/;
const KEYS = /^(onkey(down|up|press)|x-on:key|@key|ng-key)/;
const NATIVE = "a[href],area[href],button,input,select,textarea,summary,label,option,audio,video";

const empty = (): Outcome => ({ checked: 0, findings: [], undecided: [], evaluated: [] });

function keyboard({ file, window }: Page): Outcome {
  const out = empty();
  const add = (element: Element, message: string, sc: string, rule: string) =>
    out.findings.push({ file, selector: selector(element), message, wcag: [sc], rule });
  for (const element of window.document.body.querySelectorAll("*")) {
    const names = element.getAttributeNames();
    const clickable = names.some((name) => CLICK.test(name));
    const native = element.matches(NATIVE);
    const tabindex = Number(element.getAttribute("tabindex") ?? Number.NaN);
    if (!clickable && !native && Number.isNaN(tabindex)) continue;
    out.checked++;
    out.evaluated = ["2.1.1", "2.4.3"];
    if (tabindex > 0) add(element, `tabindex="${tabindex}" moves this element out of the page order; use 0`, "2.4.3", "tabindex-positive");
    if (clickable && !native) {
      const missing = [
        !element.hasAttribute("role") && "role",
        Number.isNaN(tabindex) && "tabindex",
        !names.some((name) => KEYS.test(name)) && "key handler",
      ].filter(Boolean);
      if (missing.length) add(element, `<${element.localName}> has a click handler but no ${missing.join(", no ")}; use a <button>`, "2.1.1", "click-without-keyboard");
    }
  }
  return out;
}

/** Own checks: the axe-core rules for media need a rendered page and would pass here without looking. */
function media({ file, window }: Page): Outcome {
  const out = empty();
  for (const element of window.document.body.querySelectorAll("video,audio,blink,marquee")) {
    const add = (message: string, sc: string, rule: string) => out.findings.push({ file, selector: selector(element), message, wcag: [sc], rule });
    out.checked++;
    if (element.matches("blink,marquee")) out.evaluated.push("2.2.2");
    if (element.matches("[autoplay]")) out.evaluated.push("1.4.2");
    if (element.matches("video:not([muted])")) out.evaluated.push("1.2.2");
    if (element.matches("blink,marquee")) add(`<${element.localName}> moves and can't be paused`, "2.2.2", "moving-text");
    if (element.matches("[autoplay]:not([muted]):not([controls])")) {
      add(`<${element.localName}> starts with sound and has no controls (allowed only up to 3 seconds)`, "1.4.2", "autoplay-sound");
    }
    if (element.matches("video:not([muted])") && !element.querySelector('track[kind="captions" i]')) {
      out.undecided.push(`${selector(element)} has no captions track: check by hand that its speech has captions (1.2.2)`);
    }
  }
  return out;
}

const OUTLINE_OFF = /^(none|0(px)?)\b/;
const INDICATOR = /^(outline|outline-style|border(-(top|right|bottom|left|block|inline).*|-color|-width|-style)?|background|background-color|text-decoration.*)$/;

function showsFocus({ prop, value }: Declaration): boolean {
  if (/\btransparent\b/.test(value)) return false;
  return prop === "box-shadow" ? !value.startsWith("none") : INDICATOR.test(prop) && !OUTLINE_OFF.test(value);
}

function focusStyle({ file, css, cssProblems }: Page): Outcome {
  const rules = parseCss(css).filter((rule) => !rule.selector.startsWith("@"));
  const visible = new Set<string>();
  const removed: { name: string; base: string }[] = [];
  for (const rule of rules) {
    const parent = rule.parents.findLast((selector) => !selector.startsWith("@"));
    const full = !parent ? rule.selector : rule.selector.includes("&") ? rule.selector.replaceAll("&", parent) : `${parent} ${rule.selector}`;
    for (const name of full.split(",").map((part) => part.trim())) {
      const focus = /:focus(-visible)?(?![\w-])/.test(name);
      if (/:not\(:focus-visible\)/.test(name)) continue;
      const base = name.replace(/:focus(-visible)?(?![\w-])/g, "") || "*";
      const off = rule.declarations.some((d) => /^outline(-style|-width)?$/.test(d.prop) && OUTLINE_OFF.test(d.value));
      const on = rule.declarations.some(showsFocus);
      if (focus && on) visible.add(base);
      else if (off) removed.push({ name, base });
    }
  }
  return {
    checked: rules.length,
    undecided: cssProblems,
    evaluated: rules.length ? ["2.4.7"] : [],
    findings: removed
      .filter(({ base }) => !visible.has(base) && !visible.has("*"))
      .map(({ name }) => ({ file, selector: name, message: "The outline is removed and no focus style for this selector replaces it", wcag: ["2.4.7"], rule: "focus-outline-removed" })),
  };
}

const WHITE: Color = { r: 255, g: 255, b: 255, a: 1 };

/** The colour behind an element, or undefined when a picture, a gradient or an unknown colour is involved. */
function background(element: Element, page: Page): Color | undefined {
  const layers: Color[] = [];
  for (let node: Element | null = element; node; node = node.parentElement) {
    const style = page.window.getComputedStyle(node);
    if (style.backgroundImage && style.backgroundImage !== "none") return;
    if (style.opacity && Number(style.opacity) !== 1) return;
    const color = parseColor(style.backgroundColor);
    if (!color) return;
    layers.push(color);
    if (color.a === 1) break;
  }
  return layers.reduceRight((under, layer) => over(layer, under), WHITE);
}

function textContrast(page: Page): Outcome {
  const { file, window, cssProblems } = page;
  const out: Outcome = { ...empty(), undecided: [...cssProblems] };
  const elements = new Set<Element>();
  const walker = window.document.createTreeWalker(window.document.body, window.NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const parent = walker.currentNode.parentElement;
    if (parent && walker.currentNode.nodeValue?.trim()) elements.add(parent);
  }
  let unknown = 0;
  let first = "";
  for (const element of elements) {
    if (element.closest("script,style,noscript,template,title,option,[hidden],[disabled],[aria-disabled=true]")) continue;
    if (!visible(element, page)) continue;
    const style = window.getComputedStyle(element);
    const text = parseColor(style.color);
    const behind = background(element, page);
    if (!text || !behind) {
      unknown++;
      first ||= selector(element);
      continue;
    }
    out.checked++;
    out.evaluated = ["1.4.3"];
    const size = Number.parseFloat(style.fontSize);
    const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
    const ratio = contrast(over(text, behind), behind);
    if (ratio < (large ? 3 : 4.5)) {
      // Cut, don't round: 4.497 must not be shown as 4.5.
      const shown = Math.floor(ratio * 100) / 100;
      out.findings.push({ file, selector: selector(element), message: `Text contrast is ${shown}:1, it needs ${large ? "3" : "4.5"}:1`, wcag: ["1.4.3"], rule: "text-contrast" });
    }
  }
  if (unknown) out.undecided.push(`${unknown} text element(s) with a picture, gradient, opacity or unknown colour, first: ${first}`);
  return out;
}

function visible(element: Element, page: Page): boolean {
  if (page.window.getComputedStyle(element).visibility === "hidden") return false;
  for (let node: Element | null = element; node; node = node.parentElement) {
    if (page.window.getComputedStyle(node).display === "none") return false;
  }
  return true;
}

export const gates: Gate[] = [
  {
    name: "page", about: "title, language, zoom, timed refresh, a way past repeated blocks", subject: "page",
    wcag: ["1.4.4", "2.2.1", "2.4.1", "2.4.2", "3.1.1", "3.1.2"],
    rules: ["document-title", "html-has-lang", "html-lang-valid", "html-xml-lang-mismatch", "valid-lang", "bypass", "meta-viewport", "meta-refresh"],
  },
  {
    name: "names", about: "images, links, buttons and frames have a name", subject: "images, links, buttons or frames",
    wcag: ["1.1.1", "2.4.4", "4.1.2"],
    rules: ["image-alt", "input-image-alt", "area-alt", "object-alt", "svg-img-alt", "role-img-alt", "button-name", "input-button-name", "link-name", "frame-title", "summary-name", "aria-command-name"],
  },
  {
    name: "structure", about: "headings, lists and tables are marked up as such", subject: "headings, lists or tables",
    wcag: ["1.3.1"],
    rules: ["heading-order", "empty-heading", "list", "listitem", "definition-list", "dlitem", "td-headers-attr", "th-has-data-cells"],
  },
  {
    name: "forms", about: "form fields have a label, autocomplete values are valid", subject: "form fields",
    wcag: ["1.3.5", "3.3.2", "4.1.2"],
    rules: ["label", "select-name", "form-field-multiple-labels", "autocomplete-valid", "aria-input-field-name", "aria-toggle-field-name"],
  },
  {
    name: "aria", about: "roles and aria-* attributes are valid and complete", subject: "roles or aria-* attributes",
    wcag: ["1.1.1", "1.3.1", "4.1.2"],
    rules: ["aria-allowed-attr", "aria-required-attr", "aria-required-children", "aria-required-parent", "aria-roles", "aria-valid-attr", "aria-valid-attr-value", "aria-hidden-focus", "aria-prohibited-attr", "aria-conditional-attr", "aria-deprecated-role", "aria-dialog-name", "aria-meter-name", "aria-progressbar-name", "aria-tooltip-name", "aria-tab-name", "duplicate-id-aria", "nested-interactive"],
  },
  { name: "media", about: "captions, sound that starts by itself, blink and marquee", subject: "video, audio, blink or marquee", wcag: ["1.2.2", "1.4.2", "2.2.2"], check: media },
  { name: "keyboard", about: "click handlers sit on real controls, no positive tabindex", subject: "interactive elements", wcag: ["2.1.1", "2.4.3"], check: keyboard },
  { name: "focus-style", about: "the CSS does not remove the focus outline without a replacement", subject: "CSS rules", wcag: ["2.4.7"], check: focusStyle },
  { name: "contrast", about: "text contrast from the cascade, default theme", subject: "visible text", wcag: ["1.4.3"], check: textContrast },
];

/** axe tags look like "wcag412" or "wcag1410". */
export function criteriaFromTags(tags: string[]): string[] {
  return tags.flatMap((tag) => {
    const match = /^wcag(\d)(\d)(\d{1,2})$/.exec(tag);
    return match ? [`${match[1]}.${match[2]}.${match[3]}`] : [];
  });
}

export async function runAxe(page: Page, wanted: Gate[]): Promise<Map<string, Outcome>> {
  const out = new Map<string, Outcome>(wanted.map((gate) => [gate.name, empty()]));
  const owner = new Map(wanted.flatMap((gate) => (gate.rules ?? []).map((rule) => [rule, gate.name] as const)));
  if (!owner.size) return out;
  const { default: engine } = await import("axe-core");
  page.window.eval(engine.source);
  const results: axe.AxeResults = await page.window.axe.run(page.window.document, {
    runOnly: { type: "rule", values: [...owner.keys()] },
    iframes: false,
    resultTypes: ["violations", "incomplete", "passes"],
  });
  for (const kind of ["passes", "violations", "incomplete"] as const) {
    for (const rule of results[kind]) {
      const outcome = out.get(owner.get(rule.id) ?? "");
      if (!outcome) continue;
      outcome.checked += rule.nodes.length;
      if (rule.nodes.length) outcome.evaluated.push(...criteriaFromTags(rule.tags));
      if (kind === "incomplete") outcome.undecided.push(`${rule.id}: axe-core could not decide (${rule.nodes.map((node) => node.target.join(" ")).join(", ") || "rule error"})`);
      if (kind !== "violations") continue;
      for (const node of rule.nodes) {
        outcome.findings.push({ file: page.file, selector: node.target.join(" "), message: rule.help, wcag: criteriaFromTags(rule.tags), rule: rule.id });
      }
    }
  }
  return out;
}

declare module "jsdom" {
  interface DOMWindow { axe: typeof axe; eval(code: string): void }
}
