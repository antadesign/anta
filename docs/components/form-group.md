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

Use `labelPosition="start"` to align the labels in one column. By default, the column fits the longest label up to `16ch`. The group moves labels on top when it has less room than the label allowance, the label-to-field gap (default `12px`), and `20ch` for the control. A `ch` is the width of the zero digit in the current font.

This example gives the labels a shared width of `12ch`, sets their gap to `8px`, and places each label above its field when the group is narrower than `34ch`. Drag the corner to see the change.

```tsx
<FormGroup className="name-settings" labelPosition="start">
  <Input label="First name" name="first" autoComplete="given-name" />
  <Input label="Middle name" name="middle" autoComplete="additional-name" />
  <Input label="Last name" name="last" autoComplete="family-name" />
</FormGroup>
```

```css
.name-settings {
  --form-group-label-width: 12ch;
  --form-group-label-gap: 8px;
  --form-group-breakpoint: 34ch;
}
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

Nest a group where the row changes. The street address fills its row. In the next group, City takes two tracks, while State and Postal code each take one. Tracks wrap at `16ch` with a 12px gap between them. With three tracks available, Postal code wraps. With two, State and Postal code share the row below City.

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

Use `wrap="never"` to keep the three fields on one row as the group narrows. Give each Input a minimum width with a class. Narrow the preview to scroll the row horizontally.

```tsx
<FormGroup cols="3" wrap="never">
  <Input className="name-field" label="First name" name="first" autoComplete="given-name" />
  <Input className="name-field" label="Middle name" name="middle" autoComplete="additional-name" />
  <Input className="name-field" label="Last name" name="last" autoComplete="family-name" />
</FormGroup>
```

```css
.name-field { min-width: 16ch; }
```

<a id="test-run-settings"></a>

## Mixing controls in one form

Nest FormGroups to put related fields on one row, give a control the full width, or line up labels beside different controls. Resize the example to see how the same form fits a narrower space.

```tsx
import {
  Checkbox, Form, FormGroup, Input, InputDate, InputTime,
  RadioGroup, Select, Slider, Switch,
} from '@antadesign/anta'

export default function TestRunSettings() {
  return (
    <Form aria-label="Test run settings">
      <FormGroup>
        <Input label="Config image" name="image" defaultValue="examples/service:latest"
          hint="The container image used for this run." />
        <FormGroup cols="2">
          <Select label="Performance tier" name="tier" defaultValue="Standard"
            options={['Standard', 'High memory', 'High CPU']} />
          <Input label="Duration (minutes)" type="number" name="duration" defaultValue="30" min={1} />
        </FormGroup>
        <Slider label="Parallel workers" name="workers" min={1} max={16} defaultValue={4} />
        <FormGroup labelPosition="start">
          <InputDate label="Start date" name="date" hint="Leave empty to start today." />
          <InputTime label="Start time" name="time" defaultValue="09:00" />
          <Select label="Time zone" name="timeZone" defaultValue="UTC"
            options={['UTC', 'America/New_York', 'Europe/London', 'Asia/Tokyo']} />
          <RadioGroup label="Report format" name="report" defaultValue="summary"
            options={[{ value: 'summary', label: 'Summary' }, { value: 'full', label: 'Full report' }]} />
          <Checkbox label="Include diagnostic logs" name="logs" />
          <Switch label="Email the report" name="emailReport" />
        </FormGroup>
      </FormGroup>
    </Form>
  )
}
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
