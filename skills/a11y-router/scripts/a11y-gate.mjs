#!/usr/bin/env node
var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/color.ts
function parseColor(value) {
  const match = /^(rgba?|color)\((?:srgb )?([^()]+)\)$/.exec(value.trim());
  if (!match || match[1] === "color" && !value.includes("(srgb ")) return;
  const parts = match[2].split(/[\s,/]+/).filter(Boolean).map((n) => n.endsWith("%") ? Number(n.slice(0, -1)) / 100 : Number(n));
  if (parts.length < 3 || parts.some(Number.isNaN)) return;
  const scale = match[1] === "color" ? 255 : 1;
  return { r: parts[0] * scale, g: parts[1] * scale, b: parts[2] * scale, a: parts[3] ?? 1 };
}
function over(top, under) {
  const mix = (a, b) => a * top.a + b * (1 - top.a);
  return { r: mix(top.r, under.r), g: mix(top.g, under.g), b: mix(top.b, under.b), a: 1 };
}
function luminance({ r, g, b }) {
  const [x, y, z] = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * x + 0.7152 * y + 0.0722 * z;
}
function contrast(a, b) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}
var init_color = __esm({
  "src/color.ts"() {
    "use strict";
  }
});

// src/css.ts
function parseCss(css) {
  const rules = [];
  const stack = [];
  let text2 = "";
  let parens = 0;
  const declaration = () => {
    const colon = text2.indexOf(":");
    const rule = stack.at(-1);
    if (rule && colon > 0) {
      rule.declarations.push({ prop: text2.slice(0, colon).trim().toLowerCase(), value: text2.slice(colon + 1).trim() });
    }
    text2 = "";
  };
  for (let i = 0; i < css.length; i++) {
    const char = css[i];
    if (char === "/" && css[i + 1] === "*") {
      const end = css.indexOf("*/", i + 2);
      i = end < 0 ? css.length : end + 1;
      text2 += " ";
    } else if (char === '"' || char === "'") {
      let end = i + 1;
      while (end < css.length && css[end] !== char) end += css[end] === "\\" ? 2 : 1;
      text2 += css.slice(i, end + 1);
      i = end;
    } else if (char === "{" && !parens) {
      const rule = { selector: text2.trim().replace(/\s+/g, " "), parents: stack.map((r) => r.selector), declarations: [] };
      rules.push(rule);
      stack.push(rule);
      text2 = "";
    } else if (char === ";" && !parens) {
      declaration();
    } else if (char === "}" && !parens) {
      declaration();
      stack.pop();
    } else {
      if (char === "(") parens++;
      if (char === ")" && parens) parens--;
      text2 += char;
    }
  }
  return rules;
}
var init_css = __esm({
  "src/css.ts"() {
    "use strict";
  }
});

