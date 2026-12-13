// The pattern pages with real key presses. jsdom has no default actions for keys, so `press` adds the two that matter.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { JSDOM, type DOMWindow } from "jsdom";
import { run } from "../src/run.ts";

const folder = join(import.meta.dirname, "../skills/aria-patterns/patterns");
const open = (name: string): DOMWindow => new JSDOM(readFileSync(join(folder, `${name}.html`), "utf8"), { runScripts: "dangerously" }).window;
const id = (window: DOMWindow, name: string) => window.document.getElementById(name)!;
const focus = (window: DOMWindow) => window.document.activeElement?.id || window.document.activeElement?.textContent;

function press(window: DOMWindow, key: string, shiftKey = false): void {
  const target = window.document.activeElement as HTMLElement;
  const event = new window.KeyboardEvent("keydown", { key, shiftKey, bubbles: true, cancelable: true });
  if (!target.dispatchEvent(event)) return;
  if ((key === "Enter" || key === " ") && target.matches("button")) target.click();
  if (key === "Tab") {
    const stops = [...window.document.querySelectorAll<HTMLElement>("a[href],button,input,[tabindex]")]
      .filter((element) => element.getAttribute("tabindex") !== "-1" && !element.closest("[hidden],[inert]"));
    const from = stops.indexOf(window.document.activeElement as HTMLElement);
    stops.at((from + (shiftKey ? -1 : 1)) % stops.length)?.focus();
  }
}
function type(window: DOMWindow, value: string): void {
  (id(window, "city") as HTMLInputElement).value = value;
  id(window, "city").dispatchEvent(new window.Event("input", { bubbles: true }));
}

test("dialog: opens on the safe button, keeps the focus inside, Escape gives it back", () => {
  const window = open("dialog");
  id(window, "trigger").focus();
  press(window, "Enter");
  assert.equal(id(window, "backdrop").hidden, false);
  assert.equal(focus(window), "cancel");
  assert.ok(id(window, "page").hasAttribute("inert"));
  press(window, "Tab");
  assert.equal(focus(window), "confirm");
  press(window, "Tab");
  assert.equal(focus(window), "cancel");
  press(window, "Tab", true);
  assert.equal(focus(window), "confirm");
  press(window, "Escape");
  assert.equal(id(window, "backdrop").hidden, true);
  assert.equal(focus(window), "trigger");
  assert.ok(!id(window, "page").hasAttribute("inert"));
  assert.equal(id(window, "result").textContent, "");
});

test("dialog: confirming closes it and says what happened", () => {
  const window = open("dialog");
  id(window, "trigger").click();
  id(window, "confirm").focus();
  press(window, " ");
  assert.equal(focus(window), "trigger");
  assert.equal(id(window, "result").textContent, "Project deleted.");
});

test("tabs: arrows, Home and End select, only the selected tab is a tab stop", () => {
  const window = open("tabs");
  const state = () => [...window.document.querySelectorAll('[role="tab"]')].map((tab) => `${tab.getAttribute("aria-selected")}/${tab.getAttribute("tabindex") ?? 0}`).join(" ");
  id(window, "tab-monthly").focus();
  press(window, "ArrowRight");
  assert.equal(focus(window), "tab-yearly");
  assert.equal(state(), "false/-1 true/0 false/-1");
  assert.equal(id(window, "panel-yearly").hidden, false);
  assert.equal(id(window, "panel-monthly").hidden, true);
  press(window, "End");
  assert.equal(focus(window), "tab-team");
  press(window, "ArrowRight");
  assert.equal(focus(window), "tab-monthly");
  press(window, "ArrowLeft");
  assert.equal(focus(window), "tab-team");
  press(window, "Home");
  assert.equal(state(), "true/0 false/-1 false/-1");
  press(window, "Tab");
  assert.equal(focus(window), "panel-monthly");
});

