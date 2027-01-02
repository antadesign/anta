# Checkbox

Checkboxes let users select one or more items from a set, or toggle an option on or off. Use them for multiple independent choices; for a single immediate setting, use a switch instead.

Use `defaultValue` for an initial choice, or pair `value` with
`onValueChange` to control it. Pass `'indeterminate'` for a mixed selection,
such as a parent checkbox whose children have different states.

## Tone

`tone` colors the **mark** — the checked-box fill and, for a tinted tone, the
unselected box border (a light shade of the fill that darkens on hover and active,
like the neutral border; `neutral` keeps a grey border). The label and hint stay
neutral. Six named tones (`neutral` default), or pass any CSS color for a custom tone.

```tsx
<Checkbox defaultValue tone="neutral">Neutral</Checkbox>
<Checkbox defaultValue tone="brand">Brand</Checkbox>
<Checkbox defaultValue tone="critical">Critical</Checkbox>
<Checkbox defaultValue tone="mediumaquamarine">Custom color</Checkbox>
```

## Selected-only tone

`toneScope="selected"` applies the checkbox's `tone` to the **checked mark only** —
the empty box stays neutral grey until it's checked. Use it when a resting tinted
border would read as a validation error.

```tsx
<Checkbox tone="brand" toneScope="selected">Off stays neutral</Checkbox>
<Checkbox defaultValue tone="critical" toneScope="selected">Checked mark tinted</Checkbox>
```

## Coloring the text

There's no text-tone prop. To tint the **label**, set `color` on the checkbox with a
theme-aware `--text-N-{tone}` token (the label inherits it); for the **hint**, add a
`color` rule on the `a-checkbox-hint` child. Pair either with `tone`
to tint the whole control.

```css
/* Mark via the prop, text via a plain color rule — the label inherits the host
   color, the hint is targeted directly. The class is just for the demo — swap
   your own selector. */
a-checkbox.toned-text { color: var(--text-1-critical); }
a-checkbox.toned-text a-checkbox-hint { color: var(--text-3-critical); }
```

## Size

Three sizes scale the box **and** the label + hint type together: `small`
(14px box / 13px label), `medium` (16px / 15px, the default), and `large`
(18px / 17px).

```tsx
<Checkbox defaultValue size="small">Small</Checkbox>
<Checkbox defaultValue>Medium</Checkbox>
<Checkbox defaultValue size="large">Large</Checkbox>
```

## Label and hint

Pass the label as `children` or the `label` prop. Add a `hint` for a secondary line beneath. For a label-less checkbox (e.g. a table "select all"), pass `aria-label`.

```tsx
<Checkbox label="Email notifications" hint="Weekly digest, never marketing." />
<Checkbox aria-label="Select all rows" />
```

## States

Checkboxes are unchecked, checked, or indeterminate (for partial selection in groups).

```tsx
<Checkbox defaultValue label="Checked" />
<Checkbox label="Unchecked" />
<Checkbox defaultValue="indeterminate" label="Indeterminate" />
```

## Disabled

The `disabled` attribute dims the checkbox and removes it from the tab order.

```tsx
<Checkbox disabled label="Disabled" />
<Checkbox disabled defaultValue label="Disabled checked" />
```

## Controlled

Uncontrolled by default: pass `defaultValue` and read the value from `onValueChange` or at form-submit. Make it controlled with `value` and `onValueChange` to drive it from your store.

Omit `value` or pass `undefined` to release control and retain the applied state.
Form reset and browser restoration preserve a controlled state. An uncontrolled
reset restores `defaultValue` and makes later default changes apply until the
next interaction or restoration.

```tsx
const [agreed, setAgreed] = useState(false)

<Checkbox
  value={agreed}
  onValueChange={setAgreed}
>
  I agree
</Checkbox>
```

`onStateChange` fires before the element applies, with signature `(event, { next, prev })`. Call `event.preventDefault()` to veto the change.

## Events

Three callbacks, in firing order:

| Callback | When | Cancelable | Payload |
|---|---|---|---|
| `onStateChange(e, { next, prev })` | **before** the toggle applies | ✅ `e.preventDefault()` vetoes | next / prev state |
| `onValueChange(checked)` | When the user requests a change | — | Boolean checked state. Toggling an indeterminate checkbox requests `true`. |
| `onChange(e)` | **after** it applies | — | native `change` event |

