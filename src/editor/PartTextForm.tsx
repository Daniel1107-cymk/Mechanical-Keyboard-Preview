import { PARTS } from '../data/parts'
import { setOrDelete, type Raw } from './draft'
import { Field, ItemCard, ListField, Text, TextArea } from './fields'

interface Props {
  /** The `partText` object being edited (store-wide or one keyboard's). */
  value: Raw | undefined
  /** Change it; the object passed to the callback is created if it didn't exist and removed again if it ends up empty. */
  edit: (fn: (partText: Raw) => void) => void
  /** Text to show as the placeholder when a field is empty (what shoppers see without this wording). */
  fallback?: Raw
}

const ORDER = ['caseTop', 'keycaps', 'switches', 'plate', 'plateFoam', 'pcb', 'bottomFoam', 'caseBottom'] as const

/** Words shoppers see on each part's card. Empty fields keep the usual wording. */
export function PartTextForm({ value, edit, fallback }: Props) {
  const text: Raw = value ?? {}
  const set = (part: string, key: string, v: unknown) =>
    edit((partText) => {
      partText[part] ??= {}
      setOrDelete(partText[part], key, v)
      if (Object.keys(partText[part]).length === 0) delete partText[part]
    })
  const shown = (part: keyof typeof PARTS, key: 'name' | 'tagline' | 'description' | 'soundFeel') =>
    (fallback?.[part]?.[key] as string | undefined) ?? PARTS[part][key]

  return (
    <div className="space-y-2">
      {ORDER.map((part) => {
        const p: Raw = text[part] ?? {}
        const edited = Object.keys(p).length > 0
        return (
          <ItemCard key={part} title={PARTS[part].name} subtitle={edited ? 'edited' : undefined}>
            <Field label="Name">
              <Text value={p.name} onChange={(v) => set(part, 'name', v)} placeholder={shown(part, 'name')} />
            </Field>
            <Field label="One-line summary">
              <Text value={p.tagline} onChange={(v) => set(part, 'tagline', v)} placeholder={shown(part, 'tagline')} />
            </Field>
            <Field label="Description">
              <TextArea value={p.description} onChange={(v) => set(part, 'description', v)} placeholder={shown(part, 'description')} rows={4} />
            </Field>
            <Field label="Materials" hint="Separate with commas.">
              <ListField
                value={Array.isArray(p.materials) ? p.materials : undefined}
                onChange={(v) => set(part, 'materials', v)}
                placeholder={(fallback?.[part]?.materials ?? PARTS[part].materials).join(', ')}
              />
            </Field>
            <Field label="Effect on sound and feel">
              <TextArea value={p.soundFeel} onChange={(v) => set(part, 'soundFeel', v)} placeholder={shown(part, 'soundFeel')} />
            </Field>
          </ItemCard>
        )
      })}
    </div>
  )
}

/** Remove the partText object from `owner` when it has no wording left. */
export function tidyPartText(owner: Raw) {
  if (owner.partText && Object.keys(owner.partText).length === 0) delete owner.partText
}
