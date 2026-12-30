import { useEffect, useState } from 'preact/hooks'
import { Controller, useFieldArray, useForm, useWatch, type ControllerFieldState } from 'react-hook-form'
import { Box, Button, Checkbox, Form, Input, InputAutocomplete, InputDate, InputTime, RadioGroup, Select, Slider, Switch, Text, type SelectOption } from '@antadesign/anta'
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

const FORM_ID = 'launch-react-hook-form'
// The browser's own rule for an email address, the one `type="email"` applies.
const isEmail = (text: string) => Object.assign(document.createElement('input'), { type: 'email', value: text }).checkValidity()

// InputDate keeps text it cannot read and reports no change, so the library still holds the last date.
const dateIsUnread = () => Boolean(document.querySelector(`#${FORM_ID} [name="startDate"]:invalid`))

// A critical status shows the library's message in place of the hint.
const feedback = (state: ControllerFieldState, hint?: string) => state.error ? { status: 'critical' as const, hint: state.error.message } : { hint }

/**
 * Hydrated island for the React Hook Form integration page: a test launcher
 * whose values, validation, repeated rows, and submission belong to React Hook Form.
 */
export default function FormReactHookFormPreview() {
  useElements()
  const { control, handleSubmit, reset, setError, formState: { isSubmitting, submitCount } } = useForm<Run>({ defaultValues: DEFAULTS })
  const attributes = useFieldArray({ control, name: 'attributes' })
  const emailReport = useWatch({ control, name: 'emailReport' })
  const [launched, setLaunched] = useState<Run | null>(null)
  const [resets, setResets] = useState(0)

  // When a submit ends with an error on the page, focus moves to the first one.
  useEffect(() => { if (!isSubmitting) focusFirstError(FORM_ID) }, [submitCount, isSubmitting])

  const submit = handleSubmit(async run => {
    setLaunched(null)
    if (dateIsUnread()) return
    const refused = await launch(run)
    if (refused) setError('image', { type: 'server', message: refused })
    else setLaunched(run)
  })

  return (
    <Box display="grid" gap={16} style={{ inlineSize: 'min(100%, 560px)' }}>
      <Form
        id={FORM_ID}
        noValidate
        labelWidth="100%"
        onSubmit={submit}
        onReset={() => { reset(); setLaunched(null); setResets(count => count + 1) }}
      >
        <Controller name="image" control={control} rules={{ required: 'Enter a config image' }} render={({ field, fieldState }) => (
          <Input label="Config image" placeholder="<repository>/<image name>:<tag>" disabled={isSubmitting} name={field.name} value={field.value} onValueChange={field.onChange} onBlur={field.onBlur} {...feedback(fieldState, 'An image with the orchestration and config files for your software.')} />
        )} />
        <Controller name="tier" control={control} render={({ field }) => (
          <Select label="Performance tier" options={TIERS} name={field.name} value={field.value} onValueChange={field.onChange} onBlur={field.onBlur} />
        )} />
        <Controller name="faults" control={control} render={({ field }) => (
          <Select label="Faults" selection="multiple" options={FAULTS} name={field.name} value={field.value} onValueChange={field.onChange} onBlur={field.onBlur} />
        )} />
        <Controller name="duration" control={control} rules={{ validate: value => Number(value) >= 1 || 'Enter at least 1 minute' }} render={({ field, fieldState }) => (
          <Input label="Duration" type="number" name={field.name} value={field.value} onValueChange={field.onChange} onBlur={field.onBlur} {...feedback(fieldState, 'The longest the run explores, in minutes.')} />
        )} />
        <Controller name="workers" control={control} render={({ field }) => (
          <Slider label="Parallel workers" min={1} max={16} name={field.name} value={field.value} onValueChange={field.onChange} onBlur={field.onBlur} />
        )} />
        <Controller name="report" control={control} render={({ field }) => (
          <RadioGroup label="Report" orientation="horizontal" options={REPORTS} name={field.name} value={field.value} onValueChange={field.onChange} onBlur={field.onBlur} />
        )} />
        <Controller name="startDate" control={control} render={({ field }) => (
          // A new key remounts InputDate, which drops text it could not read.
          <InputDate key={resets} label="Start date" hint="Leave the date empty to start now." name={field.name} value={field.value} onValueChange={field.onChange} onBlur={field.onBlur} />
        )} />
        <Controller name="startTime" control={control} render={({ field }) => (
          <InputTime label="Start time" name={field.name} value={field.value} onValueChange={field.onChange} onBlur={field.onBlur} />
        )} />
        <Controller name="team" control={control} render={({ field }) => (
          <InputAutocomplete label="Team" suggestions={TEAMS} name={field.name} value={field.value} onValueChange={field.onChange} onBlur={field.onBlur} />
        )} />

        <Box display="grid" gap={8}>
          <Text>Custom attributes. A key needs a value.</Text>
          {attributes.fields.map((row, index) => (
            <Box key={row.id} display="grid" gap={8} style={ROW}>
              <Controller name={`attributes.${index}.key`} control={control} rules={{ deps: [`attributes.${index}.value`] }} render={({ field }) => (
                <Input aria-label={`Key ${index + 1}`} placeholder="key" name={field.name} value={field.value} onValueChange={field.onChange} onBlur={field.onBlur} />
              )} />
              <Controller name={`attributes.${index}.value`} control={control} rules={{ validate: (value, run) => !run.attributes[index]?.key || Boolean(value) || 'Value is required' }} render={({ field, fieldState }) => (
                <Input aria-label={`Value ${index + 1}`} placeholder="value" name={field.name} value={field.value} onValueChange={field.onChange} onBlur={field.onBlur} {...feedback(fieldState)} />
              )} />
              {attributes.fields.length > 1 && <Button icon="x" priority="tertiary" aria-label={`Remove attribute ${index + 1}`} onClick={() => attributes.remove(index)} />}
            </Box>
          ))}
          <Box display="flex">
            <Button icon="plus" onClick={() => attributes.append({ key: '', value: '' })}>Add an attribute</Button>
          </Box>
        </Box>

        <Controller name="hidden" control={control} render={({ field }) => (
          <Checkbox label="Hide from findings history" name={field.name} checked={field.value} onValueChange={field.onChange} onBlur={field.onBlur} />
        )} />
        <Controller name="emailReport" control={control} rules={{ deps: ['recipient'] }} render={({ field }) => (
          <Switch label="Email the report" name={field.name} checked={field.value} onValueChange={field.onChange} onBlur={field.onBlur} />
        )} />
        <Controller name="recipient" control={control} rules={{ validate: (value, run) => !run.emailReport || (value ? isEmail(value) || 'Enter a valid email address' : 'Enter an email address') }} render={({ field, fieldState }) => (
          <Input label="Email" type="email" disabled={!emailReport} placeholder="your.email@domain.com" name={field.name} value={field.value} onValueChange={field.onChange} onBlur={field.onBlur} {...feedback(fieldState, 'The address the report goes to when the run finishes.')} />
        )} />

        <Box display="flex" gap={8}>
          <Button type="submit" priority="primary" loading={isSubmitting}>Launch the test run</Button>
          <Button type="reset" disabled={isSubmitting}>Reset</Button>
        </Box>
      </Form>
      {launched && (
        <Box display="grid" gap={8}>
          <Text>React Hook Form passed these values to the submit handler.</Text>
          <pre style={OUTPUT}>{JSON.stringify(launched, null, 2)}</pre>
        </Box>
      )}
    </Box>
  )
}