// src/page.ts
import { readFileSync, realpathSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";
function localFile(root, page, href) {
  if (/^([a-z][a-z\d+.-]*:|\/\/)/i.test(href)) return;
  try {
    const path = decodeURIComponent(href.replace(/[?#].*$/s, ""));
    const real = realpathSync(path.startsWith("/") ? join(root, path) : resolve(dirname(page), path));
    return real.startsWith(realpathSync(root) + sep) ? real : void 0;
  } catch {
    return;
  }
}
async function loadPage(file, root) {
  const { JSDOM, VirtualConsole } = await import("jsdom");
  const cssProblems = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", (error) => {
    if (/stylesheet/i.test(error.message)) cssProblems.push("a stylesheet could not be parsed");
  });
  const { window } = new JSDOM(readFileSync(file), { url: "https://page.invalid/", runScripts: "outside-only", virtualConsole });
  const { document } = window;
  for (const link of document.querySelectorAll('link[rel~="stylesheet" i]')) {
    if (/^\s*print\s*$/i.test(link.media)) continue;
    const href = link.getAttribute("href") ?? "";
    const path = localFile(root, file, href);
    if (!path) {
      cssProblems.push(`stylesheet not read: ${href || "(no href)"}`);
      continue;
    }
    const style = document.createElement("style");
    style.textContent = readFileSync(path, "utf8");
    link.replaceWith(style);
  }
  let css = "";
  for (const style of document.querySelectorAll("style")) css += `${style.textContent}
`;
  for (const element of document.querySelectorAll("[style]")) css += `${selector(element)}{${element.getAttribute("style")}}
`;
  if (/@import\b/i.test(css.replace(/\/\*[\s\S]*?\*\//g, ""))) cssProblems.push("@import is not followed");
  return { file, window, css, cssProblems };
}
function selector(element) {
  const parts = [];
  for (let node = element; node && parts.length < 4; node = node.parentElement) {
    const name = node.localName;
    if (node.id && /^[\w-]+$/.test(node.id)) {
      parts.unshift(`#${node.id}`);
      break;
    }
    const same = [...node.parentElement?.children ?? []].filter((sibling) => sibling.localName === name);
    parts.unshift(same.length > 1 ? `${name}:nth-of-type(${same.indexOf(node) + 1})` : name);
  }
  return parts.join(" > ");
}
var init_page = __esm({
  "src/page.ts"() {
    "use strict";
  }
});

// src/gates.ts
var gates_exports = {};
__export(gates_exports, {
  criteriaFromTags: () => criteriaFromTags,
  gates: () => gates,
  runAxe: () => runAxe
});
function keyboard({ file, window }) {
  const out = empty();
  const add = (element, message, sc, rule) => out.findings.push({ file, selector: selector(element), message, wcag: [sc], rule });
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
        !names.some((name) => KEYS.test(name)) && "key handler"
      ].filter(Boolean);
      if (missing.length) add(element, `<${element.localName}> has a click handler but no ${missing.join(", no ")}; use a <button>`, "2.1.1", "click-without-keyboard");
    }
  }
  return out;
}
function media({ file, window }) {
  const out = empty();
  for (const element of window.document.body.querySelectorAll("video,audio,blink,marquee")) {
    const add = (message, sc, rule) => out.findings.push({ file, selector: selector(element), message, wcag: [sc], rule });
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
function showsFocus({ prop, value }) {
  if (/\btransparent\b/.test(value)) return false;
  return prop === "box-shadow" ? !value.startsWith("none") : INDICATOR.test(prop) && !OUTLINE_OFF.test(value);
}
function focusStyle({ file, css, cssProblems }) {
  const rules = parseCss(css).filter((rule) => !rule.selector.startsWith("@"));
  const visible2 = /* @__PURE__ */ new Set();
  const removed = [];
  for (const rule of rules) {
    const parent = rule.parents.findLast((selector2) => !selector2.startsWith("@"));
    const full = !parent ? rule.selector : rule.selector.includes("&") ? rule.selector.replaceAll("&", parent) : `${parent} ${rule.selector}`;
    for (const name of full.split(",").map((part) => part.trim())) {
      const focus = /:focus(-visible)?(?![\w-])/.test(name);
      if (/:not\(:focus-visible\)/.test(name)) continue;
      const base = name.replace(/:focus(-visible)?(?![\w-])/g, "") || "*";
      const off = rule.declarations.some((d) => /^outline(-style|-width)?$/.test(d.prop) && OUTLINE_OFF.test(d.value));
      const on = rule.declarations.some(showsFocus);
      if (focus && on) visible2.add(base);
      else if (off) removed.push({ name, base });
    }
  }
  return {
    checked: rules.length,
    undecided: cssProblems,
    evaluated: rules.length ? ["2.4.7"] : [],
    findings: removed.filter(({ base }) => !visible2.has(base) && !visible2.has("*")).map(({ name }) => ({ file, selector: name, message: "The outline is removed and no focus style for this selector replaces it", wcag: ["2.4.7"], rule: "focus-outline-removed" }))
  };
}
function background(element, page) {
  const layers = [];
  for (let node = element; node; node = node.parentElement) {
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
function textContrast(page) {
  const { file, window, cssProblems } = page;
  const out = { ...empty(), undecided: [...cssProblems] };
  const elements = /* @__PURE__ */ new Set();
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
    const text2 = parseColor(style.color);
    const behind = background(element, page);
    if (!text2 || !behind) {
      unknown++;
      first ||= selector(element);
      continue;
    }
    out.checked++;
    out.evaluated = ["1.4.3"];
    const size = Number.parseFloat(style.fontSize);
    const large = size >= 24 || size >= 18.66 && Number(style.fontWeight) >= 700;
    const ratio = contrast(over(text2, behind), behind);
    if (ratio < (large ? 3 : 4.5)) {
      const shown = Math.floor(ratio * 100) / 100;
      out.findings.push({ file, selector: selector(element), message: `Text contrast is ${shown}:1, it needs ${large ? "3" : "4.5"}:1`, wcag: ["1.4.3"], rule: "text-contrast" });
    }
  }
  if (unknown) out.undecided.push(`${unknown} text element(s) with a picture, gradient, opacity or unknown colour, first: ${first}`);
  return out;
}
function visible(element, page) {
  if (page.window.getComputedStyle(element).visibility === "hidden") return false;
  for (let node = element; node; node = node.parentElement) {
    if (page.window.getComputedStyle(node).display === "none") return false;
  }
  return true;
}
function criteriaFromTags(tags) {
  return tags.flatMap((tag) => {
    const match = /^wcag(\d)(\d)(\d{1,2})$/.exec(tag);
    return match ? [`${match[1]}.${match[2]}.${match[3]}`] : [];
  });
}
async function runAxe(page, wanted) {
  const out = new Map(wanted.map((gate) => [gate.name, empty()]));
  const owner = new Map(wanted.flatMap((gate) => (gate.rules ?? []).map((rule) => [rule, gate.name])));
  if (!owner.size) return out;
  const { default: engine } = await import("axe-core");
  page.window.eval(engine.source);
  const results = await page.window.axe.run(page.window.document, {
    runOnly: { type: "rule", values: [...owner.keys()] },
    iframes: false,
    resultTypes: ["violations", "incomplete", "passes"]
  });
  for (const kind of ["passes", "violations", "incomplete"]) {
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
var CLICK, KEYS, NATIVE, empty, OUTLINE_OFF, INDICATOR, WHITE, gates;
var init_gates = __esm({
  "src/gates.ts"() {
    "use strict";
    init_color();
    init_css();
    init_page();
    CLICK = /^(onclick|x-on:click|@click|ng-click)(\.|$)/;
    KEYS = /^(onkey(down|up|press)|x-on:key|@key|ng-key)/;
    NATIVE = "a[href],area[href],button,input,select,textarea,summary,label,option,audio,video";
    empty = () => ({ checked: 0, findings: [], undecided: [], evaluated: [] });
    OUTLINE_OFF = /^(none|0(px)?)\b/;
    INDICATOR = /^(outline|outline-style|border(-(top|right|bottom|left|block|inline).*|-color|-width|-style)?|background|background-color|text-decoration.*)$/;
    WHITE = { r: 255, g: 255, b: 255, a: 1 };
    gates = [
      {
        name: "page",
        about: "title, language, zoom, timed refresh, a way past repeated blocks",
        subject: "page",
        wcag: ["1.4.4", "2.2.1", "2.4.1", "2.4.2", "3.1.1", "3.1.2"],
        rules: ["document-title", "html-has-lang", "html-lang-valid", "html-xml-lang-mismatch", "valid-lang", "bypass", "meta-viewport", "meta-refresh"]
      },
      {
        name: "names",
        about: "images, links, buttons and frames have a name",
        subject: "images, links, buttons or frames",
        wcag: ["1.1.1", "2.4.4", "4.1.2"],
        rules: ["image-alt", "input-image-alt", "area-alt", "object-alt", "svg-img-alt", "role-img-alt", "button-name", "input-button-name", "link-name", "frame-title", "summary-name", "aria-command-name"]
      },
      {
        name: "structure",
        about: "headings, lists and tables are marked up as such",
        subject: "headings, lists or tables",
        wcag: ["1.3.1"],
        rules: ["heading-order", "empty-heading", "list", "listitem", "definition-list", "dlitem", "td-headers-attr", "th-has-data-cells"]
      },
      {
        name: "forms",
        about: "form fields have a label, autocomplete values are valid",
        subject: "form fields",
        wcag: ["1.3.5", "3.3.2", "4.1.2"],
        rules: ["label", "select-name", "form-field-multiple-labels", "autocomplete-valid", "aria-input-field-name", "aria-toggle-field-name"]
      },
      {
        name: "aria",
        about: "roles and aria-* attributes are valid and complete",
        subject: "roles or aria-* attributes",
        wcag: ["1.1.1", "1.3.1", "4.1.2"],
        rules: ["aria-allowed-attr", "aria-required-attr", "aria-required-children", "aria-required-parent", "aria-roles", "aria-valid-attr", "aria-valid-attr-value", "aria-hidden-focus", "aria-prohibited-attr", "aria-conditional-attr", "aria-deprecated-role", "aria-dialog-name", "aria-meter-name", "aria-progressbar-name", "aria-tooltip-name", "aria-tab-name", "duplicate-id-aria", "nested-interactive"]
      },
      { name: "media", about: "captions, sound that starts by itself, blink and marquee", subject: "video, audio, blink or marquee", wcag: ["1.2.2", "1.4.2", "2.2.2"], check: media },
      { name: "keyboard", about: "click handlers sit on real controls, no positive tabindex", subject: "interactive elements", wcag: ["2.1.1", "2.4.3"], check: keyboard },
      { name: "focus-style", about: "the CSS does not remove the focus outline without a replacement", subject: "CSS rules", wcag: ["2.4.7"], check: focusStyle },
      { name: "contrast", about: "text contrast from the cascade, default theme", subject: "visible text", wcag: ["1.4.3"], check: textContrast }
    ];
  }
});

// src/run.ts
var run_exports = {};
__export(run_exports, {
  UsageError: () => UsageError,
  exitCode: () => exitCode,
  htmlFiles: () => htmlFiles,
  run: () => run
});
import { existsSync, readdirSync, statSync } from "node:fs";
import { dirname as dirname2, join as join2, relative } from "node:path";
function htmlFiles(folder) {
  return readdirSync(folder, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name)).flatMap((entry) => {
    const path = join2(folder, entry.name);
    if (entry.name.startsWith(".") || entry.name === "node_modules") return [];
    if (entry.isDirectory()) return htmlFiles(path);
    return entry.isFile() && /\.html?$/i.test(entry.name) ? [path] : [];
  });
}
function pick(names, option) {
  const unknown = names?.filter((name) => !gates.some((gate) => gate.name === name)) ?? [];
  if (unknown.length) throw new UsageError(`${option}: no gate named ${unknown.join(", ")}. Known gates: ${gates.map((g) => g.name).join(", ")}`);
  if (option === "--only" && names?.length === 0) throw new UsageError("--only needs at least one gate");
  return names ? gates.filter((gate) => names.includes(gate.name)) : gates;
}
function exitCode(results) {
  if (results.some((result) => result.findings.length)) return 2;
  const open = results.some((result) => result.status !== "pass" && !result.allowed);
  return open || !results.some((result) => result.status === "pass") ? 3 : 0;
}
async function run(targets, options = {}) {
  const wanted = pick(options.only, "--only");
  const allow = new Set(options.allow?.includes("all") ? gates.map((gate) => gate.name) : pick(options.allow ?? [], "--allow-skip").map((gate) => gate.name));
  const pages = [];
  for (const target of targets) {
    if (!existsSync(target)) throw new UsageError(`No such file or folder: ${target}`);
    if (statSync(target).isDirectory()) pages.push(...htmlFiles(target).map((file) => ({ file, root: target })));
    else if (/\.html?$/i.test(target)) pages.push({ file: target, root: dirname2(target) });
    else throw new UsageError(`Not an HTML file: ${target}`);
  }
  const results = wanted.map((gate) => ({ gate: gate.name, status: "empty", wcag: gate.wcag, evaluated: [], checked: 0, findings: [], reasons: [], allowed: allow.has(gate.name) }));
  const name = (file) => relative(options.cwd ?? process.cwd(), file).replaceAll("\\", "/");
  for (const { file, root } of pages) {
    const page = await loadPage(file, root);
    const axeResults = await runAxe(page, wanted.filter((gate) => gate.rules));
    for (const [index, gate] of wanted.entries()) {
      const outcome = gate.check ? gate.check(page) : axeResults.get(gate.name);
      const result = results[index];
      result.checked += outcome.checked;
      result.evaluated = [.../* @__PURE__ */ new Set([...result.evaluated, ...outcome.evaluated])].sort();
      result.findings.push(...outcome.findings.map((finding) => ({ ...finding, file: name(file) })));
      result.reasons.push(...new Set(outcome.undecided.map((reason) => `${name(file)}: ${reason}`)));
    }
    page.window.close();
  }
  for (const [index, result] of results.entries()) {
    if (result.findings.length) result.status = "fail";
    else if (result.reasons.length) result.status = "skipped";
    else if (result.checked) result.status = "pass";
    else result.reasons.push(pages.length ? `no ${wanted[index].subject} in ${pages.length} page(s)` : "no HTML files found");
  }
  return { pages: pages.map(({ file }) => name(file)), gates: results, exitCode: exitCode(results) };
}
var UsageError;
var init_run = __esm({
  "src/run.ts"() {
    "use strict";
    init_gates();
    init_page();
    UsageError = class extends Error {
    };
  }
});

// src/wcag.ts
function criterion(sc) {
  const row = byId.get(sc);
  if (!row) throw new Error(`Unknown WCAG 2.2 A/AA criterion ${sc}`);
  return row;
}
var table, criteria, byId, label;
var init_wcag = __esm({
  "src/wcag.ts"() {
    "use strict";
    table = `
1.1.1 A Non-text Content
1.2.1 A Audio-only and Video-only (Prerecorded)
1.2.2 A Captions (Prerecorded)
1.2.3 A Audio Description or Media Alternative (Prerecorded)
1.2.4 AA Captions (Live)
1.2.5 AA Audio Description (Prerecorded)
1.3.1 A Info and Relationships
1.3.2 A Meaningful Sequence
1.3.3 A Sensory Characteristics
1.3.4 AA Orientation
1.3.5 AA Identify Input Purpose
1.4.1 A Use of Color
1.4.2 A Audio Control
1.4.3 AA Contrast (Minimum)
1.4.4 AA Resize Text
1.4.5 AA Images of Text
1.4.10 AA Reflow
1.4.11 AA Non-text Contrast
1.4.12 AA Text Spacing
1.4.13 AA Content on Hover or Focus
2.1.1 A Keyboard
2.1.2 A No Keyboard Trap
2.1.4 A Character Key Shortcuts
2.2.1 A Timing Adjustable
2.2.2 A Pause, Stop, Hide
2.3.1 A Three Flashes or Below Threshold
2.4.1 A Bypass Blocks
2.4.2 A Page Titled
2.4.3 A Focus Order
2.4.4 A Link Purpose (In Context)
2.4.5 AA Multiple Ways
2.4.6 AA Headings and Labels
2.4.7 AA Focus Visible
2.4.11 AA Focus Not Obscured (Minimum)
2.5.1 A Pointer Gestures
2.5.2 A Pointer Cancellation
2.5.3 A Label in Name
2.5.4 A Motion Actuation
2.5.7 AA Dragging Movements
2.5.8 AA Target Size (Minimum)
3.1.1 A Language of Page
3.1.2 AA Language of Parts
3.2.1 A On Focus
3.2.2 A On Input
3.2.3 AA Consistent Navigation
3.2.4 AA Consistent Identification
3.2.6 A Consistent Help
3.3.1 A Error Identification
3.3.2 A Labels or Instructions
3.3.3 AA Error Suggestion
3.3.4 AA Error Prevention (Legal, Financial, Data)
3.3.7 A Redundant Entry
3.3.8 AA Accessible Authentication (Minimum)
4.1.2 A Name, Role, Value
4.1.3 AA Status Messages`;
    criteria = table.trim().split("\n").map((row) => {
      const [sc = "", level = "", ...title] = row.split(" ");
      return { sc, level, title: title.join(" ") };
    });
    byId = new Map(criteria.map((row) => [row.sc, row]));
    label = (sc) => `${sc} ${criterion(sc).level}`;
  }
});

// src/report.ts
var report_exports = {};
__export(report_exports, {
  markdown: () => markdown,
  plain: () => plain,
  text: () => text
});
function text(run2) {
  const lines = run2.gates.flatMap((result) => [
    `${WORDS[result.status].padEnd(17)} ${result.gate}${result.checked ? ` (${result.checked} checked)` : ""}${result.allowed && result.status !== "pass" && result.status !== "fail" ? " - allowed by --allow-skip" : ""}`,
    ...result.findings.map((f) => plain(`    ${f.file}  ${f.selector}  ${f.message}  [${f.wcag.length ? f.wcag.map(label).join(", ") : "best practice"}]`)),
    ...result.reasons.map((reason) => plain(`    ${reason}`))
  ]);
  const count = (status) => run2.gates.filter((result) => result.status === status).length;
  const findings = run2.gates.reduce((sum, result) => sum + result.findings.length, 0);
  lines.push("", `${run2.pages.length} page(s): ${count("pass")} gates passed, ${count("fail")} failed with ${findings} finding(s), ${count("skipped")} skipped, ${count("empty")} had nothing to check`);
  if (run2.exitCode === 3) lines.push("This is not a pass. Make the gate run, or name it in --allow-skip if it does not apply here.");
  if (run2.exitCode === 0) lines.push("These checks cover a part of WCAG 2.2 only. Run `report` to see what is left to check by hand.");
  return `${lines.join("\n")}
`;
}
function markdown(run2) {
  const rows = criteria.map(({ sc, title, level }) => {
    const results = run2.gates.filter((result) => result.wcag.includes(sc));
    const problems = results.flatMap((result) => result.findings).filter((finding) => finding.wcag.includes(sc)).length;
    const ran = results.filter((result) => result.evaluated.includes(sc));
    const state = problems ? `**${problems} problem(s) found**` : ran.some((result) => result.status === "skipped") ? "Partly checked, not finished" : ran.length ? "No problem found by the automatic checks, check the rest by hand" : "Not evaluated";
    return `| ${sc} ${title} | ${level} | ${state} | ${results.map((result) => result.gate).join(", ") || "none"} |`;
  });
  const open = rows.filter((row) => row.includes("| Not evaluated |")).length;
  const findings = run2.gates.flatMap((result) => result.findings);
  return [
    "# Accessibility check report",
    "",
    `Pages: ${run2.pages.map(code).join(", ") || "none"}`,
    "",
    `This is a draft from automatic checks, not a conformance statement. ${open} of the ${criteria.length} WCAG 2.2 level A and AA criteria were not evaluated at all.`,
    "",
    "## Findings",
    "",
    ...findings.length ? ["| Page | Element | Problem | Criterion |", "| --- | --- | --- | --- |", ...findings.map((f) => `| ${code(f.file)} | ${code(f.selector)} | ${cell(f.message)} | ${f.wcag.map(label).join(", ") || "best practice"} |`)] : ["None from the checks that ran."],
    "",
    "## Gates",
    "",
    "| Gate | Result | Checked | Reason |",
    "| --- | --- | --- | --- |",
    ...run2.gates.map((r) => `| ${r.gate} | ${WORDS[r.status].toLowerCase()} | ${r.checked} | ${cell(r.reasons.join("; "))} |`),
    "",
    "## Criteria",
    "",
    "| Criterion | Level | State | Gates |",
    "| --- | --- | --- | --- |",
    ...rows,
    ""
  ].join("\n");
}
var plain, code, cell, WORDS;
var init_report = __esm({
  "src/report.ts"() {
    "use strict";
    init_wcag();
    plain = (text2) => text2.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, " ");
    code = (text2) => `\`${plain(text2).replaceAll("`", "'").replaceAll("|", "\\|")}\``;
    cell = (text2) => plain(text2).replace(/[<>&|`*_[\]\\]/g, (char) => `&#${char.charCodeAt(0)};`);
    WORDS = { pass: "PASS", fail: "FAIL", skipped: "SKIPPED", empty: "NOTHING TO CHECK" };
  }
});

// src/cli.ts
import { writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
var HELP = `skill-pack-ux-a11y: WCAG 2.2 checks for built HTML that never pass silently

  gate <file or folder>...     run the gates
  report <file or folder>...   the same, as a Markdown table of all A and AA criteria
  list                         the gates and their criteria

  --only <gates>         run only these gates, separated by commas
  --allow-skip <gates>   these gates may be skipped or have nothing to check ("all" for every gate)
  --json                 gate: print JSON
  --out <file>           report: write to a new file instead of the terminal

Exit codes: 0 every gate ran and found nothing, 1 wrong use or an error, 2 findings,
3 a gate could not run or had nothing to check.
`;
async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      only: { type: "string" },
      "allow-skip": { type: "string" },
      json: { type: "boolean" },
      out: { type: "string" },
      help: { type: "boolean", short: "h" }
    }
  });
  const [command, ...targets] = positionals;
  if (values.help) {
    process.stdout.write(HELP);
    return 0;
  }
  if (!command || !["gate", "report", "list"].includes(command)) {
    process.stderr.write(command ? `Unknown command: ${command}

${HELP}` : HELP);
    return 1;
  }
  if (command !== "list" && !targets.length) {
    process.stderr.write(`${command} needs a file or a folder
`);
    return 1;
  }
  let modules;
  try {
    modules = { ...await Promise.resolve().then(() => (init_run(), run_exports)), ...await Promise.resolve().then(() => (init_gates(), gates_exports)), ...await Promise.resolve().then(() => (init_report(), report_exports)) };
    if (command !== "list") await Promise.all([import("jsdom"), import("axe-core")]);
  } catch (error) {
    if (error.code !== "ERR_MODULE_NOT_FOUND") throw error;
    process.stderr.write("No gate could run: axe-core or jsdom is not installed next to this script.\nRun: npx github:NHTanvir/skill-pack-ux-a11y gate <folder>\n");
    return 3;
  }
  if (command === "list") {
    for (const gate of modules.gates) process.stdout.write(`${gate.name.padEnd(12)} ${gate.wcag.join(" ").padEnd(36)} ${gate.about}
`);
    return 0;
  }
  const list = (value) => value?.split(",").map((name) => name.trim()).filter(Boolean);
  const result = await modules.run(targets, { only: list(values.only), allow: list(values["allow-skip"]) });
  if (command === "report") {
    const report = modules.markdown(result);
    if (values.out) writeFileSync(values.out, report, { flag: "wx" });
    else process.stdout.write(report);
  } else {
    process.stdout.write(values.json ? `${JSON.stringify(result, null, 2)}
` : modules.text(result));
  }
  return result.exitCode;
}
try {
  process.exitCode = await main();
} catch (error) {
  process.stderr.write(`${error.message}
`);
  process.exitCode = 1;
}
