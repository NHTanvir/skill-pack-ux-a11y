# Accessibility check report

Pages: `examples/signup/index.html`

This is a draft from automatic checks, not a conformance statement. 43 of the 55 WCAG 2.2 level A and AA criteria were not evaluated at all.

## Findings

| Page | Element | Problem | Criterion |
| --- | --- | --- | --- |
| `examples/signup/index.html` | `html` | Documents must have &#60;title&#62; element to aid in navigation | 2.4.2 A |
| `examples/signup/index.html` | `html` | &#60;html&#62; element must have a lang attribute | 3.1.1 A |
| `examples/signup/index.html` | `meta[name="viewport"]` | Zooming and scaling must not be disabled | 1.4.4 AA |
| `examples/signup/index.html` | `img` | Images must have alternative text | 1.1.1 A |
| `examples/signup/index.html` | `h3` | Heading levels should only increase by one | best practice |
| `examples/signup/index.html` | `ul` | &#60;ul&#62; and &#60;ol&#62; must only directly contain &#60;li&#62;, &#60;script&#62; or &#60;template&#62; elements | 1.3.1 A |
| `examples/signup/index.html` | `#email` | Form elements must have labels | 4.1.2 A |
| `examples/signup/index.html` | `button` | ARIA attributes must conform to valid values | 4.1.2 A |
| `examples/signup/index.html` | `html > body > marquee` | &#60;marquee&#62; moves and can't be paused | 2.2.2 A |
| `examples/signup/index.html` | `html > body > div` | &#60;div&#62; has a click handler but no role, no tabindex, no key handler; use a &#60;button&#62; | 2.1.1 A |
| `examples/signup/index.html` | `html > body > button` | tabindex="3" moves this element out of the page order; use 0 | 2.4.3 A |
| `examples/signup/index.html` | `button:focus` | The outline is removed and no focus style for this selector replaces it | 2.4.7 AA |
| `examples/signup/index.html` | `html > body > p` | Text contrast is 2.84:1, it needs 4.5:1 | 1.4.3 AA |

## Gates

| Gate | Result | Checked | Reason |
| --- | --- | --- | --- |
| page | fail | 3 |  |
| names | fail | 2 |  |
| structure | fail | 5 |  |
| forms | fail | 2 |  |
| aria | fail | 7 |  |
| media | fail | 1 |  |
| keyboard | fail | 3 |  |
| focus-style | fail | 3 |  |
| contrast | fail | 7 |  |

## Criteria

| Criterion | Level | State | Gates |
| --- | --- | --- | --- |
| 1.1.1 Non-text Content | A | **1 problem(s) found** | names, aria |
| 1.2.1 Audio-only and Video-only (Prerecorded) | A | Not evaluated | none |
| 1.2.2 Captions (Prerecorded) | A | Not evaluated | media |
| 1.2.3 Audio Description or Media Alternative (Prerecorded) | A | Not evaluated | none |
| 1.2.4 Captions (Live) | AA | Not evaluated | none |
| 1.2.5 Audio Description (Prerecorded) | AA | Not evaluated | none |
| 1.3.1 Info and Relationships | A | **1 problem(s) found** | structure, aria |
| 1.3.2 Meaningful Sequence | A | Not evaluated | none |
| 1.3.3 Sensory Characteristics | A | Not evaluated | none |
| 1.3.4 Orientation | AA | Not evaluated | none |
| 1.3.5 Identify Input Purpose | AA | Not evaluated | forms |
| 1.4.1 Use of Color | A | Not evaluated | none |
| 1.4.2 Audio Control | A | Not evaluated | media |
| 1.4.3 Contrast (Minimum) | AA | **1 problem(s) found** | contrast |
| 1.4.4 Resize Text | AA | **1 problem(s) found** | page |
| 1.4.5 Images of Text | AA | Not evaluated | none |
| 1.4.10 Reflow | AA | Not evaluated | none |
| 1.4.11 Non-text Contrast | AA | Not evaluated | none |
| 1.4.12 Text Spacing | AA | Not evaluated | none |
| 1.4.13 Content on Hover or Focus | AA | Not evaluated | none |
| 2.1.1 Keyboard | A | **1 problem(s) found** | keyboard |
| 2.1.2 No Keyboard Trap | A | Not evaluated | none |
| 2.1.4 Character Key Shortcuts | A | Not evaluated | none |
| 2.2.1 Timing Adjustable | A | Not evaluated | page |
| 2.2.2 Pause, Stop, Hide | A | **1 problem(s) found** | media |
| 2.3.1 Three Flashes or Below Threshold | A | Not evaluated | none |
| 2.4.1 Bypass Blocks | A | Not evaluated | page |
| 2.4.2 Page Titled | A | **1 problem(s) found** | page |
| 2.4.3 Focus Order | A | **1 problem(s) found** | keyboard |
| 2.4.4 Link Purpose (In Context) | A | Not evaluated | names |
| 2.4.5 Multiple Ways | AA | Not evaluated | none |
| 2.4.6 Headings and Labels | AA | Not evaluated | none |
| 2.4.7 Focus Visible | AA | **1 problem(s) found** | focus-style |
| 2.4.11 Focus Not Obscured (Minimum) | AA | Not evaluated | none |
| 2.5.1 Pointer Gestures | A | Not evaluated | none |
| 2.5.2 Pointer Cancellation | A | Not evaluated | none |
| 2.5.3 Label in Name | A | Not evaluated | none |
| 2.5.4 Motion Actuation | A | Not evaluated | none |
| 2.5.7 Dragging Movements | AA | Not evaluated | none |
| 2.5.8 Target Size (Minimum) | AA | Not evaluated | none |
| 3.1.1 Language of Page | A | **1 problem(s) found** | page |
| 3.1.2 Language of Parts | AA | Not evaluated | page |
| 3.2.1 On Focus | A | Not evaluated | none |
| 3.2.2 On Input | A | Not evaluated | none |
| 3.2.3 Consistent Navigation | AA | Not evaluated | none |
| 3.2.4 Consistent Identification | AA | Not evaluated | none |
| 3.2.6 Consistent Help | A | Not evaluated | none |
| 3.3.1 Error Identification | A | Not evaluated | none |
| 3.3.2 Labels or Instructions | A | No problem found by the automatic checks, check the rest by hand | forms |
| 3.3.3 Error Suggestion | AA | Not evaluated | none |
| 3.3.4 Error Prevention (Legal, Financial, Data) | AA | Not evaluated | none |
| 3.3.7 Redundant Entry | A | Not evaluated | none |
| 3.3.8 Accessible Authentication (Minimum) | AA | Not evaluated | none |
| 4.1.2 Name, Role, Value | A | **2 problem(s) found** | names, forms, aria |
| 4.1.3 Status Messages | AA | Not evaluated | none |