test("menu button: arrows wrap, letters jump, Escape returns to the button", () => {
  const window = open("menu-button");
  const button = id(window, "button");
  button.focus();
  press(window, "ArrowDown");
  assert.equal(focus(window), "Copy link");
  assert.equal(button.getAttribute("aria-expanded"), "true");
  press(window, "ArrowUp");
  assert.equal(focus(window), "Rename");
  press(window, "ArrowDown");
  assert.equal(focus(window), "Copy link");
  press(window, "d");
  assert.equal(focus(window), "Download");
  press(window, "End");
  assert.equal(focus(window), "Rename");
  press(window, "Home");
  assert.equal(focus(window), "Copy link");
  press(window, "Escape");
  assert.equal(focus(window), "button");
  assert.equal(button.getAttribute("aria-expanded"), "false");
  press(window, "ArrowUp");
  assert.equal(focus(window), "Rename");
  press(window, "Enter");
  assert.equal(id(window, "result").textContent, "Rename: done.");
  assert.equal(focus(window), "button");
});

test("menu button: Tab closes the menu", () => {
  const window = open("menu-button");
  id(window, "button").focus();
  press(window, "Enter");
  press(window, "Tab");
  assert.equal(id(window, "menu").hidden, true);
  assert.equal(id(window, "button").getAttribute("aria-expanded"), "false");
});

test("combobox: typing filters, arrows move the active option, Enter chooses", () => {
  const window = open("combobox");
  const input = id(window, "city") as HTMLInputElement;
  input.focus();
  type(window, "li");
  assert.equal(input.getAttribute("aria-expanded"), "true");
  assert.deepEqual([...id(window, "cities").children].map((option) => option.textContent), ["Lima", "Lisbon"]);
  press(window, "ArrowDown");
  press(window, "ArrowDown");
  assert.equal(id(window, input.getAttribute("aria-activedescendant")!).textContent, "Lisbon");
  assert.equal(focus(window), "city");
  press(window, "ArrowDown");
  assert.equal(id(window, input.getAttribute("aria-activedescendant")!).textContent, "Lima");
  press(window, "Enter");
  assert.equal(input.value, "Lima");
  assert.equal(input.getAttribute("aria-expanded"), "false");
  assert.equal(input.hasAttribute("aria-activedescendant"), false);
});

test("combobox: Escape closes first and clears second, no match keeps it closed", () => {
  const window = open("combobox");
  const input = id(window, "city") as HTMLInputElement;
  input.focus();
  type(window, "xyz");
  assert.equal(input.getAttribute("aria-expanded"), "false");
  assert.equal(id(window, "status").textContent, "0 cities");
  type(window, "b");
  press(window, "Escape");
  assert.equal(input.value, "b");
  assert.equal(id(window, "cities").hidden, true);
  press(window, "Escape");
  assert.equal(input.value, "");
});

test("disclosure: Enter and Space toggle a native button", () => {
  const window = open("disclosure");
  const toggle = id(window, "toggle");
  toggle.focus();
  press(window, "Enter");
  assert.equal(toggle.getAttribute("aria-expanded"), "true");
  assert.equal(id(window, "details").hidden, false);
  press(window, " ");
  assert.equal(toggle.getAttribute("aria-expanded"), "false");
  assert.equal(id(window, "details").hidden, true);
});

test("toast: announced without moving the focus, dismissing gives the focus back", async () => {
  const window = open("toast");
  assert.equal(id(window, "message").getAttribute("role"), "status");
  id(window, "save").focus();
  press(window, "Enter");
  await new Promise((resolve) => setTimeout(resolve, 80));
  assert.equal(id(window, "message").textContent, "Profile saved.");
  assert.equal(focus(window), "save");
  press(window, "Tab");
  assert.equal(focus(window), "dismiss");
  press(window, "Escape");
  assert.equal(id(window, "message").textContent, "");
  assert.equal(focus(window), "save");
});

test("every pattern page passes its own gates", async () => {
  const result = await run([folder], { allow: ["media"] });
  assert.equal(result.pages.length, 6);
  assert.deepEqual(result.gates.filter((gate) => gate.status !== "pass").map((gate) => [gate.gate, gate.status, gate.findings, gate.reasons]), [
    ["media", "empty", [], ["no video, audio, blink or marquee in 6 page(s)"]],
  ]);
  assert.equal(result.exitCode, 0);
});
