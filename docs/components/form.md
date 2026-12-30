# Form

Use Form to align field labels and arrange controls in columns. Labels stack
above their controls when space runs out. The browser handles validation and
submission through the native `<form>`.

## Label and field

**Config image** sits beside its input when the form has enough room for both.
In a narrow form, the label moves above the input.

**Up to 500px**

**Up to 280px**

```tsx
<Form>
  <Input name="image" label="Config image" multiline rows={2} hint="An image with the orchestration and config files for your software." />
  <Input name="hours" label="Max compute hours" defaultValue="16" hint="Compute hours for the run, setup included." />
  <Checkbox name="setup" label="Setup mode" />
  <Button type="submit" priority="primary" label="Launch the setup run" />
</Form>
```

Place fields directly inside Form to align them. Input, InputTime, and
RadioGroup share a label column. Checkboxes, switches, sliders, and buttons
align with the controls. Fields inside a `<fieldset>` or `<div>` keep their
own layout.

For a group of radio buttons, give the group a label such as **Session duration**.

```tsx
<Form>
  <RadioGroup
    name="duration"
    label="Session duration"
    defaultValue="short"
    options={[
      { value: 'short', label: 'Short: 1 hour, up to 48 compute hours' },
      { value: 'medium', label: 'Medium: 3 hours, up to 144 compute hours' },
      { value: 'long', label: 'Long: 6 hours, up to 288 compute hours' },
    ]}
  />
  <Input name="description" label="Session description" multiline rows={2} hint="Helps you find this session later." />
  <Input name="email" type="email" label="Notify by email (optional)" placeholder="your.email@domain.com" />
  <Button type="submit" priority="primary" label="Start debugging session" />
</Form>
```

## Label width

Use `labelWidth` to narrow the label column for short labels such as **Key**
and **Value**. Set it to `'100%'` to stack labels at any width. Use `fieldMin`
to set the target minimum width of a control beside its label.

**72px label column**

**100% label column**

```tsx
<>
  <Form labelWidth={72}>
    <Input name="key" label="Key" defaultValue="plugin_version" />
    <Input name="value" label="Value" defaultValue="0.0.9" />
  </Form>

  <Form labelWidth="100%">
    <Input name="key" label="Key" defaultValue="plugin_version" />
    <Input name="value" label="Value" defaultValue="0.0.9" />
  </Form>
</>
```

## Columns

Set `columns={2}` to fit up to two fields per row. The form uses one column
when there’s too little room for two columns at `fieldMin` plus the gap.

**Up to 720px**

**Up to 360px**

```tsx
<Form columns={2} labelWidth="100%">
  <Input name="hours" label="Max compute hours" defaultValue="16" hint="Compute hours for the run, setup included." />
  <Input name="recipient" type="email" label="Report recipient (optional)" placeholder="your.email@domain.com" />
  <Input name="source" label="Source" defaultValue="main" />
  <Input name="description" label="Description (optional)" />
  <Button type="submit" priority="primary" label="Launch the run" />
</Form>
```

The tallest field sets the row height. If a hint wraps, the fields in the
following row stay aligned.

## Actions

To group actions on one row, place a flex Box directly inside Form and put
the submit button directly inside the Box. Form aligns the row with the
first column of controls. On long forms, use `position: sticky` to keep the
actions visible while the fields scroll.

```tsx
<div style={{ blockSize: '220px', overflow: 'auto', overscrollBehavior: 'none', paddingInlineEnd: '16px' }}>
  <Form>
    <Input name="image" label="Config image" multiline rows={2} />
    <Input name="hours" label="Max compute hours" defaultValue="16" />
    <Input name="source" label="Source" defaultValue="main" />
    <Input name="description" label="Description (optional)" multiline rows={2} />
    <Input name="recipient" type="email" label="Report recipient (optional)" />
    <Box display="flex" gap={8} className="sticky-actions">
      <Button type="submit" priority="primary" label="Launch the run" />
      <Button type="reset" label="Reset" />
    </Box>
  </Form>
</div>
```

