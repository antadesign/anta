export default `import { FormGroup, Input } from '@antadesign/anta'

function Demo() {
  return (
    <FormGroup cols="3">
      <Input label="First name" name="first" autoComplete="given-name" />
      <Input label="Middle name" name="middle" autoComplete="additional-name" />
      <Input label="Last name" name="last" autoComplete="family-name" />
    </FormGroup>
  )
}
`
