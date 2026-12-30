import { useEffect, useState } from 'preact/hooks'
import { FieldArray, FormikProvider, getIn, useFormik, type FormikErrors, type FormikProps } from 'formik'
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

// The browser's own rule for an email address, the one `type="email"` applies.
const isEmail = (text: string) => Object.assign(document.createElement('input'), { type: 'email', value: text }).checkValidity()

/** One function checks the whole run. Formik calls it on every change, blur, and submit. */
function validate(run: Run) {
  const errors: FormikErrors<Run> = {}
  if (!run.image) errors.image = 'Enter a config image'
  if (!(Number(run.duration) >= 1)) errors.duration = 'Enter at least 1 minute'
  if (run.emailReport && !run.recipient) errors.recipient = 'Enter an email address'
  else if (run.emailReport && !isEmail(run.recipient)) errors.recipient = 'Enter a valid email address'
  const rows = run.attributes.map(row => (row.key && !row.value ? { value: 'Value is required' } : undefined))
  if (rows.some(Boolean)) errors.attributes = rows as FormikErrors<Run>['attributes']
  return errors
}

const FORM_ID = 'launch-formik'

// With noValidate, ask the date field to report an unreadable draft.
const dateIsValid = () => document.querySelector<AInputElement>(`#${FORM_ID} [name="startDate"]`)?.reportValidity() ?? true

/** Formik handlers shared by the fields in this example. */
const handlers = (formik: FormikProps<Run>, name: string) => ({
  name,
  onValueChange: (value: unknown) => { formik.setFieldValue(name, value) },
  onBlur: () => { formik.setFieldTouched(name) },
})

/** A critical status shows Formik's message in place of the hint, once the field was visited. */
const feedback = (formik: FormikProps<Run>, name: string, hint?: string) => {
  const message = getIn(formik.touched, name) && getIn(formik.errors, name)
  return typeof message === 'string' ? { status: 'critical' as const, hint: message } : { hint }
}

/**
 * Example form with values, validation, repeated rows, and submission managed
 * by Formik.
 */
export default function FormFormikPreview() {
  useElements()
  const [launched, setLaunched] = useState<Run | null>(null)
  const [resets, setResets] = useState(0)
  const formik = useFormik<Run>({
    initialValues: DEFAULTS,
    validate,
    onSubmit: async (run, { setFieldError }) => {
      setLaunched(null)
    if (!dateIsValid()) return
      const refused = await launch(run)
      if (refused) setFieldError('image', refused)
      else setLaunched(run)
    },
    onReset: () => { setLaunched(null); setResets(count => count + 1) },
  })

  // When a submit ends with an error on the page, focus moves to the first one.
  useEffect(() => { if (!formik.isSubmitting) focusFirstError(FORM_ID) }, [formik.submitCount, formik.isSubmitting])

  const bind = (name: string) => ({
    ...handlers(formik, name),
    value: getIn(formik.values, name),
  })

  return (
    <Box display="grid" gap={16} style={{ inlineSize: 'min(100%, 560px)' }}>
      <FormikProvider value={formik}>
        <Form id={FORM_ID} noValidate labelWidth="100%" onSubmit={formik.handleSubmit} onReset={formik.handleReset}>
          <Input label="Config image" placeholder="<repository>/<image name>:<tag>" disabled={formik.isSubmitting} {...bind('image')} {...feedback(formik, 'image', 'An image with the orchestration and config files for your software.')} />
          <Select label="Performance tier" options={TIERS} {...bind('tier')} />
          <Select label="Faults" selection="multiple" options={FAULTS} {...bind('faults')} />
          <Input label="Duration" type="number" {...bind('duration')} {...feedback(formik, 'duration', 'The longest the run explores, in minutes.')} />
          <Slider label="Parallel workers" min={1} max={16} {...bind('workers')} />
          <RadioGroup label="Report" orientation="horizontal" options={REPORTS} {...bind('report')} />
          {/* A new key remounts InputDate, which drops text it could not read. */}
          <InputDate key={resets} label="Start date" hint="Leave the date empty to start now." {...bind('startDate')} />
          <InputTime label="Start time" {...bind('startTime')} />
          <InputAutocomplete label="Team" suggestions={TEAMS} {...bind('team')} />

          <FieldArray name="attributes">
            {({ push, remove }) => (
              <Box display="grid" gap={8}>
                <Text>Custom attributes. A key needs a value.</Text>
                {formik.values.attributes.map((_row, index) => (
                  <Box key={index} display="grid" gap={8} style={ROW}>
                    <Input aria-label={`Key ${index + 1}`} placeholder="key" {...bind(`attributes.${index}.key`)} />
                    <Input aria-label={`Value ${index + 1}`} placeholder="value" {...bind(`attributes.${index}.value`)} {...feedback(formik, `attributes.${index}.value`)} />
                    {formik.values.attributes.length > 1 && <Button icon="x" priority="tertiary" aria-label={`Remove attribute ${index + 1}`} onClick={() => remove(index)} />}
                  </Box>
                ))}
                <Box display="flex">
                  <Button icon="plus" onClick={() => push({ key: '', value: '' })}>Add an attribute</Button>
                </Box>
              </Box>
            )}
          </FieldArray>

          <Checkbox label="Hide from findings history" checked={formik.values.hidden} {...handlers(formik, 'hidden')} />
          <Switch label="Email the report" checked={formik.values.emailReport} {...handlers(formik, 'emailReport')} />
          <Input label="Email" type="email" disabled={!formik.values.emailReport} placeholder="your.email@domain.com" {...bind('recipient')} {...feedback(formik, 'recipient', 'The address the report goes to when the run finishes.')} />

          <Box display="flex" gap={8}>
            <Button type="submit" priority="primary" loading={formik.isSubmitting}>Launch the test run</Button>
            <Button type="reset" disabled={formik.isSubmitting}>Reset</Button>
          </Box>
        </Form>
      </FormikProvider>
      {launched && (
        <Box display="grid" gap={8}>
          <Text>Formik passed these values to the submit handler.</Text>
          <pre style={OUTPUT}>{JSON.stringify(launched, null, 2)}</pre>
        </Box>
      )}
    </Box>
  )
}
