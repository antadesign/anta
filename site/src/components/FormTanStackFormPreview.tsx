import { useEffect, useState } from 'preact/hooks'
import { useForm, useStore, type AnyFieldApi } from '@tanstack/react-form'
import { Box, Button, Checkbox, Form, Input, InputAutocomplete, InputDate, InputTime, RadioGroup, Select, Slider, Switch, Text, type SelectOption } from '@antadesign/anta'
import type { AInputElement } from '@antadesign/anta/elements/a-input'
import { focusFirstError } from './focus-first-form-error'
import { useElements } from './useElements'

const TIERS: SelectOption[] = [
  { value: 'standard', label: 'Standard' },
  { value: 'fast', label: 'Fast' },
]

const FAULTS: SelectOption[] = [
  { value: 'network', label: 'Network' },
  { value: 'pause', label: 'Pause' },
  { value: 'kill', label: 'Kill' },
  { value: 'clock', label: 'Clock' },
]

const REPORTS = [
  { value: 'full', label: 'Full report' },
  { value: 'summary', label: 'Summary' },
  { value: 'none', label: 'No report' },
]

const TEAMS = ['platform', 'storage', 'networking']

type Run = {
  image: string
  tier: string
  faults: string[]
  duration: string
  workers: number
  report: string
  startDate: string
  startTime: string
  team: string
  hidden: boolean
  emailReport: boolean
  recipient: string
  attributes: { key: string; value: string }[]
}

const DEFAULTS: Run = {
  image: '', tier: 'fast', faults: ['network', 'pause'], duration: '15', workers: 4, report: 'full',
  startDate: '', startTime: '09:00', team: '', hidden: false, emailReport: false, recipient: '',
  attributes: [{ key: '', value: '' }],
}

const ROW = { gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr) 28px', alignItems: 'start' } as const
const OUTPUT = { margin: 0, padding: '12px', overflow: 'auto', background: 'var(--bg-2)', font: '13px/1.5 var(--monospace)' } as const

/** Stands in for the server. It refuses an image whose name contains "missing". */
const launch = (run: Run) => new Promise<string | null>(resolve => {
  setTimeout(() => resolve(run.image.includes('missing') ? 'No image with that name was found' : null), 600)
})

const FORM_ID = 'launch-tanstack-form'
// The browser's own rule for an email address, the one `type="email"` applies.
const isEmail = (text: string) => Object.assign(document.createElement('input'), { type: 'email', value: text }).checkValidity()

// With noValidate, ask the date field to report an unreadable draft.
const dateIsValid = () => document.querySelector<AInputElement>(`#${FORM_ID} [name="startDate"]`)?.reportValidity() ?? true

// A critical status shows the field's first message in place of the hint, once the field was visited.
const feedback = (field: AnyFieldApi, hint?: string) => field.state.meta.isTouched && field.state.meta.errors.length ? { status: 'critical' as const, hint: String(field.state.meta.errors[0]) } : { hint }

/**
 * Example form with values, validation, repeated rows, and submission managed
 * by TanStack Form.
 */
