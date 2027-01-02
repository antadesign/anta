# Form

Form renders a native HTML form. Put Anta controls and ordinary HTML controls inside it, give the fields names, and submit with a button. Arrange the fields with your own markup and CSS.

## Submit and reset

Pass `action` and `method` to send the form to a server. The browser checks required fields before submitting. A reset button restores uncontrolled fields to their defaults.

```tsx
<Form action="/profile" method="post">
  <Input name="name" label="Name" required />
  <label>Team <input name="team" defaultValue="Design" /></label>
  <Button native type="submit" label="Save" />
  <Button native type="reset" label="Reset" />
</Form>
```

To handle the submission yourself, prevent the default action in `onSubmit` and read `new FormData(event.currentTarget)`. If two buttons perform different actions, give each a name and value and pass the native submit event’s `submitter` as the second argument to `FormData`.

## Submit from a dialog footer

Give the form an ID, then pass it to the button’s `form` attribute. The footer can sit outside the form. Use `submitShortcutFor` with the ID of a native submit button to give that same action a keyboard shortcut. The shortcut runs while focus is inside the form. Use Command+Enter or Ctrl+Enter.

```tsx
<Form id="profile" submitShortcutFor="save-profile" onSubmit={save}>
  <Input name="name" label="Name" required />
</Form>
<footer>
  <Button native id="save-profile" type="submit" form="profile" label="Save" />
</footer>
```

The shortcut activates the button, so validation, button-specific submission attributes, and the submitter match a click. A disabled button stays disabled. For a granular installation, register `@antadesign/anta/elements/a-form-shortcut` in the browser. The full bundle includes it.

## Use a form library

For a controlled [Input](./input.md), bind `value` to the library’s current string and `onValueChange` to its setter. Mark the field touched on blur. The table shows how a text Input reports edits.

| DOM event | JSX callback | When it runs |
| --- | --- | --- |
| `input` | `onInput(event)` | Each edit, including clearing the field. Read `event.currentTarget.value`. |
| `change` | `onChange(event)` | When the browser commits the edit, usually when the field loses focus. Clear also emits `change`. |
| Same `input` event | `onValueChange(value, details)` | JSX convenience callback with the edited string first, followed by the field name and validation details. A later `change` event does not repeat the callback. |
| `blur` | `onBlur(event)` | The user leaves the field. Use it to mark the field touched. |

Other controls use the same first argument for the value to store. The event underneath depends on how the control is built.

| Controls | Events and convenience callbacks |
| --- | --- |
| InputTime, Slider | `input` reports live edits. `onValueChange` receives the time string, number, or slider range. `change` reports a commit. |
| Checkbox, Switch, RadioGroup, Calendar | A cancelable `statechange` requests the next value. `onStateChange` can veto it. `onValueChange` receives the requested boolean, option, or date. `change` follows once the value has been applied. |
| InputDate, InputAutocomplete, Select, SelectFaceted | These JSX components interpret edits and choices made in their constituent controls. `onValueChange` reports the parsed date, text, or selection. |

Choose who validates each field. The examples use `required` and keep native submit validation enabled. If you use `noValidate` so the library can display its own messages, provide corresponding library rules. For controlled fields, reset the library’s values in `onReset`.

[InputDate](./input-date.md) can contain text that does not parse as a date. The field becomes invalid immediately, even while it has focus. When using `noValidate`, check `event.currentTarget.reportValidity()` before sending library-held dates if you want to reject an unreadable draft.

### React Hook Form

Use `Controller` to pass the field’s value and handlers to Input. Pass the submit callback to `handleSubmit`.

```tsx
<Controller name="name" control={control} render={({ field }) => (
  <Input name={field.name} label="Name" value={field.value} required
    onValueChange={field.onChange}
    onBlur={field.onBlur} />
)} />
```

### Formik

Pass `formik.handleSubmit` to Form. Use the field setters to update its value and touched state.

```tsx
<Input name="name" label="Name" value={formik.values.name} required
  onValueChange={value => formik.setFieldValue('name', value)}
  onBlur={() => formik.setFieldTouched('name')} />
```

### TanStack Form

Render Input inside `form.Field`. In Form’s `onSubmit`, call `event.preventDefault()` and then `form.handleSubmit()`.

```tsx
<form.Field name="name">{field => (
  <Input name={field.name} label="Name" value={field.state.value} required
    onValueChange={field.handleChange}
    onBlur={field.handleBlur} />
)}</form.Field>
```

## Component props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `submitShortcutFor?` | string | — | ID of the native submit button to activate on Ctrl+Enter or Command+Enter while focus is inside this form. Use `native` on an Anta Button. |

## Styling

Pass `className` or `style` to style the form element. For example, put space between the children of a settings form with a class on Form.

```css
.settings-form {
  display: grid;
  gap: 1rem;
}
```

## Example

```tsx
import { Button, Form, Input } from '@antadesign/anta'
import { useState } from 'preact/hooks'

function Demo() {
  const [saved, setSaved] = useState('')
  return (
    <>
      <Form id="profile" submitShortcutFor="save-profile"
        onSubmit={event => {
          event.preventDefault()
          setSaved(new FormData(event.currentTarget).get('name'))
        }}
        onReset={() => setSaved('')}
      >
        <Input label="Name" name="name" required />
      </Form>
      <Button id="save-profile" native type="submit" form="profile" label="Save" />
      <Button native type="reset" form="profile" label="Reset" />
      <output aria-live="polite">{saved && 'Saved ' + saved}</output>
    </>
  )
}
```
