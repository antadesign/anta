import { useLayoutEffect, useState } from 'react'
import { Switch as AntaSwitch } from '@antadesign/anta'

declare global {
  interface Window {
    __antaSwitch?: { id: string; value: boolean; changes: number; requestedDisabled: boolean }
  }
}

export function Switch({ id, disabled = false, defaultValue = false }: {
  id: string; disabled?: boolean; defaultValue?: boolean
}) {
  const [checked, setChecked] = useState(defaultValue)

  useLayoutEffect(() => {
    window.__antaSwitch = { id, value: defaultValue, changes: 0, requestedDisabled: disabled }
    return () => { delete window.__antaSwitch }
  }, [id])

  useLayoutEffect(() => {
    window.__antaSwitch!.requestedDisabled = disabled
  }, [id, disabled])

  return <AntaSwitch id={id} name={id} label="Notifications" disabled={disabled} value={checked}
    onStateChange={(_event, { next }) => {
      window.__antaSwitch!.value = next
      window.__antaSwitch!.changes += 1
      setChecked(next)
    }} />
}