Update `value` in `onValueChange` for a controlled checkbox. Use `onStateChange`
to veto a toggle and `onChange` to observe the applied state.

```tsx
<Checkbox onValueChange={save}>Subscribe</Checkbox>
```

## Indeterminate

Set `value="indeterminate"` to show the "mixed" state (minus glyph). Common for a parent checkbox whose state derives from its children: all on = checked, all off = unchecked, mixed = indeterminate.

```tsx
function ParentChild() {
  const [on, setOn] = useState([true, false])
  return (
    <>
      <Checkbox
        value={on[0] && on[1] ? true : on[0] || on[1] ? 'indeterminate' : false}
        onValueChange={next => setOn([next, next])}
      >
        Parent
      </Checkbox>
      <div style={{ marginInlineStart: 24 }}>
        <Checkbox
          value={on[0]}
          onValueChange={next => setOn([next, on[1]])}
        >
          Child 1
        </Checkbox>
        <Checkbox
          value={on[1]}
          onValueChange={next => setOn([on[0], next])}
        >
          Child 2
        </Checkbox>
      </div>
    </>
  )
}
```

## Accessibility

The label names the checkbox for screen readers, and the hint supplies its
description. Without a visible label, pass `aria-label`. Screen readers
announce the current state.

Space toggles the checkbox. Follows the [WAI-ARIA checkbox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/).

## Component props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `defaultValue?` | CheckboxValue | false | Initial selection and form reset value for an uncontrolled checkbox. |
| `disabled?` | boolean | — | Disable the checkbox (no interaction, dropped from the tab order). |
| `form?` | string | — | ID of the associated HTML form. Use this when the checkbox sits outside it. |
| `formValue?` | string | "on" | Value submitted with the form when checked — like a native checkbox. |
| `hint?` | ReactNode | — | Secondary text rendered under the label and exposed as the checkbox's accessible description. Not part of the accessible name. |
| `label?` | string | — | Visible label. Use children for richer content. Pass an accessible name through `label`, children, or `aria-label`. |
| `name?` | string | — | Form field name. The checkbox submits under this name when checked. |
| `onChange?` | (event) => void | — | Fired *after* the checked state changes — a native `change` event (the post-apply counterpart to `onStateChange`). Not cancelable. For a controlled checkbox this fires once you've updated `value`. |
| `onStateChange?` | (event, detail) => void | — | Fired on click / Space *before* the element applies any change. Event-first so `event.preventDefault()` is the synchronous veto (uncontrolled mode); `detail` carries `{ next, prev }`. In controlled mode the element never self-applies — answer by updating `value`, reject by doing nothing. |
| `onValueChange?` | (checked) => void | — | Reports the next checked state requested by the user. Toggling an indeterminate checkbox requests `true`. |
| `round?` | boolean \| number \| string | — | Round the checkbox mark to a circle (`border-radius: 999px` on the box). Pass a `number` (px) or a CSS length string for a rounded-square mark instead. |
| `size?` | 'small' \| 'medium' \| 'large' | 'medium' | Size variant. small=14px, medium=16px, large=18px box. |
| `tone?` | 'brand' \| 'neutral' \| 'info' \| 'success' \| 'warning' \| 'critical' \| (string & {}) | 'neutral' | Color of the **mark**. In the default `all` scope this colors the checked-box fill and unselected box border. A named tone or any literal CSS color (`'#ff1493'`, `'rebeccapurple'`) for a one-off custom tone. Named tones track light/dark mode automatically; a custom color keeps its hue + chroma and pins lightness to the fill curve. Set `toneScope="selected"` to tone only the checked mark and leave the empty box neutral. The label + hint stay neutral — recolor them in plain CSS via the theme-aware `--text-N-{tone}` tokens. |
| `toneScope?` | 'all' \| 'selected' | 'all' | Apply `tone` to every state, or only while checked so the empty box stays neutral. `selected` is useful when a tinted resting border would read as a validation state. |
| `value?` | CheckboxValue | — | Controlled selection. A mixed selection displays a minus and requests `true` when toggled. Update this prop in `onValueChange`. |

## Web Component

