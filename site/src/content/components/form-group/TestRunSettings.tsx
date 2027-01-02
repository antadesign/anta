import {
  Checkbox, Form, FormGroup, Input, InputDate, InputTime,
  RadioGroup, Select, Slider, Switch,
} from '@antadesign/anta'

export default function TestRunSettings() {
  return (
    <Form aria-label="Test run settings">
      <FormGroup>
        <Input label="Config image" name="image" defaultValue="examples/service:latest"
          hint="The container image used for this run." />
        <FormGroup cols="2">
          <Select label="Performance tier" name="tier" defaultValue="Standard"
            options={['Standard', 'High memory', 'High CPU']} />
          <Input label="Duration (minutes)" type="number" name="duration" defaultValue="30" min={1} />
        </FormGroup>
        <Slider label="Parallel workers" name="workers" min={1} max={16} defaultValue={4} />
        <FormGroup labelPosition="start">
          <InputDate label="Start date" name="date" hint="Leave empty to start today." />
          <InputTime label="Start time" name="time" defaultValue="09:00" />
          <Select label="Time zone" name="timeZone" defaultValue="UTC"
            options={['UTC', 'America/New_York', 'Europe/London', 'Asia/Tokyo']} />
          <RadioGroup label="Report format" name="report" defaultValue="summary"
            options={[{ value: 'summary', label: 'Summary' }, { value: 'full', label: 'Full report' }]} />
          <Checkbox label="Include diagnostic logs" name="logs" />
          <Switch label="Email the report" name="emailReport" />
        </FormGroup>
      </FormGroup>
    </Form>
  )
}
