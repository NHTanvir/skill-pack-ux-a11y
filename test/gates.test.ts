import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import { gates } from "../src/gates.ts";
import { run, type GateResult } from "../src/run.ts";
import { criteria, criterion } from "../src/wcag.ts";

const temp = mkdtempSync(join(tmpdir(), "a11y-"));
after(() => rmSync(temp, { recursive: true, force: true }));
let count = 0;

/** Write files into a fresh folder and run one gate on it. */
async function gate(name: string, files: Record<string, string>): Promise<GateResult> {
  const folder = join(temp, String(count++));
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(folder, path)), { recursive: true });
    writeFileSync(join(folder, path), content);
  }
  return (await run([join(folder, "site")], { only: [name] })).gates[0]!;
}
const html = (body: string, head = "<title>Test</title>") => ({ "site/index.html": `<!doctype html><html lang="en"><head>${head}</head><body>${body}</body></html>` });
const rules = (result: GateResult) => result.findings.map((finding) => finding.rule);

// axe-core passes some elements silently when there is no layout. Each rule of a gate has to prove here that
// a broken element is never a pass: the rule reports it, or says that it could not decide.
const BROKEN: Record<string, string> = {
  "document-title": "<!doctype html><html lang=en><body>x",
  "html-has-lang": "<!doctype html><title>x</title><body>x",
  "html-lang-valid": "<!doctype html><html lang=english-please><title>x</title><body>x",
  "html-xml-lang-mismatch": "<!doctype html><html lang=en xml:lang=fr><title>x</title><body>x",
  "valid-lang": "<p lang=klingonish>x</p>",
  bypass: "<a href=/a>a</a><div>text</div>",
  "meta-viewport": "<!doctype html><html lang=en><title>x</title><meta name=viewport content='width=device-width, maximum-scale=1'><body>x",
  "meta-refresh": "<!doctype html><html lang=en><title>x</title><meta http-equiv=refresh content='30; url=/x'><body>x",
  "image-alt": "<img src=a.png>",
  "input-image-alt": "<input type=image src=a.png>",
  "area-alt": "<img src=a.png alt=map usemap=#m><map name=m><area href=/a shape=rect coords=0,0,9,9></map>",
  "object-alt": "<object data=a.pdf></object>",
  "svg-img-alt": "<svg role=img><path d=M0,0></path></svg>",
  "role-img-alt": "<div role=img></div>",
  "button-name": "<button></button>",
  "input-button-name": "<input type=button>",
  "link-name": "<a href=/a><img src=a.png alt=''></a>",
  "frame-title": "<iframe src=/a></iframe>",
  "summary-name": "<details><summary></summary>x</details>",
  "aria-command-name": "<div role=button tabindex=0></div>",
  "heading-order": "<h1>a</h1><h3>b</h3>",
  "empty-heading": "<h1></h1>",
  list: "<ul><div>x</div></ul>",
  listitem: "<div><li>x</li></div>",
  "definition-list": "<dl><p>x</p></dl>",
  dlitem: "<div><dt>x</dt></div>",
  "td-headers-attr": "<table><tr><th id=a>a</th></tr><tr><td headers=nope>b</td></tr></table>",
  "th-has-data-cells": "<table><tr><th>a</th><th>b</th></tr></table>",
  label: "<input type=email>",
  "select-name": "<select><option>a</select>",
  "form-field-multiple-labels": "<label for=x>a</label><label for=x>b</label><input id=x>",
  "autocomplete-valid": "<label>Email <input autocomplete=mailbox></label>",
  "aria-input-field-name": "<div role=combobox tabindex=0 aria-expanded=false></div>",
  "aria-toggle-field-name": "<div role=checkbox tabindex=0 aria-checked=false></div>",
  "aria-allowed-attr": "<button aria-checked=true>x</button>",
  "aria-required-attr": "<div role=checkbox tabindex=0>x</div>",
  "aria-required-children": "<div role=list><div role=button>x</div></div>",
  "aria-required-parent": "<div role=tab tabindex=0>x</div>",
  "aria-roles": "<div role=buton>x</div>",
  "aria-valid-attr": "<button aria-labeled=x>x</button>",
  "aria-valid-attr-value": "<button aria-pressed=maybe>x</button>",
  "aria-hidden-focus": "<div aria-hidden=true><button>x</button></div>",
  "aria-prohibited-attr": "<p><strong aria-label=x>y</strong></p>",
  "aria-conditional-attr": "<input type=checkbox aria-checked=true aria-label=x>",
  "aria-deprecated-role": "<div role=directory>x</div>",
  "aria-dialog-name": "<div role=dialog>x</div>",
  "aria-meter-name": "<div role=meter aria-valuenow=1></div>",
  "aria-progressbar-name": "<div role=progressbar></div>",
  "aria-tooltip-name": "<div role=tooltip></div>",
  "aria-tab-name": "<div role=tablist><div role=tab tabindex=0></div></div>",
  "duplicate-id-aria": "<input aria-labelledby=a><i id=a>a</i><i id=a>b</i>",
  "nested-interactive": "<div role=button tabindex=0>x <button>y</button></div>",
};

for (const { name, rules: used = [] } of gates) {
  for (const rule of used) {
    test(`${name}: axe-core rule ${rule} works without layout`, async () => {
      const broken = BROKEN[rule];
      assert.ok(broken, `add a broken example for ${rule}`);
      const result = await gate(name, broken.startsWith("<!doctype") ? { "site/index.html": broken } : html(broken));
      assert.notEqual(result.status, "pass");
      assert.ok(rules(result).includes(rule) || result.reasons.some((reason) => reason.includes(`${rule}:`)), JSON.stringify(result));
      for (const sc of result.findings.flatMap((finding) => finding.wcag)) assert.ok(result.wcag.includes(sc), `${name} does not list ${sc}`);
    });
  }
}

