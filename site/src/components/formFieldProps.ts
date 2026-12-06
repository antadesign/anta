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
 * `InputAutocomplete` when a form library holds the value.
 */
export function valueProps<T>({ name, value, onChange, onBlur }: HeldField<T>) {
  return {
    name,
    value,
    // Input, InputTime, and Slider pass (event, { value }). Select, InputDate,
    // and InputAutocomplete pass the value first.
    onValueChange: (first: any, attrs?: any) => {
      const isEvent = first !== null && typeof first === 'object' && !Array.isArray(first)
      onChange(isEvent ? attrs.value : first)
    },
    onBlur,
  }
}

type AskFirst = (event: unknown, detail: { next: any }) => void
type StateProps<V> = V & { name: string; onStateChange: AskFirst; onBlur?: () => void }

/**
 * Props for `Checkbox`, `Switch`, and `RadioGroup` when a form library holds the
 * value. A controlled one asks before it changes, and the library answers by
 * storing the next state.
 */
export function stateProps(field: HeldField<boolean>): StateProps<{ checked: boolean }>
export function stateProps(field: HeldField<string>): StateProps<{ value: string }>
export function stateProps({ name, value, onChange, onBlur }: HeldField<any>): any {
  if (typeof value === 'boolean') {
    const onStateChange: AskFirst = (_event, { next }) => onChange(next === true)
    return { name, checked: value, onStateChange, onBlur }
  }
  // A RadioGroup's next state is null when no radio is selected. The library keeps its value.
  const onStateChange: AskFirst = (_event, { next }) => { if (next !== null) onChange(next) }
  return { name, value, onStateChange, onBlur }
}

/** Moves focus to the first field in the form that shows a `critical` status. */
export function focusFirstError(formId: string) {
  document.getElementById(formId)?.querySelector<HTMLElement>('[status="critical"]')?.focus()
}