```css
/* The class is only for the demo. The row sticks to the bottom of the nearest
   scrolling ancestor. */
.sticky-actions {
  position: sticky;
  inset-block-end: 0;
  padding-block: 12px;
  /* Opaque, so the fields scroll under the row. Match the surface behind the form. */
  background: var(--bg-1);
  border-block-start: 1px solid var(--border-4);
}
```

Scroll through the setup fields to see the actions stay at the bottom.

## Submit hotkey

To add a submit shortcut, handle `onKeyDown` on the form. When the user
presses Ctrl+Enter or
Cmd+Enter, call `click()` on the submit button.

```tsx
import { useState } from 'preact/hooks'
import { Box, Button, Form, Input, Text } from '@antadesign/anta'

export default function Demo() {
  const [saved, setSaved] = useState(0)
  const save = (event: SubmitEvent) => {
    event.preventDefault()
    setSaved(count => count + 1)
  }

  const submitOnModEnter = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey)) return
    // Skip keystrokes a control handled, key repeats, and text composition.
    if (event.defaultPrevented || event.repeat || event.isComposing || event.keyCode === 229) return
    // An open Select menu sits inside the form, and its search field is an Input.
    if ((event.target as Element).closest('a-menu')) return
    const form = event.currentTarget as HTMLFormElement
    const submit = form.querySelector<HTMLElement>('a-button[type="submit"]:not([form])')
      ?? (form.id ? document.querySelector<HTMLElement>(`a-button[type="submit"][form="${form.id}"]`) : null)
    if (!submit) return
    event.preventDefault()
    // Click it. The Button validates and submits as a pointer click does, and
    // does nothing while it is disabled or loading.
    submit.click()
  }

  return (
    <>
      <Form onKeyDown={submitOnModEnter} onSubmit={save}>
        <Input name="name" label="Name" defaultValue="ci-runner" />
        <Input name="notes" label="Notes (optional)" multiline rows={2} />
        <Box display="flex" gap={8}>
          <Button type="submit" priority="primary" label="Save" />
          <Button type="reset" label="Reset" />
        </Box>
      </Form>
      {saved > 0 && <Text>Saved {saved} {saved === 1 ? 'time' : 'times'}.</Text>}
    </>
  )
}
```

In **Notes**, press Enter to start a new line. Press Ctrl+Enter or Cmd+Enter to save.

The example skips events a focused control has handled and events from
inside a menu. Before copying the shortcut, test it from the controls in
your form. With plain Enter, a focused radio selects its option,
InputDate commits a typed date, and InputAutocomplete accepts a highlighted
suggestion.

By default, the example selects the first submit button inside the form. It
also checks for a button associated by the form’s `id` if needed. When a form
has separate **Save draft** and **Publish** actions, select the intended
button explicitly in your handler.

The shortcut can submit while a text field still has focus. Read its latest
text from `FormData` in `onSubmit`. If a form library owns the value, connect
the field’s `onValueChange` so the library receives edits while you type.

## Submit button outside the form

To submit from a Dialog footer, give the form an `id` and pass that value
to the submit button’s `form` prop. Anta’s Button looks up that ID in the
document. When the form is inside a shadow root, use a native submit button
inside the form.

```tsx
import { useState } from 'preact/hooks'
import { Button, Dialog, Form, Input, Select, Text, Title } from '@antadesign/anta'

export default function Demo() {
  const [open, setOpen] = useState(false)
  const [created, setCreated] = useState<string | null>(null)
  const createReportLink = (event: SubmitEvent) => {
    event.preventDefault()
    setCreated(String(new FormData(event.currentTarget as HTMLFormElement).get('name')))
    setOpen(false)
  }

  return (
    <>
      <Button onClick={() => setOpen(true)}>Create report link</Button>
      {created && <Text>Created {created}.</Text>}
      <Dialog
        open={open}
        onStateChange={(_e, { next }) => setOpen(next)}
        header={<Title level={4}>Create report link</Title>}
        footer={
          <>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" form="create-report-link" priority="primary">Create link</Button>
          </>
        }
      >
        <Form id="create-report-link" onSubmit={createReportLink}>
          <Input name="name" label="Name" required placeholder="Weekly status report" hint="Choose a name that helps you find the link later." />
          <Select
            name="expiration"
            label="Expiration"
            defaultValue="1y"
            options={[
              { value: '30d', label: '30 days' },
              { value: '90d', label: '90 days' },
              { value: '1y', label: '1 year' },
            ]}
          />
        </Form>
      </Dialog>
    </>
  )
}
```

