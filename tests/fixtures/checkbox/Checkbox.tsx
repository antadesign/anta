import { useLayoutEffect, useState } from 'react'
import { Checkbox as AntaCheckbox, type CheckboxValue } from '@antadesign/anta'

declare global {
  interface Window {
    __antaCheckbox?: { id: string; value: CheckboxValue; changes: number; requestedDisabled: boolean }
  }
}

export type CheckboxProps = {
  id: string
  defaultValue?: CheckboxValue
  disabled?: boolean
}

export function Checkbox({ id, defaultValue = false, disabled = false }: CheckboxProps) {
  const [checked, setChecked] = useState<CheckboxValue>(defaultValue)

  useLayoutEffect(() => {
    window.__antaCheckbox = { id, value: defaultValue, changes: 0, requestedDisabled: disabled }
    return () => { delete window.__antaCheckbox }
  }, [id])

  useLayoutEffect(() => {
    window.__antaCheckbox!.requestedDisabled = disabled
  }, [id, disabled])

  return <AntaCheckbox name={id}
      id={id}
      label="Receive updates"
      value={checked}
      disabled={disabled}
      onStateChange={(_event, { next }) => {
        window.__antaCheckbox!.value = next
        window.__antaCheckbox!.changes += 1
        setChecked(next)
      }}
    />
}
