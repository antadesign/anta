import type { ComponentPropsWithRef } from 'react'

/** Props for a native HTML form. */
export interface FormProps extends ComponentPropsWithRef<'form'> {
  /** ID of the native submit button to activate on Ctrl+Enter or Command+Enter
   * while focus is inside this form. Use `native` on an Anta Button. */
  submitShortcutFor?: string
}

/** Groups named controls for native submission, validation, and reset. */
export const Form = ({ submitShortcutFor, ...props }: FormProps) => {
  if (!submitShortcutFor) return <form {...props} />
  return (
    <form {...props}>
      {props.children}
      <a-form-shortcut hidden for={submitShortcutFor} />
    </form>
  )
}