Select **Create report link**, leave **Name** empty, and select **Create link**.
The browser blocks submission and keeps the dialog open. Enter a name and
submit again.

## Composed example

Group related run settings with Expander. Fields inside a section use their
own layout. Set `labelWidth="100%"` to stack labels on the fields directly
inside Form as well.

Give each field a `name` to include its value in `FormData`. The browser
omits disabled fields, unchecked checkboxes and switches, and multiple
selects with no selection. In this example, **Setup mode** disables
**Faults**, so the submitted data omits its selections.

```tsx
import { useState } from 'preact/hooks'
import { Box, Button, Checkbox, Dialog, Expander, Form, Input, InputAutocomplete, InputDate, InputTime, RadioGroup, Select, Slider, Switch, Text, Title, type SelectOption } from '@antadesign/anta'

const TIERS: SelectOption[] = [
  { value: 'standard', label: 'Standard' },
  { value: 'fast', label: 'Fast' },
]

const FAULTS: SelectOption[] = [
  { value: 'network', label: 'Network', hint: 'Slow, lossy, and partitioned links' },
  { value: 'pause', label: 'Pause', hint: 'Paused threads and containers' },
  { value: 'kill', label: 'Kill', hint: 'Stopped and restarted containers' },
  { value: 'clock', label: 'Clock', hint: 'Jumps and drift in system time' },
]

const REPORTS = [
  { value: 'full', label: 'Full report' },
  { value: 'summary', label: 'Summary' },
  { value: 'none', label: 'No report' },
]

const TEAMS = ['platform', 'storage', 'networking']

type AttributeField = 'key' | 'value'

const section = { display: 'grid', gap: '16px', paddingBlock: '8px 12px' } as const
const attributeRow = { gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr) 28px', alignItems: 'start' } as const

export default function Demo() {
  const [open, setOpen] = useState(false)
  const [launched, setLaunched] = useState<string | null>(null)
  const [attributes, setAttributes] = useState([0])
  const [attributesOpen, setAttributesOpen] = useState(true)
  const [error, setError] = useState<{ id: number; field: AttributeField } | null>(null)
  const [setup, setSetup] = useState(false)
  const [emailReport, setEmailReport] = useState(false)

  const last = attributes[attributes.length - 1]
  const editAttribute = (id: number) => {
    if (error?.id === id) setError(null)
    // Decided from the latest rows, so two edits before the next render add one row.
    setAttributes(rows => rows[rows.length - 1] === id ? [...rows, id + 1] : rows)
  }

  const launch = (event: SubmitEvent) => {
    event.preventDefault()
    const form = event.currentTarget as HTMLFormElement
    const data = new FormData(form)
    const keys = data.getAll('attribute-key').map(key => String(key).trim())
    const values = data.getAll('attribute-value').map(value => String(value).trim())
    const incomplete = keys.findIndex((key, index) => Boolean(key) !== Boolean(values[index]))
    if (incomplete !== -1) {
      const field = keys[incomplete] ? 'value' : 'key'
      setError({ id: attributes[incomplete], field })
      setAttributesOpen(true)
      const input = form.querySelectorAll<HTMLElement>(`a-input[name="attribute-${field}"]`)[incomplete]
      // Wait a frame so a section that was closed has reopened.
      requestAnimationFrame(() => input?.focus())
      return
    }
    setError(null)
    const faults = data.getAll('faults')
    const count = keys.filter(Boolean).length
    setLaunched(`Launched ${data.get('image')} for ${data.get('duration')} minutes on ${data.get('workers')} workers with ${faults.length ? faults.join(', ') : 'no'} faults and ${count} ${count === 1 ? 'attribute' : 'attributes'}. Setup mode is ${setup ? 'on' : 'off'}.`)
    setOpen(false)
  }

  return (
    <>
      <Button onClick={() => setOpen(true)}>Launch a test run</Button>
      {launched && <Text>{launched}</Text>}
      <Dialog
        open={open}
        onStateChange={(_e, { next }) => setOpen(next)}
        header={<Title level={4}>New test run</Title>}
        footer={
          <>
            <Checkbox label="Setup mode" checked={setup} onStateChange={(_e, { next }) => setSetup(next === true)} style={{ marginInlineEnd: 'auto' }} />
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" form="launch-test" priority="primary">Launch the test run</Button>
          </>
        }
      >
        <Form id="launch-test" labelWidth="100%" onSubmit={launch}>
          <Input name="image" label="Config image" required placeholder="<repository>/<image name>:<tag>" hint="An image with the orchestration and config files for your software." />
          <Select name="tier" label="Performance tier" defaultValue="fast" options={TIERS} hint="A faster tier explores more states in the same time and uses more compute." />
          <Select name="faults" label="Faults" selection="multiple" disabled={setup} defaultValue={['network', 'pause']} options={FAULTS} hint="The faults the run adds on its own. Faults your tests configure always run as well." />
          <Input name="duration" type="number" min={1} label="Duration" defaultValue="15" hint="The longest the run explores, in minutes." />
          <Slider name="workers" label="Parallel workers" min={1} max={16} defaultValue={4} />
          <RadioGroup name="report" label="Report" orientation="horizontal" defaultValue="full" options={REPORTS} />

          <Expander title="Schedule" priority="tertiary" outdent indicatorPlacement="end">
            <Box style={section}>
              <InputDate name="start-date" label="Start date" hint="Leave the date empty to start now." />
              <InputTime name="start-time" label="Start time" defaultValue="09:00" />
            </Box>
          </Expander>

          <Expander title="Advanced parameters" priority="tertiary" outdent indicatorPlacement="end">
            <Box style={section}>
              <Input name="filter" label="Filter logs matching" multiline rows={2} hint="A pattern for log lines to leave out of your software's output during the run. Matching lines are kept and can be read again when you debug a finding. Prefer a simple substring over a full regular expression." />
              <Input name="exclusions" label="Fault exclusions" hint="Containers to keep out of faults: one regular expression, matched anywhere in the container name unless anchored. Use | for several names and anchor each one, for example ^db-1$|^cache$." />
              <Input name="source" label="Source" hint="A label for this run in your findings history." />
              <Input name="description" label="Description" multiline rows={2} />
              <Checkbox name="hidden" label="Hide from findings history" />
            </Box>
          </Expander>

          <Expander title="Custom attributes" priority="tertiary" outdent indicatorPlacement="end" open={attributesOpen} onStateChange={(_, { next }) => setAttributesOpen(next)}>
            <Box style={section}>
              <InputAutocomplete name="team" label="Team" suggestions={TEAMS} hint="Choose a team from previous runs or enter a new one." />
              <Box display="grid" gap={8}>
                <Text>Each attribute needs a key and a value. Leave both empty to skip the row.</Text>
                <Box display="grid" gap={8} style={attributeRow}>
                  <Text style={{ fontWeight: 500 }}>Key</Text>
                  <Text style={{ fontWeight: 500 }}>Value</Text>
                </Box>
                {attributes.map((id, index) => (
                  <Box key={id} display="grid" gap={8} style={attributeRow}>
                    <Input name="attribute-key" aria-label={`Key ${index + 1}`} placeholder="key" status={error?.id === id && error.field === 'key' ? 'critical' : undefined} hint={error?.id === id && error.field === 'key' ? 'Key is required' : undefined} onInput={() => editAttribute(id)} />
                    <Input name="attribute-value" aria-label={`Value ${index + 1}`} placeholder="value" status={error?.id === id && error.field === 'value' ? 'critical' : undefined} hint={error?.id === id && error.field === 'value' ? 'Value is required' : undefined} onInput={() => editAttribute(id)} />
                    {id !== last && <Button icon="x" priority="tertiary" aria-label={`Remove attribute ${index + 1}`} onClick={() => setAttributes(rows => rows.filter(row => row !== id))} />}
                  </Box>
                ))}
              </Box>
            </Box>
          </Expander>

          <Expander title="Report recipients" priority="tertiary" outdent indicatorPlacement="end">
            <Box style={section}>
              <Switch name="email-report" label="Email the report" checked={emailReport} onStateChange={(_e, { next }) => setEmailReport(next)} />
              <Input name="recipient" type="email" label="Email" disabled={!emailReport} placeholder="your.email@domain.com" hint="The address the report goes to when the run finishes." />
            </Box>
          </Expander>
        </Form>
      </Dialog>
    </>
  )
}
```

