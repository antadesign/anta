# Form integrations

Use [Form](./components/form.md) with React Hook Form, Formik, or TanStack Form to manage field values, validation, and reset.

For a controlled [Input](./components/input.md), bind `value` to the library’s current string and `onValueChange` to its setter. Mark the field touched on blur. The table shows how a text Input reports edits.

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

[InputDate](./components/input-date.md) can contain text that does not parse as a date. The field becomes invalid immediately, even while it has focus. When using `noValidate`, check `event.currentTarget.reportValidity()` before sending library-held dates if you want to reject an unreadable draft.

## React Hook Form

Use `Controller` to pass the field’s value and handlers to Input. Pass the submit callback to `handleSubmit`.

```tsx
<Controller name="name" control={control} render={({ field }) => (
  <Input name={field.name} label="Name" value={field.value} required
    onValueChange={field.onChange}
    onBlur={field.onBlur} />
)} />
```

## Formik

Pass `formik.handleSubmit` to Form. Use the field setters to update its value and touched state.

```tsx
<Input name="name" label="Name" value={formik.values.name} required
  onValueChange={value => formik.setFieldValue('name', value)}
  onBlur={() => formik.setFieldTouched('name')} />
```

## TanStack Form

Render Input inside `form.Field`. In Form’s `onSubmit`, call `event.preventDefault()` and then `form.handleSubmit()`.

```tsx
<form.Field name="name">{field => (
  <Input name={field.name} label="Name" value={field.state.value} required
    onValueChange={field.handleChange}
    onBlur={field.handleBlur} />
)}</form.Field>
```
