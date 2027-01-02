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

See [Form integrations](../form-integrations.md) for field callbacks and working examples with React Hook Form, Formik, and TanStack Form.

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
