---
name: keyboard-focus
description: Make every control reachable and usable with the keyboard, with a visible focus that goes to the right place. Use for custom controls, overlays, sticky headers, single-page navigation and any CSS that touches outline.
---

# Keyboard and focus

## Reach and use

- Everything that works with a mouse works with the keyboard (2.1.1), and the Tab key can always leave it (2.1.2).
- Native controls are in the Tab order already. Use `tabindex="0"` only for a custom control and `tabindex="-1"` for a target that only scripts focus. Never use a positive `tabindex`: it breaks the order of the page (2.4.3).
- Dragging needs a way to do the same with single clicks, like "Move up" and "Move down" buttons (2.5.7).
- A shortcut that is a single letter needs a way to switch it off or change it, or works only while its control has the focus (2.1.4).

## Show the focus

```css
:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
```

- Never write `outline: none` without a replacement in the same place (2.4.7). `box-shadow` alone disappears in forced-colours mode, so keep an outline: `outline: 2px solid transparent` next to the shadow is enough there.
- The focus style needs 3:1 contrast against what is next to it (1.4.11).
- A sticky header must not cover the focused element (2.4.11): `html { scroll-padding-block: 5rem 1rem; }` with the height of your header.

## Move the focus only for a reason

| What happens | Where the focus goes |
| --- | --- |
| A modal dialog opens | into the dialog |
| It closes | back to the control that opened it |
| A focused element is removed | to the next useful element, not to `<body>` |
| The route changes in a single-page app | to the new `<h1 tabindex="-1">`, and update `document.title` |
| A toast or a result count appears | it stays where it is, use `role="status"` (4.1.3) |

Focusing or typing into a field must not open a new page or send the form by surprise (3.2.1, 3.2.2).

## Skip link

```html
<a class="skip" href="#main">Skip to content</a>
...
<main id="main" tabindex="-1">
```

It is the first link of the page. It may be off screen until it has the focus. Never hide it with `display: none`.

## Check

```bash
npx github:NHTanvir/skill-pack-ux-a11y gate dist/ --only keyboard,focus-style
```

The gates can't see listeners that a script adds. Go through the page with Tab, Shift+Tab, Enter, Space, Escape and the arrow keys.
