import { readFileSync, realpathSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";
import type { DOMWindow } from "jsdom";

export interface Page { file: string; window: DOMWindow; css: string; cssProblems: string[] }

/** The real path of a linked file, if it is inside the checked folder. Other origins are never loaded. */
export function localFile(root: string, page: string, href: string): string | undefined {
  if (/^([a-z][a-z\d+.-]*:|\/\/)/i.test(href)) return;
  try {
    const path = decodeURIComponent(href.replace(/[?#].*$/s, ""));
    const real = realpathSync(path.startsWith("/") ? join(root, path) : resolve(dirname(page), path));
    return real.startsWith(realpathSync(root) + sep) ? real : undefined;
  } catch {
    return;
  }
}

/**
 * Parse a page without running its scripts and without loading anything it links to.
 * Stylesheets inside the checked folder are read from disk and put in place, so that the cascade is known.
 */
export async function loadPage(file: string, root: string): Promise<Page> {
  const { JSDOM, VirtualConsole } = await import("jsdom");
  const cssProblems: string[] = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", (error) => {
    if (/stylesheet/i.test(error.message)) cssProblems.push("a stylesheet could not be parsed");
  });
  // "outside-only" lets this tool run axe-core in the window. Scripts of the page stay off.
  const { window } = new JSDOM(readFileSync(file), { url: "https://page.invalid/", runScripts: "outside-only", virtualConsole });
  const { document } = window;
  for (const link of document.querySelectorAll<HTMLLinkElement>('link[rel~="stylesheet" i]')) {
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
  for (const style of document.querySelectorAll("style")) css += `${style.textContent}\n`;
  for (const element of document.querySelectorAll("[style]")) css += `${selector(element)}{${element.getAttribute("style")}}\n`;
  if (/@import\b/i.test(css.replace(/\/\*[\s\S]*?\*\//g, ""))) cssProblems.push("@import is not followed");
  return { file, window, css, cssProblems };
}

/** A short path that a person can find in the source. */
export function selector(element: Element): string {
  const parts: string[] = [];
  for (let node: Element | null = element; node && parts.length < 4; node = node.parentElement) {
    const name = node.localName;
    if (node.id && /^[\w-]+$/.test(node.id)) {
      parts.unshift(`#${node.id}`);
      break;
    }
    const same = [...(node.parentElement?.children ?? [])].filter((sibling) => sibling.localName === name);
    parts.unshift(same.length > 1 ? `${name}:nth-of-type(${same.indexOf(node) + 1})` : name);
  }
  return parts.join(" > ");
}
