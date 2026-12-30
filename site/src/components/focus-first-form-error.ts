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
