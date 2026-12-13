---
name: a11y-router
description: Start here when you build or change web UI that people have to use with a keyboard, a screen reader, zoom or low vision. Picks the right accessibility skill for the task and runs WCAG 2.2 checks on the built HTML.
---

# Accessibility: pick a skill, build, run the gates

## 1. Load only the skill you need

| Task | Skill |
| --- | --- |
| Page structure, headings, lists, tables, links, images | `semantic-html` |
| Focus order, focus style, skip link, route changes | `keyboard-focus` |
| Inputs, labels, errors, sign-in | `forms` |
| Colours, themes, states | `color-contrast` |
| Dialog, tabs, menu, combobox, toast, show and hide | `aria-patterns` |
| Animation, video, audio | `motion-media` |
| Narrow screens, zoom, touch targets | `reflow-zoom` |

## 2. Run the gates on the built HTML

```bash
npx github:NHTanvir/skill-pack-ux-a11y gate dist/
```

It needs HTML files. For an app that renders in the browser, save the rendered HTML of each page first.

| Exit code | Meaning | What to do |
| --- | --- | --- |
| 0 | every gate ran and found nothing | go on with step 4 |
| 1 | wrong use or an error | read the message |
| 2 | findings | fix them, run again |
| 3 | a gate could not run or had nothing to check | **this is not a pass**, go on with step 3 |

Gates: `page`, `names`, `structure`, `forms`, `aria`, `media`, `keyboard`, `focus-style`, `contrast`. Run one with `--only forms`.

## 3. Deal with exit code 3

Read the reason under the gate.

- "stylesheet not read": save the stylesheet inside the checked folder.
- "could not decide", "no captions track" or "a picture, gradient": look at that element yourself and tell the user what you saw.
- "no form fields in 4 page(s)": if the pages really have none, run again with `--allow-skip forms`. Name single gates and tell the user which ones. Don't use `all` to get a green run.

## 4. Check by hand what the gates can't see

The gates parse HTML. They don't render it and they don't run its scripts. Look at these in a browser:

1. Use the page with the keyboard only. Every control works, the focus is visible and never hidden behind a sticky header (2.1.1, 2.4.7, 2.4.11).
2. Make the window 320 CSS pixels wide. Nothing is cut off and the page doesn't scroll sideways (1.4.10).
3. Check that controls are 24 by 24 CSS pixels or have enough space around them (2.5.8), and that borders and icons have 3:1 contrast (1.4.11).

## 5. Report

```bash
npx github:NHTanvir/skill-pack-ux-a11y report dist/ --out a11y-report.md
```

The report lists all 55 level A and AA criteria and says which ones nobody has evaluated. Tell the user what was checked, what was found and what is open. Never write that a page is "accessible" or "WCAG conformant" because the gates passed.
