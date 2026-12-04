import { useState } from 'react'
import type { Raw } from './draft'
import { Field, Section, Select } from './fields'
import { PartTextForm, tidyPartText } from './PartTextForm'

interface Props {
  raw: Raw
  edit: (fn: (draft: Raw) => void) => void
}

/** One place for the wording on the part cards: for every keyboard, or for just one (which wins). */
export function WordingForm({ raw, edit }: Props) {
  const products: Raw[] = Array.isArray(raw.products) ? raw.products : []
  const [scope, setScope] = useState('all')
  const i = scope === 'all' ? -1 : Number(scope)
  const product = products[i] as Raw | undefined
  const oneKeyboard = product !== undefined

  return (
    <Section
      title="Part descriptions"
      hint="Change what each part's info card says. Empty fields keep the usual text, shown faintly in the box."
    >
      <Field
        label="Applies to"
        hint={oneKeyboard ? 'Only this keyboard. It wins over the text you wrote for all keyboards.' : 'Every keyboard in the showcase.'}
      >
        <Select
          value={oneKeyboard ? String(i) : 'all'}
          onChange={setScope}
          options={[
            { value: 'all', label: 'All keyboards' },
            ...products.map((p, n) => ({ value: String(n), label: p.name || p.id || `Keyboard ${n + 1}` })),
          ]}
        />
      </Field>
      <PartTextForm
        key={scope}
        value={oneKeyboard ? product.partText : raw.partText}
        fallback={oneKeyboard ? raw.partText : undefined}
        edit={(fn) =>
          edit((d) => {
            const owner: Raw = oneKeyboard ? d.products[i] : d
            owner.partText ??= {}
            fn(owner.partText)
            tidyPartText(owner)
          })
        }
      />
    </Section>
  )
}