Select **Launch a test run** and fill in **Config image**. Under
**Custom attributes**, enter `team` in **Key** to add another row.
Leave **Value** empty and select **Launch the test run**. The dialog stays open and shows
**Value is required**. Enter a value or clear the key, then try again with
**Setup mode** selected. The confirmation reports no faults.

## Field errors

When an application check finds an error, set `status="critical"` and pass
the message as the field’s `hint`. Input exposes that hint as its accessible
description. A critical Input also fails browser validation. Clear the error
when the field is corrected so the browser can submit it again.

```tsx
import { useState } from 'preact/hooks'
import { Box, Button, Form, Input, Text } from '@antadesign/anta'

type RowErrors = { key?: string; value?: string }

const columns = { gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr) 28px', alignItems: 'start' } as const

export default function Demo() {
  const [rows, setRows] = useState([0])
  const [errors, setErrors] = useState<Record<number, RowErrors>>({})
  const [saved, setSaved] = useState<string | null>(null)

  const last = rows[rows.length - 1]
  const edit = (id: number) => {
    // Either field can fix the pair, so an edit clears the row's errors until the next save.
    if (errors[id]) setErrors(previous => ({ ...previous, [id]: {} }))
    // Decided from the latest rows, so two edits before the next render add one row.
    setRows(previous => previous[previous.length - 1] === id ? [...previous, id + 1] : previous)
  }
  const remove = (id: number) => setRows(previous => previous.filter(row => row !== id))

  const save = (event: SubmitEvent) => {
    event.preventDefault()
    const form = event.currentTarget as HTMLFormElement
    const data = new FormData(form)
    const keys = data.getAll('key').map(String)
    const values = data.getAll('value').map(String)
    const found: Record<number, RowErrors> = {}
    let firstInvalid: { name: keyof RowErrors, index: number } | undefined
    rows.forEach((id, index) => {
      const key = keys[index].trim(), value = values[index].trim()
      if (key && !value) found[id] = { value: 'Value is required' }
      if (value && !key) found[id] = { key: 'Key is required' }
      if (found[id] && !firstInvalid) firstInvalid = { name: found[id].key ? 'key' : 'value', index }
    })
    setErrors(found)
    if (firstInvalid) {
      setSaved(null)
      form.querySelectorAll<HTMLElement>(`a-input[name="${firstInvalid.name}"]`)[firstInvalid.index].focus()
      return
    }
    const count = keys.filter(key => key.trim()).length
    setSaved(`Saved ${count} ${count === 1 ? 'attribute' : 'attributes'}.`)
  }

  return (
    <Box display="grid" gap={12} style={{ inlineSize: '520px', maxInlineSize: '100%' }}>
      <Form labelWidth="100%" onSubmit={save}>
        <Box display="grid" gap={8}>
          <Box display="grid" gap={8} style={columns}>
            <Text style={{ fontWeight: 500 }}>Key</Text>
            <Text style={{ fontWeight: 500 }}>Value</Text>
          </Box>
          {rows.map((id, index) => (
            <Box key={id} display="grid" gap={8} style={columns}>
              <Input name="key" aria-label={`Key ${index + 1}`} placeholder="key" status={errors[id]?.key ? 'critical' : undefined} hint={errors[id]?.key} onInput={() => edit(id)} />
              <Input name="value" aria-label={`Value ${index + 1}`} placeholder="value" status={errors[id]?.value ? 'critical' : undefined} hint={errors[id]?.value} onInput={() => edit(id)} />
              {id !== last && <Button icon="x" priority="tertiary" aria-label={`Remove attribute ${index + 1}`} onClick={() => remove(id)} />}
            </Box>
          ))}
        </Box>
        <Button type="submit" priority="primary" label="Save attributes" />
      </Form>
      {saved && <Text>{saved}</Text>}
    </Box>
  )
}
```