test("every gate maps to WCAG 2.2 A or AA criteria", () => {
  assert.equal(criteria.length, 55);
  for (const { wcag } of gates) {
    assert.ok(wcag.length > 0);
    for (const sc of wcag) assert.ok(criterion(sc).title);
  }
});

test("keyboard: a clickable div, a link without href and a positive tabindex are findings", async () => {
  const result = await gate("keyboard", html(`<div onclick="a()">x</div><a @click.prevent="a()">y</a><button tabindex="2">z</button>`));
  assert.deepEqual(rules(result), ["click-without-keyboard", "click-without-keyboard", "tabindex-positive"]);
  assert.match(result.findings[0]!.message, /no role, no tabindex, no key handler/);
});

test("keyboard: a complete custom button and native controls pass", async () => {
  const result = await gate("keyboard", html(`<div role="button" tabindex="0" onclick="a()" onkeydown="b()">x</div><button onclick="a()">y</button><h2 tabindex="-1">z</h2>`));
  assert.equal(result.status, "pass");
  assert.equal(result.checked, 3);
});

const css = (style: string, body = "<p>Text</p>") => html(body, `<title>x</title><style>${style}</style>`);

test("focus-style: a removed outline is a finding, a replaced one is not", async () => {
  assert.deepEqual((await gate("focus-style", css("a:focus { outline: 0 } button { outline: none }"))).findings.map((f) => f.selector), ["a:focus", "button"]);
  assert.equal((await gate("focus-style", css("a:focus { outline: none } a:focus-visible { outline: 2px solid blue }"))).status, "pass");
  assert.equal((await gate("focus-style", css("a:focus:not(:focus-visible) { outline: none }"))).status, "pass");
  assert.equal((await gate("focus-style", css("input:focus { outline: none; box-shadow: 0 0 0 3px blue }"))).status, "pass");
  assert.equal((await gate("focus-style", css("a { &:focus { outline: none } &:focus-visible { outline: 2px solid blue } }"))).status, "pass");
  assert.equal((await gate("focus-style", css("a:focus { outline: 2px solid transparent } a { outline: none }"))).status, "fail");
  assert.equal((await gate("focus-style", css("/* a:focus { outline: 0 } */ a { color: blue }"))).status, "pass");
});

test("contrast: uses the cascade, variables and the size of the text", async () => {
  const bad = await gate("contrast", css(":root { --soft: #999 } p { color: var(--soft) } h1 { color: #888; font-size: 2rem }", "<h1>Big</h1><p>Small</p>"));
  assert.deepEqual(bad.findings.map((finding) => finding.message), ["Text contrast is 2.84:1, it needs 4.5:1"]);
  assert.equal((await gate("contrast", css(".dark { background: #222; color: #fff }", `<div class="dark"><p>Text</p></div>`))).status, "pass");
});

test("contrast: text on a picture or in an unknown colour is skipped, not passed", async () => {
  for (const style of ["p { background: url(x.png) }", "p { color: oklch(0.7 0.1 200) }", "p { opacity: 0.4 }"]) {
    const result = await gate("contrast", css(style));
    assert.equal(result.status, "skipped", style);
    assert.equal(result.findings.length, 0);
  }
});

test("media: sound that starts by itself is a finding, a missing captions track needs a person", async () => {
  assert.deepEqual(rules(await gate("media", html("<audio autoplay src=a.mp3></audio><marquee>x</marquee>"))), ["autoplay-sound", "moving-text"]);
  const video = await gate("media", html("<video controls src=a.mp4></video>"));
  assert.equal(video.status, "skipped");
  assert.match(video.reasons[0]!, /no captions track/);
});

test("stylesheets are read inside the folder only, others make the CSS gates skip", async () => {
  const page = (href: string) => html("<p>Text</p>", `<title>x</title><link rel="stylesheet" href="${href}">`);
  const low = "p { color: #bbb }";
  assert.equal((await gate("contrast", { ...page("a/b.css?v=1"), "site/a/b.css": low })).status, "fail");
  assert.equal((await gate("contrast", { ...page("/a/b.css"), "site/a/b.css": low })).status, "fail");
  for (const href of ["../secret.css", "%2e%2e/secret.css", "https://example.com/a.css", "//example.com/a.css", "missing.css"]) {
    const result = await gate("contrast", { ...page(href), "secret.css": low });
    assert.equal(result.status, "skipped", href);
    assert.match(result.reasons.join(), /stylesheet not read/);
  }
  assert.equal((await gate("focus-style", css("@import url(other.css); p { color: #000 }"))).status, "skipped");
});

test("a stylesheet that is a symbolic link out of the folder is not read", { skip: process.platform === "win32" }, async () => {
  const folder = join(temp, "link");
  mkdirSync(folder);
  writeFileSync(join(temp, "outside.css"), "p { color: #bbb }");
  symlinkSync(join(temp, "outside.css"), join(folder, "site.css"));
  writeFileSync(join(folder, "index.html"), html("<p>x</p>", "<title>x</title><link rel=stylesheet href=site.css>")["site/index.html"]);
  assert.equal((await run([folder], { only: ["contrast"] })).gates[0]!.status, "skipped");
});

test("scripts and event handlers of the checked page do not run", async () => {
  const body = `<h1>Safe</h1><script>document.querySelector("h1").remove(); document.body.innerHTML = "<h3>changed</h3>";</script><img src="x" alt="x" onerror="document.body.innerHTML=''">`;
  const result = await gate("structure", html(body));
  assert.equal(result.status, "pass");
});
