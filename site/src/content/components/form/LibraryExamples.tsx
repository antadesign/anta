import { Button, Form, Input } from '@antadesign/anta'
import { useForm as useTanStackForm } from '@tanstack/react-form'
import { useFormik } from 'formik'
import { useState } from 'preact/hooks'
import { Controller, useForm } from 'react-hook-form'

function Actions({ saved }: { saved: string }) {
  return <>
    <Button native type="submit" label="Save" />
    <Button native type="reset" label="Reset" />
    <output aria-live="polite">{saved && `Saved ${saved}`}</output>
  </>
}

export function HookFormExample() {
  const [saved, setSaved] = useState('')
  const { control, handleSubmit, reset } = useForm({ defaultValues: { name: '' } })

  return <Form onSubmit={handleSubmit(({ name }) => setSaved(name))}
    onReset={event => { event.preventDefault(); reset({ name: '' }); setSaved('') }}>
    <Controller name="name" control={control} render={({ field }) => (
      <Input label="Name" name={field.name} value={field.value} required
        onValueChange={field.onChange} onBlur={field.onBlur} />
    )} />
    <Actions saved={saved} />
  </Form>
}

export function FormikExample() {
  const [saved, setSaved] = useState('')
  const formik = useFormik({
    initialValues: { name: '' },
    onSubmit: ({ name }) => setSaved(name),
  })

  return <Form onSubmit={formik.handleSubmit}
    onReset={event => { event.preventDefault(); formik.resetForm(); setSaved('') }}>
    <Input label="Name" name="name" value={formik.values.name} required
      onValueChange={value => formik.setFieldValue('name', value)}
      onBlur={() => formik.setFieldTouched('name')} />
    <Actions saved={saved} />
  </Form>
}

export function TanStackExample() {
  const [saved, setSaved] = useState('')
  const form = useTanStackForm({
    defaultValues: { name: '' },
    onSubmit: ({ value }) => setSaved(value.name),
  })

  return <Form onSubmit={event => { event.preventDefault(); void form.handleSubmit() }}
    onReset={event => { event.preventDefault(); form.reset(); setSaved('') }}>
    <form.Field name="name">{field => (
      <Input label="Name" name={field.name} value={field.state.value} required
        onValueChange={field.handleChange} onBlur={field.handleBlur} />
    )}</form.Field>
    <Actions saved={saved} />
  </Form>
}
