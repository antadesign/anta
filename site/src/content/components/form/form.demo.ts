export default `import { Button, Form, Input } from '@antadesign/anta'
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
`
