#!/usr/bin/env node
import { writeFileSync } from "node:fs";
import { parseArgs } from "node:util";

const HELP = `skill-pack-ux-a11y: WCAG 2.2 checks for built HTML that never pass silently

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

async function main(): Promise<number> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      only: { type: "string" }, "allow-skip": { type: "string" }, json: { type: "boolean" },
      out: { type: "string" }, help: { type: "boolean", short: "h" },
    },
  });
  const [command, ...targets] = positionals;
  if (values.help) {
    process.stdout.write(HELP);
    return 0;
  }
  if (!command || !["gate", "report", "list"].includes(command)) {
    process.stderr.write(command ? `Unknown command: ${command}\n\n${HELP}` : HELP);
    return 1;
  }
  if (command !== "list" && !targets.length) {
    process.stderr.write(`${command} needs a file or a folder\n`);
    return 1;
  }
  let modules;
  try {
    modules = { ...(await import("./run.ts")), ...(await import("./gates.ts")), ...(await import("./report.ts")) };
    if (command !== "list") await Promise.all([import("jsdom"), import("axe-core")]);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ERR_MODULE_NOT_FOUND") throw error;
    process.stderr.write("No gate could run: axe-core or jsdom is not installed next to this script.\nRun: npx github:NHTanvir/skill-pack-ux-a11y gate <folder>\n");
    return 3;
  }
  if (command === "list") {
    for (const gate of modules.gates) process.stdout.write(`${gate.name.padEnd(12)} ${gate.wcag.join(" ").padEnd(36)} ${gate.about}\n`);
    return 0;
  }
  const list = (value?: string) => value?.split(",").map((name) => name.trim()).filter(Boolean);
  const result = await modules.run(targets, { only: list(values.only), allow: list(values["allow-skip"]) });
  if (command === "report") {
    const report = modules.markdown(result);
    if (values.out) writeFileSync(values.out, report, { flag: "wx" });
    else process.stdout.write(report);
  } else {
    process.stdout.write(values.json ? `${JSON.stringify(result, null, 2)}\n` : modules.text(result));
  }
  return result.exitCode;
}

try {
  process.exitCode = await main();
} catch (error) {
  process.stderr.write(`${(error as Error).message}\n`);
  process.exitCode = 1;
}