Use `<a-checkbox>` directly outside JSX. Set `role="checkbox"` and `tabindex="0"`
for keyboard access. Its label and hint supply the accessible name and
description.

Use `value="true"` or `value="false"` to control the selection. Checkbox also accepts `value="indeterminate"`. Use `default-value` for an initial selection and `form-value` for the string submitted when checked. Read or assign the current selection with `element.value` and its reset value with `element.defaultValue`.

```html
<a-checkbox role="checkbox" tabindex="0" name="updates" default-value="true">
  <a-checkbox-label>Email updates</a-checkbox-label>
  <a-checkbox-hint>Product and security notices.</a-checkbox-hint>
</a-checkbox>
```

### Form association

A checked Checkbox submits `"on"` under its `name`. Pass `formValue` to submit a different string.
An unchecked or indeterminate Checkbox contributes no entry. Set `form` to the form’s ID when the control sits outside it.

### Native HTML checkbox

For a standard HTML form, add `data-anta` to a native checkbox. It keeps the
browser's label behavior, checked and indeterminate states, and form submission
while using Anta's control surface.

`size`, `tone`, `tone-scope`, and `round` use the matching Checkbox visual
treatments.

```html
<div style="display: grid; gap: 8px">
  <label><input data-anta type="checkbox" name="updates" size="small" tone="brand"> Product updates</label>
  <label><input data-anta type="checkbox" name="security" tone="success" tone-scope="selected" checked> Security notices</label>
  <label><input data-anta type="checkbox" name="billing" size="large" round tone="warning" checked> Billing alerts</label>
</div>
```

## Styling

Reach for the props first: **`tone`** chooses the mark color and **`toneScope`**
chooses whether it applies in `all` states or only while `selected` (any CSS color
derives the full rest/hover/active curve in oklch); **`size`** controls dimensions + type.
To tint the label + hint, add a `color` rule (on the host for the label, on
`a-checkbox-hint` for the hint) with the `--text-N-{tone}` tokens — there's no
text-tone prop. The focus ring is the global
[`--focus-ring`](../colors.md#focus-ring).

```tsx
<Checkbox tone="#e0457b" defaultValue>Custom color</Checkbox>
```

For anything else, `<a-checkbox>` is light-DOM — the **box is `::before`**, the
**check/minus glyph is `::after`** (a masked SVG — swap `--checkbox-mask-check` for a
custom mark), the label/hint are the `a-checkbox-label` / `a-checkbox-hint` children.
Target them with plain CSS, **per state** (an un-layered rule beats `@layer anta`
without `!important`). The classes below are just for the demos:

```css
/* Outlined — an unfilled box: the checked box keeps its background and paints the
   border + checkmark in the tone color (light-dark() tunes both themes at once). */
a-checkbox.outlined:state(checked)::before {
  background: var(--checkbox-bg);
  border-color: light-dark(#5f4bc3, #7460d7);
}
a-checkbox.outlined:state(checked)::after {
  background-color: light-dark(#5f4bc3, #7460d7);
}

/* Customized — bold label, bigger circular box, bigger checkmark.
   Colors use light-dark() so they're tuned for both themes at once. */
a-checkbox.customized { font-weight: 700; }
a-checkbox.customized::before,
a-checkbox.customized::after { inline-size: 24px; block-size: 24px; margin-block-start: -2px; }
a-checkbox.customized::before { border-radius: 50%; border-width: 2px; }
a-checkbox.customized::after { mask-size: 16px; }                /* bigger mark */
a-checkbox.customized:state(checked)::before {
  background: light-dark(#1f6e5f, #2f9c84);
  border-color: light-dark(#1f6e5f, #2f9c84);
}

/* Beautified — a full white heart mark swapped in via --checkbox-mask-check
   (centered by the default mask-position), sized down a touch, on a pink fill */
a-checkbox.beautified {
  --checkbox-mask-check: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54z'/%3E%3C/svg%3E");
}
a-checkbox.beautified::before { border-radius: 8px; }
a-checkbox.beautified::after { mask-size: 10px; }            /* smaller heart */
a-checkbox.beautified:state(checked)::before {
  background: light-dark(#ec4899, #f472b6);                  /* pink, both themes */
  border-color: transparent;
}
```
