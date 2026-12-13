---
name: color-contrast
description: Choose and check text, control and state colours against the WCAG 2.2 contrast minimums. Use when you pick colours, design tokens, a dark theme, charts, or hover, focus and disabled states.
---

# Colour and contrast

## Minimums

| What | Ratio | Criterion |
| --- | --- | --- |
| Text | 4.5:1 | 1.4.3 |
| Large text: 24 px, or 18.66 px and bold | 3:1 | 1.4.3 |
| Borders of inputs, icons, focus style, parts of a chart | 3:1 against what is next to them | 1.4.11 |

Logos, decoration and disabled controls have no minimum. Placeholder text does: it is text. Don't round: 4.49:1 is below 4.5:1.

## Rules

1. Give tokens roles in pairs: `--ink` on `--paper`, `--on-accent` on `--accent`. Check each pair once and use only those pairs.
2. Set `color` and `background-color` together. If you set only one, the other may come from a theme you didn't test.
3. Check each state: hover, focus, selected, error, visited. And each theme: a dark theme needs its own check.
4. Text on a photo or a gradient needs a solid or nearly solid layer behind it. Check the worst spot.
5. Colour is never the only sign (1.4.1). Links inside a paragraph keep their underline, errors have text or an icon, chart lines have labels or patterns.
6. Don't make text lighter with `opacity`. Use a real colour that you can check.

## Check

```bash
npx github:NHTanvir/skill-pack-ux-a11y gate dist/ --only contrast
```

It resolves the CSS cascade with its variables and inheritance, in the default theme and without hover or focus. Text on pictures, gradients, with opacity or in colours like `oklch()` is reported as skipped: check it in the colour picker of the browser's developer tools. It does not check 1.4.11.
