/**
 * What a form library holds for one field: its name, its value, a setter, and a
 * blur callback. React Hook Form's `field` already has this shape.
 */
export interface HeldField<T> {
  name: string
  value: T
  onChange: (value: T) => void
  onBlur?: () => void
}

/**
 * Props for `Input`, `InputTime`, `Slider`, `Select`, `InputDate`, and
 * `InputAutocomplete` when a form library holds the value. A cleared single
 * `Select` reports `null` and shows nothing selected for `null`. Pass `empty`
 * to store another value in its place.
 */
export function valueProps<T>({ name, value, onChange, onBlur }: HeldField<T>, empty?: T) {
  return {
    name,
    value: (empty !== undefined && value === empty ? null : value) as T,
    // Input, InputTime, and Slider pass (event, { value }). Select, InputDate,
    // and InputAutocomplete pass the value first.
    onValueChange: (first: any, attrs?: any) => {
      const isEvent = first !== null && typeof first === 'object' && !Array.isArray(first)
      const next = isEvent ? attrs.value : first
      onChange(next === null && empty !== undefined ? empty : next)
    },
    onBlur,
  }
}

type AskFirst = (event: unknown, detail: { next: any }) => void

/**
 * Props for `Checkbox` and `Switch` when a form library holds the value. A
 * controlled one asks before it changes, and the library answers by storing the
 * next state. A `Checkbox` can also hold `'indeterminate'`.
 */
export function stateProps<T extends boolean | 'indeterminate'>({ name, value, onChange, onBlur }: HeldField<T>) {
  const onStateChange: AskFirst = (_event, { next }) => onChange(next)
  return { name, checked: value, onStateChange, onBlur }
}

/** Props for `RadioGroup` when a form library holds the selected value. */
export function radioProps({ name, value, onChange, onBlur }: HeldField<string>) {
  // The next state is null when no radio is selected. The library keeps its value.
  const onStateChange: AskFirst = (_event, { next }) => { if (next !== null) onChange(next) }
  return { name, value, onStateChange, onBlur }
}

/**
 * Moves focus to the first field in the form that shows a `critical` status.
 * Takes the form or its `id`.
 */
export function focusFirstError(form: HTMLFormElement | string) {
  const root = typeof form === 'string' ? document.getElementById(form) : form
  const field = root?.querySelector<HTMLElement>('[status="critical"]')
  const find = (selector: string) => field?.querySelector<HTMLElement>(selector)
  // A RadioGroup takes focus on a radio: its Tab stop, or the first one.
  const radio = field?.localName === 'a-radio-group'
    ? find('a-radio[tabindex="0"]') ?? find('a-radio')
    : null
  ;(radio ?? field)?.focus()
}
