import { Input } from '@antadesign/anta'

export default function InlineSvgDemo() {
  return (
    <Input
      label="Workspace"
      leading={
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="6" cy="6" r="5" fill="#7655d5" />
          <circle cx="10" cy="10" r="5" fill="#258b75" />
        </svg>
      }
    />
  )
}