Enter `team` in **Key**, leave **Value** empty, and select **Save
attributes**. Focus moves to **Value**, which shows **Value is required**.
Enter `platform` and save again to see **Saved 1 attribute.** The form skips
rows with both fields empty.

## Field events and callbacks

Use `onValueChange` to store edits in a controlled form. Its first argument
is the next value. Where a field supplies a second argument, it carries
details such as validation or the option that changed.

```tsx
<Input name="image" value={image} onValueChange={setImage} />
<Switch name="emailReport" checked={emailReport} onValueChange={setEmailReport} />
```

| Field | Controlled prop | What `onValueChange` reports | DOM events for lower-level handling |
| --- | --- | --- | --- |
| Input, InputTime | `value` | Text or time as you edit. Committing the edit alone doesn’t report it again. | `input` while editing, `change` on commit |
| InputAutocomplete | `value` | Text as you edit or choose a suggestion | The inner Input emits `input`, and menu items emit `click`. |
| InputDate | `value` | The ISO date or date-time as typed text resolves or you pick a date, and `''` on clear. Unreadable text stays a draft and makes the field invalid. | The inner Input emits `input` and `change`. The Calendar emits `statechange` for a pick. |
| Select, SelectFaceted | `value` | The requested option, options, or filter values | Menu item activation uses `click`. The wrapper calls `onValueChange` for selection changes. |
| Slider | `value` | The requested number or range during a drag or keyboard step | `input` carries the request. `change` carries the final request, also available through `onValueCommit`. |
| Checkbox, Switch | `checked` | The requested checked state | `statechange` requests a toggle. `change` reports an applied toggle. |
| RadioGroup, Calendar | `value` | The requested option or date | `statechange` requests a selection. `change` reports an applied selection. |

