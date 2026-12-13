// The committed bundle as a user runs it.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

const root = join(import.meta.dirname, "..");
const bundle = join(root, "skills/a11y-router/scripts/a11y-gate.mjs");
const temp = mkdtempSync(join(tmpdir(), "a11y-cli-"));
after(() => rmSync(temp, { recursive: true, force: true }));

const cli = (...args: string[]) => {
  const { status, stdout, stderr } = spawnSync(process.execPath, [bundle, ...args], { cwd: root, encoding: "utf8", timeout: 60_000 });
  return { status, stdout, stderr };
};
const plainPage = join(temp, "plain.html");
writeFileSync(plainPage, "<!doctype html><html lang=en><title>x</title><h1>Hello</h1><p>Text</p>");

test("exit 0 only when every gate ran and found nothing", () => {
  const { status, stdout } = cli("gate", "test/fixtures/good");
  assert.equal(status, 0, stdout);
  assert.match(stdout, /9 gates passed, 0 failed/);
  assert.doesNotMatch(stdout, /\b(accessible|conformant|compliant)\b/i);
});

test("exit 2 with findings, as text and as JSON", () => {
  const { status, stdout } = cli("gate", "examples/signup");
  assert.equal(status, 2);
  assert.match(stdout, /#email {2}Form elements must have labels {2}\[4\.1\.2 A\]/);
  const json = JSON.parse(cli("gate", "examples/signup", "--json").stdout);
  assert.equal(json.exitCode, 2);
  assert.ok(json.gates.some((gate: { gate: string; status: string }) => gate.gate === "forms" && gate.status === "fail"));
});

test("exit 3 when a gate has nothing to check, unless it is named in --allow-skip", () => {
  const { status, stdout } = cli("gate", plainPage, "--only", "structure,forms");
  assert.equal(status, 3);
  assert.match(stdout, /NOTHING TO CHECK +forms/);
  assert.match(stdout, /This is not a pass/);
  const allowed = cli("gate", plainPage, "--only", "structure,forms", "--allow-skip", "forms");
  assert.equal(allowed.status, 0);
  assert.match(allowed.stdout, /NOTHING TO CHECK +forms - allowed by --allow-skip/);
});

test("--allow-skip can't hide findings or make an empty run pass", () => {
  assert.equal(cli("gate", "examples/signup", "--allow-skip", "all").status, 2);
  const empty = join(temp, "empty");
  mkdirSync(empty);
  const { status, stdout } = cli("gate", empty, "--allow-skip", "all");
  assert.equal(status, 3);
  assert.match(stdout, /no HTML files found/);
});

test("without axe-core and jsdom the script says so and exits 3", () => {
  const copy = join(temp, "a11y-gate.mjs");
  copyFileSync(bundle, copy);
  const { status, stderr, stdout } = spawnSync(process.execPath, [copy, "gate", plainPage, "--allow-skip", "all"], { encoding: "utf8", timeout: 60_000 });
  assert.equal(status, 3);
  assert.equal(stdout, "");
  assert.match(stderr, /No gate could run.*\nRun: npx github:/);
});

test("exit 1 for wrong use", () => {
  for (const args of [[], ["check"], ["gate"], ["gate", "no-such-folder"], ["gate", "package.json"], ["gate", plainPage, "--only", "forrms"], ["gate", plainPage, "--only", ""], ["gate", plainPage, "--nope"]]) {
    const { status, stderr } = cli(...args);
    assert.equal(status, 1, args.join(" "));
    assert.ok(stderr.length > 0);
  }
});

test("report lists all 55 criteria, claims nothing, and does not overwrite a file", () => {
  const out = join(temp, "report.md");
  assert.equal(cli("report", "examples/signup", "--out", out).status, 2);
  const report = readFileSync(out, "utf8");
  assert.equal(report.match(/^\| \d\.\d\.\d+ /gm)?.length, 55);
  assert.match(report, /\| 2\.5\.8 Target Size \(Minimum\) \| AA \| Not evaluated \| none \|/);
  assert.match(report, /\| 4\.1\.2 Name, Role, Value \| A \| \*\*\d problem\(s\) found\*\*/);
  assert.match(report, /not a conformance statement/);
  assert.equal(cli("report", "examples/signup", "--out", out).status, 1);
});

test("report: a criterion without anything to check on the page is not evaluated", () => {
  const { status, stdout } = cli("report", plainPage);
  assert.equal(status, 3);
  assert.match(stdout, /\| 2\.4\.2 Page Titled \| A \| No problem found by the automatic checks/);
  for (const name of ["1.4.4 Resize Text", "2.2.1 Timing Adjustable", "3.1.2 Language of Parts", "4.1.2 Name, Role, Value"]) {
    assert.match(stdout, new RegExp(`\\| ${name} \\| AA? \\| Not evaluated`));
  }
});

test("text from a page can't add Markdown, HTML or terminal codes to the output", () => {
  const page = join(temp, "evil.html");
  writeFileSync(page, `<!doctype html><html lang=en><title>x</title><style>a|b\`<script>\u001b[31m:focus{outline:none}</style><h1>x</h1>`);
  const report = cli("report", page, "--only", "focus-style").stdout;
  assert.match(report, /a\\\|b'/);
  assert.doesNotMatch(report, /\u001b/);
  assert.doesNotMatch(cli("gate", page, "--only", "focus-style").stdout, /\u001b/);
  assert.ok(existsSync(page));
});
