import { existsSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { gates, runAxe, type Finding, type Gate } from "./gates.ts";
import { loadPage } from "./page.ts";

export type Status = "pass" | "fail" | "skipped" | "empty";
export interface GateResult {
  gate: string;
  status: Status;
  wcag: string[];
  /** The part of `wcag` that the pages had something to check for. */
  evaluated: string[];
  checked: number;
  findings: Finding[];
  /** Why the gate is not a pass although it found no problem. */
  reasons: string[];
  allowed: boolean;
}
export interface Run { pages: string[]; gates: GateResult[]; exitCode: number }
export interface Options { only?: string[]; allow?: string[]; cwd?: string }
export class UsageError extends Error {}

/** HTML files of a folder, without dot folders and node_modules. */
export function htmlFiles(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((entry) => {
      const path = join(folder, entry.name);
      if (entry.name.startsWith(".") || entry.name === "node_modules") return [];
      if (entry.isDirectory()) return htmlFiles(path);
      return entry.isFile() && /\.html?$/i.test(entry.name) ? [path] : [];
    });
}

function pick(names: string[] | undefined, option: string): Gate[] {
  const unknown = names?.filter((name) => !gates.some((gate) => gate.name === name)) ?? [];
  if (unknown.length) throw new UsageError(`${option}: no gate named ${unknown.join(", ")}. Known gates: ${gates.map((g) => g.name).join(", ")}`);
  if (option === "--only" && names?.length === 0) throw new UsageError("--only needs at least one gate");
  return names ? gates.filter((gate) => names.includes(gate.name)) : gates;
}

/** 0: every gate ran and found nothing. 2: findings. 3: a gate could not run or had nothing to check. */
export function exitCode(results: GateResult[]): number {
  if (results.some((result) => result.findings.length)) return 2;
  const open = results.some((result) => result.status !== "pass" && !result.allowed);
  // --allow-skip excuses single gates. It can't turn a run in which nothing was checked into a pass.
  return open || !results.some((result) => result.status === "pass") ? 3 : 0;
}

export async function run(targets: string[], options: Options = {}): Promise<Run> {
  const wanted = pick(options.only, "--only");
  const allow = new Set(options.allow?.includes("all") ? gates.map((gate) => gate.name) : pick(options.allow ?? [], "--allow-skip").map((gate) => gate.name));
  const pages: { file: string; root: string }[] = [];
  for (const target of targets) {
    if (!existsSync(target)) throw new UsageError(`No such file or folder: ${target}`);
    if (statSync(target).isDirectory()) pages.push(...htmlFiles(target).map((file) => ({ file, root: target })));
    else if (/\.html?$/i.test(target)) pages.push({ file: target, root: dirname(target) });
    else throw new UsageError(`Not an HTML file: ${target}`);
  }
  const results: GateResult[] = wanted.map((gate) => ({ gate: gate.name, status: "empty", wcag: gate.wcag, evaluated: [], checked: 0, findings: [], reasons: [], allowed: allow.has(gate.name) }));
  const name = (file: string) => relative(options.cwd ?? process.cwd(), file).replaceAll("\\", "/");
  for (const { file, root } of pages) {
    const page = await loadPage(file, root);
    const axeResults = await runAxe(page, wanted.filter((gate) => gate.rules));
    for (const [index, gate] of wanted.entries()) {
      const outcome = gate.check ? gate.check(page) : axeResults.get(gate.name)!;
      const result = results[index]!;
      result.checked += outcome.checked;
      result.evaluated = [...new Set([...result.evaluated, ...outcome.evaluated])].sort();
      result.findings.push(...outcome.findings.map((finding) => ({ ...finding, file: name(file) })));
      result.reasons.push(...new Set(outcome.undecided.map((reason) => `${name(file)}: ${reason}`)));
    }
    page.window.close();
  }
  for (const [index, result] of results.entries()) {
    if (result.findings.length) result.status = "fail";
    else if (result.reasons.length) result.status = "skipped";
    else if (result.checked) result.status = "pass";
    else result.reasons.push(pages.length ? `no ${wanted[index]!.subject} in ${pages.length} page(s)` : "no HTML files found");
  }
  return { pages: pages.map(({ file }) => name(file)), gates: results, exitCode: exitCode(results) };
}
