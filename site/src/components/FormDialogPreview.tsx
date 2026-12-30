import { useState } from 'preact/hooks'
import { Button, Dialog, Form, Input, Select, Text, Title } from '@antadesign/anta'
import { useElements } from './useElements'

/**
 * Hydrated island for the Form docs: a Form in a Dialog, submitted by a
 * footer Button that names the form. The footer renders outside the form, so
 * the Button's `form` prop is the only link between them.
 */
export default function FormDialogPreview() {
  useElements()
  const [open, setOpen] = useState(false)
  const [created, setCreated] = useState<string | null>(null)

  return (
    <>
      <Button onClick={() => setOpen(true)}>Create report link</Button>
      {created && <Text>Created {created}.</Text>}
      <Dialog
        open={open}
        onStateChange={(_e, { next }) => setOpen(next)}
        header={<Title level={4}>Create report link</Title>}
        footer={
          <>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" form="create-report-link" priority="primary">Create link</Button>
          </>
        }
      >
        <Form
          id="create-report-link"
          onSubmit={(event: SubmitEvent) => {
            event.preventDefault()
            setCreated(String(new FormData(event.currentTarget as HTMLFormElement).get('name')))
            setOpen(false)
          }}
        >
          <Input name="name" label="Name" required placeholder="Weekly status report" hint="Choose a name that helps you find the link later." />
          <Select
            name="expiration"
            label="Expiration"
            defaultValue="1y"
            options={[
              { value: '30d', label: '30 days' },
              { value: '90d', label: '90 days' },
              { value: '1y', label: '1 year' },
            ]}
          />
        </Form>
      </Dialog>
    </>
  )
}
