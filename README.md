# skill-pack-ux-a11y — accessibility skill pack for AI agents with fail-closed WCAG 2.2 gates

[![CI](https://github.com/NHTanvir/skill-pack-ux-a11y/actions/workflows/ci.yml/badge.svg)](https://github.com/NHTanvir/skill-pack-ux-a11y/actions/workflows/ci.yml)
[![Node 22 | 24](https://img.shields.io/badge/node-22%20%7C%2024-3c873a)](package.json)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

Eight short skills that teach a coding agent to build web UI for keyboard, screen reader and zoom users, and a command that checks the built HTML against WCAG 2.2. A check that could not run, or found nothing to check, is never reported as a pass.

## Install

The skills, for any agent that reads `SKILL.md` files:

```bash
npx skills add NHTanvir/skill-pack-ux-a11y
```

Or copy the folders from `skills/` into `.claude/skills/`. The checks need no install, only Node 22.22.2 or newer (24.15 or newer for Node 24):

```bash
npx github:NHTanvir/skill-pack-ux-a11y gate dist/
```

## Use

Point `gate` at a folder of built HTML or at one file. This is the [example page](examples/signup/index.html) with 13 mistakes:

```console
$ npx github:NHTanvir/skill-pack-ux-a11y gate examples/signup
FAIL              page (3 checked)
    examples/signup/index.html  html  Documents must have <title> element to aid in navigation  [2.4.2 A]
    examples/signup/index.html  html  <html> element must have a lang attribute  [3.1.1 A]
    examples/signup/index.html  meta[name="viewport"]  Zooming and scaling must not be disabled  [1.4.4 AA]
FAIL              names (2 checked)
    examples/signup/index.html  img  Images must have alternative text  [1.1.1 A]
FAIL              structure (5 checked)
    examples/signup/index.html  h3  Heading levels should only increase by one  [best practice]
    examples/signup/index.html  ul  <ul> and <ol> must only directly contain <li>, <script> or <template> elements  [1.3.1 A]
FAIL              forms (2 checked)
    examples/signup/index.html  #email  Form elements must have labels  [4.1.2 A]
FAIL              aria (7 checked)
    examples/signup/index.html  button  ARIA attributes must conform to valid values  [4.1.2 A]
FAIL              media (1 checked)
    examples/signup/index.html  html > body > marquee  <marquee> moves and can't be paused  [2.2.2 A]
FAIL              keyboard (3 checked)
    examples/signup/index.html  html > body > div  <div> has a click handler but no role, no tabindex, no key handler; use a <button>  [2.1.1 A]
    examples/signup/index.html  html > body > button  tabindex="3" moves this element out of the page order; use 0  [2.4.3 A]
FAIL              focus-style (3 checked)
    examples/signup/index.html  button:focus  The outline is removed and no focus style for this selector replaces it  [2.4.7 AA]
FAIL              contrast (7 checked)
    examples/signup/index.html  html > body > p  Text contrast is 2.84:1, it needs 4.5:1  [1.4.3 AA]

1 page(s): 0 gates passed, 9 failed with 13 finding(s), 0 skipped, 0 had nothing to check
```

And this is a page without mistakes that the gates still don't wave through:

```console
$ npx github:NHTanvir/skill-pack-ux-a11y gate skills/aria-patterns/patterns/tabs.html
PASS              page (4 checked)
PASS              names (3 checked)
PASS              structure (2 checked)
NOTHING TO CHECK  forms
    no form fields in 1 page(s)
PASS              aria (54 checked)
NOTHING TO CHECK  media
    no video, audio, blink or marquee in 1 page(s)
PASS              keyboard (6 checked)
PASS              focus-style (11 checked)
PASS              contrast (5 checked)

1 page(s): 7 gates passed, 0 failed with 0 finding(s), 0 skipped, 2 had nothing to check
This is not a pass. Make the gate run, or name it in --allow-skip if it does not apply here.
```

It has no form and no video, so nobody checked forms or video. If that is right for your page, say so with `--allow-skip forms,media`.

`report` writes the same result as a table of all 55 level A and AA criteria, each one with problems found, no problem found by the automatic checks, or not evaluated: [example report](examples/report.md).

### Exit codes

| Code | Meaning |
| --- | --- |
| 0 | every gate ran and found nothing |
| 1 | wrong use, unreadable input or an error |
| 2 | findings |
| 3 | a gate could not run or had nothing to check |

Findings win: a run with both exits with 2. `--allow-skip` excuses the gates you name from code 3. It never hides findings, and a run in which no gate passed still exits with 3.

### Options

| Option | For | Meaning |
| --- | --- | --- |
| `--only <gates>` | gate, report | run only these gates, separated by commas |
| `--allow-skip <gates>` | gate, report | these gates may be skipped or empty, `all` for every gate |
| `--json` | gate | print JSON |
| `--out <file>` | report | write to a new file, never over an existing one |

### Gates

| Gate | Criteria | Checks |
| --- | --- | --- |
| `page` | 1.4.4, 2.2.1, 2.4.1, 2.4.2, 3.1.1, 3.1.2 | title, language, zoom lock, timed refresh, a way past repeated blocks |
| `names` | 1.1.1, 2.4.4, 4.1.2 | images, links, buttons and frames have a name |
| `structure` | 1.3.1 | headings, lists and tables |
| `forms` | 1.3.5, 3.3.2, 4.1.2 | labels and `autocomplete` values |
| `aria` | 1.1.1, 1.3.1, 4.1.2 | roles and `aria-*` attributes |
| `media` | 1.2.2, 1.4.2, 2.2.2 | captions track, sound that starts by itself, `<marquee>` and `<blink>` |
| `keyboard` | 2.1.1, 2.4.3 | click attributes on elements that aren't controls, positive `tabindex` |
| `focus-style` | 2.4.7 | `outline: none` without another focus style |
| `contrast` | 1.4.3 | text contrast from the CSS cascade |

The first five use [axe-core](https://github.com/dequelabs/axe-core) in [jsdom](https://github.com/jsdom/jsdom). The others are own checks. Heading order and a few more rules are good practice, not WCAG failures: they are marked "best practice".

### Skills

| Skill | For |
| --- | --- |
| `a11y-router` | picks the skill, runs the gates |
| `semantic-html` | page structure, links, buttons, images |
| `keyboard-focus` | focus order, focus style, where the focus goes |
| `forms` | labels, errors, sign-in |
| `color-contrast` | colour pairs, states, themes |
| `aria-patterns` | six working pages: [dialog](skills/aria-patterns/patterns/dialog.html), [disclosure](skills/aria-patterns/patterns/disclosure.html), [tabs](skills/aria-patterns/patterns/tabs.html), [menu button](skills/aria-patterns/patterns/menu-button.html), [combobox](skills/aria-patterns/patterns/combobox.html), [toast](skills/aria-patterns/patterns/toast.html) |
| `motion-media` | animation, video, audio |
| `reflow-zoom` | 320 px screens, zoom, target size |

## When to use something else

Use [ux-ui-agent-skills](https://github.com/plugin87/ux-ui-agent-skills) if you want a whole design system doctrine with many reference systems, design tokens, framework adapters and visual checks in a real browser. This pack is only about accessibility: small, and strict about saying what it did not check.

## Questions

**How do I make Claude Code build accessible UI?** Install the skills. The agent loads `a11y-router`, then only the skill for the part it is building, and runs `gate` on the result. You still have to test with a keyboard and a screen reader.

**How do I run axe-core in CI without a browser?** Build your site to HTML and run `npx github:NHTanvir/skill-pack-ux-a11y gate dist/`. It runs axe-core in jsdom. Rules that need a rendered page can't work there, so the pack leaves them out or says that it could not decide.

**What does WCAG 2.2 add for developers?** Among others: the focused element must not be fully covered (2.4.11), dragging needs an alternative (2.5.7), pointer targets are at least 24 by 24 CSS pixels or have enough space (2.5.8). All three need a browser, so the gates don't check them and the report lists them as not evaluated.

**How do I trap and return focus in a modal dialog?** Use `<dialog>` with `showModal()` if you can. If not, the [dialog pattern](skills/aria-patterns/patterns/dialog.html) keeps Tab inside, closes with Escape and gives the focus back to the button that opened it.

## Limits

- **No layout.** jsdom doesn't render. Reflow (1.4.10), contrast of borders and icons (1.4.11), text spacing (1.4.12), covered focus (2.4.11) and target size (2.5.8) are not checked. The gates touch 19 of the 55 criteria, and only a part of each. Exit code 0 does not mean that a page meets WCAG.
- **No scripts.** Scripts of the checked page never run, so HTML that a framework renders in the browser is missing, and so are listeners added with `addEventListener`. Check the rendered HTML.
- **Nothing is loaded.** Stylesheets inside the checked folder are read from disk. Stylesheets from other places and `@import` make the CSS gates skip.
- `contrast` looks at the default theme without hover and focus, and can't know when elements lie on top of each other. Pictures, gradients, opacity and colours like `oklch()` are skipped.
- `media` can't tell whether captions are right. `focus-style` compares selectors, so a focus style under a different selector is not recognised.
- The patterns are tested with key events in jsdom and were tried once with real keys in Chrome on Linux. They were not tested with a screen reader or in other browsers. The pack was not tested on Windows or macOS.

## Contributing

```bash
npm ci --ignore-scripts
npm run check
```

This checks types, builds `skills/a11y-router/scripts/a11y-gate.mjs` (commit it) and runs the tests. A new axe-core rule needs a broken example in `test/gates.test.ts` that proves it works without layout.

## License

[MIT](LICENSE). axe-core (MPL-2.0) and jsdom (MIT) are installed as dependencies and are not part of this repository.
