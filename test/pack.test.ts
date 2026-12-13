// The pack has to install on every system: no reserved Windows names, short paths, links that stay in the skill folder.
import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { test } from "node:test";

const root = join(import.meta.dirname, "..");
const files = globSync("skills/**/*", { cwd: root }).map((file) => file.replaceAll("\\", "/"));

function badName(path: string): boolean {
  return path.length > 120 || path.split("/").some((part) => /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(part) || /[<>:"\\|?*]|[ .]$/.test(part));
}
/** Links in a skill that leave the folder of the skill. */
function strayLinks(file: string, text: string): string[] {
  const skill = file.split("/").slice(0, 2).join("/");
  return [...text.matchAll(/\]\((?!https?:|#)([^)#\s]+)/g)]
    .map((match) => match[1]!)
    .filter((target) => !posix.normalize(posix.join(dirname(file), target)).startsWith(`${skill}/`));
}

test("no reserved Windows names and no long paths", () => {
  assert.ok(badName("skills/library/com7"));
  assert.ok(badName("skills/x/aux.md"));
  assert.ok(!badName("skills/x/combobox.html"));
  assert.deepEqual(files.filter(badName), []);
});

test("links stay inside the folder of their skill", () => {
  assert.deepEqual(strayLinks("skills/a/SKILL.md", "[x](../../design/x.md) [y](patterns/y.html)"), ["../../design/x.md"]);
  for (const file of files.filter((name) => name.endsWith(".md"))) {
    assert.deepEqual(strayLinks(file, readFileSync(join(root, file), "utf8")), [], file);
  }
});

test("the router names every skill and every gate", async () => {
  const router = readFileSync(join(root, "skills/a11y-router/SKILL.md"), "utf8");
  const { gates } = await import("../src/gates.ts");
  for (const skill of new Set(files.map((file) => file.split("/")[1]!))) assert.ok(router.includes(`\`${skill}\``) || skill === "a11y-router", skill);
  for (const { name } of gates) assert.ok(router.includes(`\`${name}\``), name);
});

test("every success criterion that a skill cites exists in WCAG 2.2", async () => {
  const { criterion } = await import("../src/wcag.ts");
  const aaa = new Set(["2.3.3", "2.4.13"]);
  for (const file of files.filter((name) => name.endsWith(".md"))) {
    for (const [sc] of readFileSync(join(root, file), "utf8").matchAll(/\b[1-4]\.\d\.\d{1,2}\b/g)) if (!aaa.has(sc)) assert.ok(criterion(sc), `${file}: ${sc}`);
  }
});
