---
name: reflow-zoom
description: Make layouts work at 320 pixels, with 200 percent zoom, with wider text spacing and with touch. Use for responsive CSS, sticky elements, fixed heights, tooltips and small controls.
---

# Reflow, zoom and targets

## Rules

- `<meta name="viewport" content="width=device-width, initial-scale=1">`. Never `user-scalable=no` or a small `maximum-scale` (1.4.4).
- At a width of 320 CSS pixels, the page scrolls in one direction only and loses nothing (1.4.10). Data tables, maps and code may scroll sideways in their own box: give that box `overflow: auto`, `tabindex="0"`, a role and a name.
- Text can grow to 200 percent (1.4.4). Use `rem` for font sizes, and no `font-size` in `vw` alone.
- Use `min-height`, not `height`, for boxes with text. Nothing may be cut off when a user sets line height 1.5, paragraph spacing 2 em, letter spacing 0.12 em and word spacing 0.16 em (1.4.12).
- The page works in portrait and in landscape (1.3.4).
- Targets for a pointer are at least 24 by 24 CSS pixels, or have that much space around them (2.5.8). Links inside a sentence are an exception. 44 pixels are more comfortable for touch.
- Content that appears on hover also appears on focus, stays while the pointer is on it, and closes with Escape (1.4.13).
- An action runs on `click`, not on `pointerdown`, so that people can move away and cancel (2.5.2). Swipes and pinches have a button that does the same (2.5.1).

## Layout that reflows

```css
.cards { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(min(16rem, 100%), 1fr)); }
.row { display: flex; flex-wrap: wrap; gap: 0.75rem; }
img, video { max-width: 100%; height: auto; }
```

`min(16rem, 100%)` keeps a column from being wider than a narrow screen.

## Check

There is no gate for this skill except the zoom lock (`--only page`): the gates don't render. Use a browser:

1. Set the window to 320 CSS pixels, or 1280 pixels with 400 percent zoom.
2. In the console, `document.documentElement.scrollWidth > document.documentElement.clientWidth` must be `false`.
3. Zoom to 200 percent and use the page again, also its menus and dialogs.