Use `onInput` to receive the editing event and `onChange` to receive the
commit or applied change event. On Checkbox, Switch, RadioGroup, and
Calendar, use `onStateChange` to intercept a user request. When you call
`event.preventDefault()` there, the field skips `onValueChange`.

## Form libraries

Connect the library's setter to `onValueChange` and its blur handler to
`onBlur`. The [Form integrations](https://anta.design/form-integrations/) guide shows the
bindings for [React Hook Form](https://anta.design/form-integrations/react-hook-form/),
[Formik](https://anta.design/form-integrations/formik/), and [TanStack Form](https://anta.design/form-integrations/tanstack-form/).

## Migrate field callbacks

When migrating a form, check which component owns each `onValueChange`
or `onStateChange` handler. Include shared field wrappers and handlers that
read `event.type`.

| Existing code | Migration |
| --- | --- |
| Input, InputTime, or Slider reads `attrs.value` from `onValueChange(event, attrs)`. | Read the first argument. Pass a setter directly when it only needs the value. Input and InputTime still supply validation details as the second argument. |
| An Input or InputTime `onValueChange` handler checks for `event.type === 'change'` or does work on blur. | Put commit work in `onChange`. Use `onInput` for the actual editing event and `onValueChange` for draft values. |
| Checkbox, Switch, RadioGroup, or Calendar updates its controlled prop using `onStateChange`. | Use `onValueChange` for the requested value. Pass the result back as `checked` or `value`. Keep `onStateChange` where you veto requests or handle Calendar or RadioGroup reset and restore details. |
| Checkbox, Switch, RadioGroup, or Calendar uses `onValueChange` to observe a change already applied. | Use `onChange`. Read the applied value from the event’s current target. Read `checked` and, for Checkbox, `indeterminate` to inspect the applied checked state. |
| Select reads `attrs.value` for the option that changed. | Check `'all' in details` first. For a single option pick or toggle, use `details.option.value`. The first argument is the full selection. |
| InputDate reads `attrs.value` or saves from `onValueChange` on blur. | Read the ISO string from the first argument. The second argument still carries `name`. The callback reports recognized dates as you type. Use the form's `onSubmit` to save the value when the user submits. |

```tsx
// Before
<Input value={name} onValueChange={(_, { value }) => setName(value)} />
<Switch checked={enabled} onStateChange={(_, { next }) => setEnabled(next)} />

// After
<Input value={name} onValueChange={setName} />
<Switch checked={enabled} onValueChange={setEnabled} />
```

Checkbox and Switch still use the `value` prop for the string sent with
native form submission. Their `onValueChange` reports a boolean. Toggling an
indeterminate Checkbox requests `true`.

If you imported `CheckboxChangeAttrs`, `SwitchChangeAttrs`,
`RadioChangeAttrs`, or `CalendarChangeAttrs` for an old handler, remove that
annotation and let the callback infer its value type. Slider’s
`onValueCommit` still accepts the event and a snapshot. For Tabs and Steps,
keep their existing event-first handlers.

After migrating, submit with a text field still focused to check that you
receive the latest edit. Check that blurring the field leaves the value
callback silent and that any commit or cancellation handlers still work.
A controlled field reports the request even when its parent keeps the current
value.

## Component props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `action?` | string | — | Native `action` attribute: the URL the form submits to. |
| `autoComplete?` | 'on' \| 'off' | — | Native `autocomplete` attribute. A field can set its own. |
| `columns?` | number | 1 | Maximum number of columns. The form uses fewer when a column would be narrower than `fieldMin`. |
| `dir?` | 'ltr' \| 'rtl' \| 'auto' | — | Native `dir` attribute. The layout follows it. |
| `encType?` | string | — | Native `enctype` attribute. |
| `fieldMin?` | number \| string | 200 | Sets the target minimum width for a control beside its label and for each grid column. A single column can shrink to fit its container. Use a number for pixels or a CSS length. |
| `labelWidth?` | number \| string | 140 | Width of the label column. Use a number for pixels or a CSS length or percentage. Use `'100%'` to stack the labels of `Input`, `InputTime`, and `RadioGroup`. |
| `lang?` | string | — | Native `lang` attribute. |
| `method?` | 'get' \| 'post' \| 'dialog' | — | Native `method` attribute. |
| `name?` | string | — | Native `name` attribute. |
| `noValidate?` | boolean | — | Native `novalidate` attribute. Skips the browser's validation on submit. |
| `target?` | string | — | Native `target` attribute. |

## Native HTML

To apply the layout in HTML, add `data-anta` to a native `<form>` and import
`@antadesign/anta/elements/a-form`. The example also needs
`@antadesign/anta/elements` to register `a-input` and `a-button`. Use native
form attributes, validation, and the `submit` event as usual.

```html
<form data-anta>
  <a-input name="name"><span slot="label">Name</span></a-input>
  <a-button role="button" tabindex="0" type="submit" priority="primary">
    <a-button-label>Create link</a-button-label>
  </a-button>
</form>
```

## Styling

Set the layout variables on a common ancestor to share settings across
forms. The defaults are `140px` for `--form-label-width`, `12px` for
`--form-label-gap`, `200px` for `--form-field-min`, and `1` for
`--form-columns`. Use `row-gap` to change the space between rows. The
default column gap is `24px`.

```css
/* The class is only for the demo. Put the variables on any ancestor of the forms. */
.compact-forms { --form-label-width: 56px; --form-label-gap: 8px; }
.compact-forms form { row-gap: 8px; }
```
