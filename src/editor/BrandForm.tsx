import { setOrDelete, type Raw } from './draft'
import { Field, Section, Text, TextArea } from './fields'

interface Props {
  raw: Raw
  edit: (fn: (draft: Raw) => void) => void
}

export function BrandForm({ raw, edit }: Props) {
  const brand: Raw = raw.brand ?? {}
  const set = (key: string, value: unknown) =>
    edit((d) => {
      d.brand ??= {}
      setOrDelete(d.brand, key, value)
    })

  return (
    <Section title="Your showcase" hint="The name and description people see in the gallery and above the keyboard.">
      <Field label="Name">
        <Text value={brand.name} onChange={(v) => set('name', v)} placeholder="My keyboard collection" />
      </Field>
      <Field label="Description" hint="Optional. Up to 500 characters.">
        <TextArea value={brand.description} onChange={(v) => set('description', v)} />
      </Field>
    </Section>
  )
}
