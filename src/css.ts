/** A small CSS reader: nested blocks, strings and comments. It splits, it does not validate. */
export interface Declaration { prop: string; value: string }
export interface Rule { selector: string; parents: string[]; declarations: Declaration[] }

export function parseCss(css: string): Rule[] {
  const rules: Rule[] = [];
  const stack: Rule[] = [];
  let text = "";
  let parens = 0;
  const declaration = () => {
    const colon = text.indexOf(":");
    const rule = stack.at(-1);
    if (rule && colon > 0) {
      rule.declarations.push({ prop: text.slice(0, colon).trim().toLowerCase(), value: text.slice(colon + 1).trim() });
    }
    text = "";
  };
  for (let i = 0; i < css.length; i++) {
    const char = css[i]!;
    if (char === "/" && css[i + 1] === "*") {
      const end = css.indexOf("*/", i + 2);
      i = end < 0 ? css.length : end + 1;
      text += " ";
    } else if (char === '"' || char === "'") {
      let end = i + 1;
      while (end < css.length && css[end] !== char) end += css[end] === "\\" ? 2 : 1;
      text += css.slice(i, end + 1);
      i = end;
    } else if (char === "{" && !parens) {
      const rule = { selector: text.trim().replace(/\s+/g, " "), parents: stack.map((r) => r.selector), declarations: [] };
      rules.push(rule);
      stack.push(rule);
      text = "";
    } else if (char === ";" && !parens) {
      declaration();
    } else if (char === "}" && !parens) {
      declaration();
      stack.pop();
    } else {
      if (char === "(") parens++;
      if (char === ")" && parens) parens--;
      text += char;
    }
  }
  return rules;
}
