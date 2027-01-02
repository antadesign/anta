import { useState } from 'preact/hooks'
import { Checkbox } from '@antadesign/anta'

/** A mixed parent checkbox selects or clears both children. */
export default function SelectAllDemo() {
  const [on, setOn] = useState<[boolean, boolean]>([true, false])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <Checkbox
        value={on[0] && on[1] ? true : on[0] || on[1] ? 'indeterminate' : false}
        onValueChange={next => setOn([next, next])}
      >
        Parent
      </Checkbox>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          marginInlineStart: '24px',
        }}
      >
        <Checkbox
          value={on[0]}
          onValueChange={next => setOn([next, on[1]])}
        >
          Child 1
        </Checkbox>
        <Checkbox
          value={on[1]}
          onValueChange={next => setOn([on[0], next])}
        >
          Child 2
        </Checkbox>
      </div>
    </div>
  )
}
