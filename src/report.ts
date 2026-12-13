import { criteria, label } from "./wcag.ts";
import type { GateResult, Run } from "./run.ts";

/** Text of a checked page must not act as Markdown, HTML or a terminal command. */
export const plain = (text: string): string => text.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, " ");
const code = (text: string): string => `\`${plain(text).replaceAll("`", "'").replaceAll("|", "\\|")}\``;
const cell = (text: string): string => plain(text).replace(/[<>&|`*_[\]\\]/g, (char) => `&#${char.charCodeAt(0)};`);

const WORDS = { pass: "PASS", fail: "FAIL", skipped: "SKIPPED", empty: "NOTHING TO CHECK" };

export function text(run: Run): string {
  const lines = run.gates.flatMap((result) => [
    `${WORDS[result.status].padEnd(17)} ${result.gate}${result.checked ? ` (${result.checked} checked)` : ""}${result.allowed && result.status !== "pass" && result.status !== "fail" ? " - allowed by --allow-skip" : ""}`,
    ...result.findings.map((f) => plain(`    ${f.file}  ${f.selector}  ${f.message}  [${f.wcag.length ? f.wcag.map(label).join(", ") : "best practice"}]`)),
    ...result.reasons.map((reason) => plain(`    ${reason}`)),
  ]);
  const count = (status: GateResult["status"]) => run.gates.filter((result) => result.status === status).length;
  const findings = run.gates.reduce((sum, result) => sum + result.findings.length, 0);
  lines.push("", `${run.pages.length} page(s): ${count("pass")} gates passed, ${count("fail")} failed with ${findings} finding(s), ${count("skipped")} skipped, ${count("empty")} had nothing to check`);
  if (run.exitCode === 3) lines.push("This is not a pass. Make the gate run, or name it in --allow-skip if it does not apply here.");
  if (run.exitCode === 0) lines.push("These checks cover a part of WCAG 2.2 only. Run `report` to see what is left to check by hand.");
  return `${lines.join("\n")}\n`;
}

/** One row for each criterion. It never says that a criterion is met, because no automatic check can know that. */
export function markdown(run: Run): string {
  const rows = criteria.map(({ sc, title, level }) => {
    const results = run.gates.filter((result) => result.wcag.includes(sc));
    const problems = results.flatMap((result) => result.findings).filter((finding) => finding.wcag.includes(sc)).length;
    const ran = results.filter((result) => result.evaluated.includes(sc));
    const state = problems ? `**${problems} problem(s) found**`
      : ran.some((result) => result.status === "skipped") ? "Partly checked, not finished"
      : ran.length ? "No problem found by the automatic checks, check the rest by hand"
      : "Not evaluated";
    return `| ${sc} ${title} | ${level} | ${state} | ${results.map((result) => result.gate).join(", ") || "none"} |`;
  });
  const open = rows.filter((row) => row.includes("| Not evaluated |")).length;
  const findings = run.gates.flatMap((result) => result.findings);
  return [
    "# Accessibility check report", "",
    `Pages: ${run.pages.map(code).join(", ") || "none"}`, "",
    `This is a draft from automatic checks, not a conformance statement. ${open} of the ${criteria.length} WCAG 2.2 level A and AA criteria were not evaluated at all.`, "",
    "## Findings", "",
    ...(findings.length ? ["| Page | Element | Problem | Criterion |", "| --- | --- | --- | --- |", ...findings.map((f) => `| ${code(f.file)} | ${code(f.selector)} | ${cell(f.message)} | ${f.wcag.map(label).join(", ") || "best practice"} |`)] : ["None from the checks that ran."]), "",
    "## Gates", "", "| Gate | Result | Checked | Reason |", "| --- | --- | --- | --- |",
    ...run.gates.map((r) => `| ${r.gate} | ${WORDS[r.status].toLowerCase()} | ${r.checked} | ${cell(r.reasons.join("; "))} |`), "",
    "## Criteria", "", "| Criterion | Level | State | Gates |", "| --- | --- | --- | --- |", ...rows, "",
  ].join("\n");
}
