---
name: semantic-html
description: Write HTML whose headings, landmarks, lists, tables, links, buttons and images make sense to a screen reader. Use when you create or review page markup or templates.
---

# Semantic HTML

Use the native element first. It brings its role, its name, its keyboard support and its states.

## Page

- `<html lang="en">` with the real language (3.1.1). Mark a passage in another language with its own `lang` (3.1.2).
- A `<title>` that names this page first, then the site (2.4.2).
- One `<main>`, plus `<header>`, `<nav>` and `<footer>`. Give two `<nav>` elements different `aria-label` values. Landmarks and a skip link let people jump over repeated blocks (2.4.1).
- Keep the source order the reading order. Don't reorder content with CSS `order` or grid placement if the meaning changes (1.3.2).

## Headings, lists, tables

- Headings describe the section below them (2.4.6). Don't pick a level for its size. Going down, don't skip a level: good practice, not a WCAG failure by itself.
- Groups of items are `<ul>`, `<ol>` or `<dl>`. Only `<li>` goes directly into `<ul>` and `<ol>` (1.3.1).
- Data goes into `<table>` with `<th scope="col">` or `<th scope="row">` (1.3.1) and a `<caption>` if the title isn't clear. No tables for layout.

## Links and buttons

- It goes somewhere: `<a href>`. It does something: `<button type="button">`. Never a `<div>` with `onclick` (2.1.1, 4.1.2).
- The link text says where it goes, also without the sentence around it: "Read the 2026 price list", not "click here" (2.4.4).
- A button with only an icon needs a name: `<button aria-label="Close">` and `aria-hidden="true"` on the SVG (4.1.2).
- If a control has visible text, its accessible name contains that text (2.5.3).

## Images

- The `alt` says what the image says in this place (1.1.1). For a linked image, that is the target of the link.
- Decoration gets `alt=""`. Leaving `alt` out is wrong: some screen readers then read the file name.
- A chart needs a short `alt` and the data as text or a table near it.
- Write text as text, not as a picture of text (1.4.5).

## Check

```bash
npx github:NHTanvir/skill-pack-ux-a11y gate dist/ --only page,names,structure
```
