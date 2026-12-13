---
name: aria-patterns
description: Working reference code with keyboard support for a modal dialog, disclosure, tabs, menu button, combobox and toast. Use when you build one of these widgets or fix its roles, states or keys.
---

# ARIA patterns

ARIA changes what a screen reader says. It adds no behaviour: every key below needs code. A native element is better when there is one.

| You need | First choice | Pattern |
| --- | --- | --- |
| Show and hide one section | `<details>` and `<summary>` | [disclosure](patterns/disclosure.html) |
| A dialog that blocks the page | `<dialog>` with `showModal()` | [dialog](patterns/dialog.html) |
| Switch between views in one place | none | [tabs](patterns/tabs.html) |
| A list of actions behind a button | none | [menu button](patterns/menu-button.html) |
| A text field with suggestions | `<select>` if the list is short | [combobox](patterns/combobox.html) |
| Say that something happened | none | [toast](patterns/toast.html) |

Site navigation is not a `role="menu"`. Use links, and the disclosure pattern if they fold away.

## Keys

| Pattern | Key | What it does |
| --- | --- | --- |
| Disclosure | Enter, Space | open or close |
| Dialog | Tab, Shift+Tab | move inside the dialog, around at the end |
| | Escape | close without doing it, focus goes back to the opener |
| Tabs | Left, Right | select the next tab, around at the end |
| | Home, End | select the first or last tab |
| | Tab | leave the tabs, go to the panel |
| Menu button | Enter, Space, Down | open on the first item |
| | Up | open on the last item |
| | Up, Down, Home, End, a letter | move in the menu |
| | Escape | close, focus goes back to the button |
| | Tab | close and go on |
| Combobox | Down, Up | open, move through the options |
| | Enter | take the marked option |
| | Escape | close the list, a second time clears the field |
| Toast | Escape inside the toast | dismiss |

## Steps

1. Open the pattern file and copy the markup and the script. The comments say why a line is there.
2. Keep roles, states and ids when you move it into a component. Ids must be unique for each instance.
3. Change the state and the attribute in the same function: `hidden` with `aria-expanded`, the selected tab with `aria-selected` and `tabindex`.
4. Try every key from the table. Then run the check:

```bash
npx github:NHTanvir/skill-pack-ux-a11y gate dist/ --only aria,names,keyboard
```

## Often wrong

- `aria-hidden="true"` around something that can have the focus (4.1.2).
- The label changes together with the state: "Show" with `aria-expanded="true"`. Keep the label, change the state.
- A toast that disappears after some seconds although it holds an action (2.2.1), or that takes the focus.
- A live region that is added together with its text. Put the empty region into the page first (4.1.3).
- The destructive button gets the first focus. Focus the safe one.

More patterns: [ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/patterns/).
