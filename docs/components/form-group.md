# FormGroup

Use FormGroup to arrange fields. Give each field its own label and hint. The group controls their spacing and alignment. Put the group inside [Form](./form.md) when the fields need to submit together.

## Stacked fields

By default, each field gets its own row with its label above the control.

```tsx
<FormGroup>
  <Input label="First name" name="first" autoComplete="given-name" />
  <Input label="Middle name" name="middle" autoComplete="additional-name" />
  <Input label="Last name" name="last" autoComplete="family-name" />
</FormGroup>
```

## Labels beside the controls

Use `labelPosition="start"` to align the labels in one column. The longest label sets the column width, up to 10rem. Below a group width of 24rem, the labels move above their controls.

```tsx
<FormGroup labelPosition="start">
  <Input label="First name" name="first" autoComplete="given-name" />
  <Input label="Middle name" name="middle" autoComplete="additional-name" />
  <Input label="Last name" name="last" autoComplete="family-name" />
</FormGroup>
```

## Equal columns

Use `cols="3"` for three equal columns. The inputs share a top edge even when one label wraps. Drag the lower corner of the preview to see two fields per row, then one.

```tsx
<FormGroup cols="3">
  <Input label="First name" name="first" autoComplete="given-name" />
  <Input label="Middle name" name="middle" autoComplete="additional-name" />
  <Input label="Last name" name="last" autoComplete="family-name" />
</FormGroup>
```

## Mixed layout

Nest a group where the row changes. The street address fills its row. In the next group, City takes two tracks, while State and Postal code each take one. Each track needs 9rem plus the gap between tracks. With three tracks available, Postal code wraps. With two, State and Postal code share the row below City.

```tsx
<FormGroup>
  <Input label="Street address" name="street" autoComplete="street-address" />
  <FormGroup cols="2 1 1">
    <Input label="City" name="city" autoComplete="address-level2" />
    <Input label="State" name="state" autoComplete="address-level1" />
    <Input label="Postal code" name="postal" autoComplete="postal-code" />
  </FormGroup>
</FormGroup>
```

## Keep a row together

Use `wrap="never"` to keep the three fields on one row as the group narrows. Give each Input a minimum width with a class. The parent scrolls horizontally when the fields need more room.

```tsx
<div style={{ overflowX: 'auto' }}>
  <FormGroup cols="3" wrap="never">
    <Input className="name-field" label="First name" name="first" autoComplete="given-name" />
    <Input className="name-field" label="Middle name" name="middle" autoComplete="additional-name" />
    <Input className="name-field" label="Last name" name="last" autoComplete="family-name" />
  </FormGroup>
</div>
```

```css
.name-field { min-width: 9rem; }
```

## Component props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `cols?` | string | 1 | Equal column count or space-separated track spans, such as "2 1 1". |
| `labelPosition?` | 'top' \| 'start' | top | Places field labels above their controls or at the inline start. |
| `wrap?` | 'auto' \| 'never' | auto | Allows tracks to wrap as the group's width decreases. |

## Styling

In raw HTML, use `<a-form-group cols="3" label-position="start">` and register `@antadesign/anta/elements/a-form-group`. The full bundle includes the element.

Size the group through its surrounding layout. Apply field-specific styles directly to the fields.

## Example

```tsx
import { FormGroup, Input } from '@antadesign/anta'

function Demo() {
  return (
    <FormGroup cols="3">
      <Input label="First name" name="first" autoComplete="given-name" />
      <Input label="Middle name" name="middle" autoComplete="additional-name" />
      <Input label="Last name" name="last" autoComplete="family-name" />
    </FormGroup>
  )
}
```