export default function FormTanStackFormPreview() {
  useElements()
  const [launched, setLaunched] = useState<Run | null>(null)
  const [resets, setResets] = useState(0)
  const form = useForm({
    defaultValues: DEFAULTS,
    validators: {
      // The launch runs here, because the server's answer comes back as an error on the field it refused.
      // The output is set here too, from the values this call was given. TanStack Form calls `onSubmit`
      // only if every field is still valid afterward, and a field can change while the server answers.
      onSubmitAsync: async ({ value }) => {
        if (!dateIsValid()) return 'Start date is not a date'
        const refused = await launch(value)
        if (refused) return { fields: { image: refused } }
        setLaunched(value)
        return null
      },
    },
  })
  const emailReport = useStore(form.store, state => state.values.emailReport)
  const isSubmitting = useStore(form.store, state => state.isSubmitting)
  const attempts = useStore(form.store, state => state.submissionAttempts)

  // When a submit ends with an error on the page, focus moves to the first one.
  useEffect(() => { if (!isSubmitting) focusFirstError(FORM_ID) }, [attempts, isSubmitting])

  return (
    <Box display="grid" gap={16} style={{ inlineSize: 'min(100%, 560px)' }}>
      <Form
        id={FORM_ID}
        noValidate
        labelWidth="100%"
        onSubmit={(event: Event) => {
          event.preventDefault()
          setLaunched(null)
          form.handleSubmit()
        }}
        onReset={() => { form.reset(); setLaunched(null); setResets(count => count + 1) }}
      >
        <form.Field name="image" validators={{ onChange: ({ value }) => (value ? undefined : 'Enter a config image') }}>
          {field => <Input label="Config image" placeholder="<repository>/<image name>:<tag>" disabled={isSubmitting} name={field.name} value={field.state.value} onValueChange={field.handleChange} onBlur={field.handleBlur} {...feedback(field, 'An image with the orchestration and config files for your software.')} />}
        </form.Field>
        <form.Field name="tier">
          {field => <Select label="Performance tier" options={TIERS} name={field.name} value={field.state.value} onValueChange={field.handleChange} onBlur={field.handleBlur} />}
        </form.Field>
        <form.Field name="faults">
          {field => <Select label="Faults" selection="multiple" options={FAULTS} name={field.name} value={field.state.value} onValueChange={field.handleChange} onBlur={field.handleBlur} />}
        </form.Field>
        <form.Field name="duration" validators={{ onChange: ({ value }) => (Number(value) >= 1 ? undefined : 'Enter at least 1 minute') }}>
          {field => <Input label="Duration" type="number" name={field.name} value={field.state.value} onValueChange={field.handleChange} onBlur={field.handleBlur} {...feedback(field, 'The longest the run explores, in minutes.')} />}
        </form.Field>
        <form.Field name="workers">
          {field => <Slider label="Parallel workers" min={1} max={16} name={field.name} value={field.state.value} onValueChange={field.handleChange} onBlur={field.handleBlur} />}
        </form.Field>
        <form.Field name="report">
          {field => <RadioGroup label="Report" orientation="horizontal" options={REPORTS} name={field.name} value={field.state.value} onValueChange={field.handleChange} onBlur={field.handleBlur} />}
        </form.Field>
        <form.Field name="startDate">
          {/* A new key remounts InputDate, which drops text it could not read. */}
          {field => <InputDate key={resets} label="Start date" hint="Leave the date empty to start now." name={field.name} value={field.state.value} onValueChange={field.handleChange} onBlur={field.handleBlur} />}
        </form.Field>
        <form.Field name="startTime">
          {field => <InputTime label="Start time" name={field.name} value={field.state.value} onValueChange={field.handleChange} onBlur={field.handleBlur} />}
        </form.Field>
        <form.Field name="team">
          {field => <InputAutocomplete label="Team" suggestions={TEAMS} name={field.name} value={field.state.value} onValueChange={field.handleChange} onBlur={field.handleBlur} />}
        </form.Field>

        <form.Field name="attributes" mode="array">
          {rows => (
            <Box display="grid" gap={8}>
              <Text>Custom attributes. A key needs a value.</Text>
              {rows.state.value.map((_row, index) => (
                <Box key={index} display="grid" gap={8} style={ROW}>
                  <form.Field name={`attributes[${index}].key`}>
                    {field => <Input aria-label={`Key ${index + 1}`} placeholder="key" name={field.name} value={field.state.value} onValueChange={field.handleChange} onBlur={field.handleBlur} />}
                  </form.Field>
                  <form.Field
                    name={`attributes[${index}].value`}
                    validators={{
                      onChangeListenTo: [`attributes[${index}].key`],
                      onChange: ({ value, fieldApi }) => (fieldApi.form.getFieldValue(`attributes[${index}].key`) && !value ? 'Value is required' : undefined),
                    }}
                  >
                    {field => <Input aria-label={`Value ${index + 1}`} placeholder="value" name={field.name} value={field.state.value} onValueChange={field.handleChange} onBlur={field.handleBlur} {...feedback(field)} />}
                  </form.Field>
                  {rows.state.value.length > 1 && <Button icon="x" priority="tertiary" aria-label={`Remove attribute ${index + 1}`} onClick={() => rows.removeValue(index)} />}
                </Box>
              ))}
              <Box display="flex">
                <Button icon="plus" onClick={() => rows.pushValue({ key: '', value: '' })}>Add an attribute</Button>
              </Box>
            </Box>
          )}
        </form.Field>

        <form.Field name="hidden">
          {field => <Checkbox label="Hide from findings history" name={field.name} checked={field.state.value} onValueChange={field.handleChange} onBlur={field.handleBlur} />}
        </form.Field>
        <form.Field name="emailReport">
          {field => <Switch label="Email the report" name={field.name} checked={field.state.value} onValueChange={field.handleChange} onBlur={field.handleBlur} />}
        </form.Field>
        <form.Field
          name="recipient"
          validators={{
            onChangeListenTo: ['emailReport'],
            onChange: ({ value, fieldApi }) => {
              if (!fieldApi.form.getFieldValue('emailReport')) return undefined
              if (!value) return 'Enter an email address'
              return isEmail(value) ? undefined : 'Enter a valid email address'
            },
          }}
        >
          {field => <Input label="Email" type="email" disabled={!emailReport} placeholder="your.email@domain.com" name={field.name} value={field.state.value} onValueChange={field.handleChange} onBlur={field.handleBlur} {...feedback(field, 'The address the report goes to when the run finishes.')} />}
        </form.Field>

        <Box display="flex" gap={8}>
          <Button type="submit" priority="primary" loading={isSubmitting}>Launch the test run</Button>
          <Button type="reset" disabled={isSubmitting}>Reset</Button>
        </Box>
      </Form>
      {launched && (
        <Box display="grid" gap={8}>
          <Text>TanStack Form passed these values to the submit validator.</Text>
          <pre style={OUTPUT}>{JSON.stringify(launched, null, 2)}</pre>
        </Box>
      )}
    </Box>
  )
}
