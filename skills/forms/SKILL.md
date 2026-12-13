---
name: forms
description: Build forms that people can fill in with a screen reader, a keyboard or a password manager, with labels, hints, autocomplete and clear errors. Use for any input, sign-up, checkout, search or sign-in.
---

# Forms

## One field

```html
<label for="email">Email</label>
<p id="email-hint">We send the receipt here.</p>
<input id="email" name="email" type="email" autocomplete="email" required
       aria-describedby="email-hint email-error" aria-invalid="true">
<p id="email-error">Enter an email address with an @, like name@example.com.</p>
```

- Every field has a visible `<label>` (3.3.2, 4.1.2). A placeholder is not a label: it disappears when you type.
- Group radio buttons and related checkboxes in `<fieldset>` with a `<legend>` (1.3.1).
- Say which fields are required or optional in text, not by colour alone (1.4.1, 3.3.2).
- Fields about the user get their `autocomplete` value: `name`, `email`, `tel`, `street-address`, `postal-code` (1.3.5).
- Set `aria-invalid="true"` only while the field has an error.

## Errors

1. Keep what the user typed.
2. Say in text which field is wrong and how to fix it (3.3.1, 3.3.3). "Enter a date after today", not "Invalid input".
3. Put the message next to the field and connect it with `aria-describedby`.
4. With several errors, put a summary with links to the fields on top, and move the focus to it after sending.
5. If the page doesn't reload, announce a result with `role="status"` (4.1.3).

Don't show errors while somebody is still typing the first time. Don't disable the submit button without saying what is missing.

## Steps, money and sign-in

- Don't ask for the same information twice in one process: fill it in or let the user pick it (3.3.7).
- For orders, contracts and deleted data, let the user review, correct or undo (3.3.4).
- Sign-in must not depend on remembering or copying something by hand: allow pasting and password managers, use `autocomplete="current-password"` and `autocomplete="one-time-code"` (3.3.8).
- If a session ends, warn before and let the user extend it (2.2.1).

## Check

```bash
npx github:NHTanvir/skill-pack-ux-a11y gate dist/ --only forms
```

Then send the form empty and with wrong values, using the keyboard only.
