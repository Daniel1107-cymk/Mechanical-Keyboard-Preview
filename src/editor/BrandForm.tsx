import { Check, Field, Section, Text, inputClass } from './fields'
import { setOrDelete, type Raw } from './draft'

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
  const hosts: string[] = Array.isArray(brand.allowedHosts) ? brand.allowedHosts : []

  return (
    <Section title="Your store" hint="Shown around the keyboard and used for the browser tab.">
      <Field label="Store name">
        <Text value={brand.name} onChange={(v) => set('name', v)} placeholder="Acme Keys" />
      </Field>
      <Field label="Logo address" hint="A full https:// link to an image. Optional.">
        <Text value={brand.logoUrl} onChange={(v) => set('logoUrl', v)} placeholder="https://example.com/logo.png" />
      </Field>
      <Field label="Accent colour" hint="Buttons and highlights. Leave unset for the default dark tone.">
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={brand.accent ?? '#1c1917'}
            onChange={(e) => set('accent', e.target.value)}
            className="h-8 w-12 cursor-pointer rounded border-0 bg-transparent p-0"
            aria-label="Accent colour"
          />
          <span className="text-xs text-stone-600">{brand.accent ?? 'default'}</span>
          {brand.accent && (
            <button type="button" className="text-xs text-stone-500 underline" onClick={() => set('accent', undefined)}>
              Use default
            </button>
          )}
        </div>
      </Field>
      <Field label="Browser tab title" hint="Optional. Defaults to the store name.">
        <Text value={brand.title} onChange={(v) => set('title', v)} />
      </Field>
      <Check
        checked={brand.showWelcome !== false}
        onChange={(v) => set('showWelcome', v ? undefined : false)}
        label="Show the welcome card on a shopper's first visit"
      />
      <Check
        checked={brand.poweredBy !== false}
        onChange={(v) => set('poweredBy', v ? undefined : false)}
        label={'Show "Powered by Keyboard Preview"'}
      />
      <Field
        label="Sites that may embed the viewer"
        hint="One site address per line, like https://shop.example.com (no path). Only these sites receive the viewer's messages."
      >
        <textarea
          className={`${inputClass} h-20 font-mono text-xs`}
          value={hosts.join('\n')}
          onChange={(e) =>
            set(
              'allowedHosts',
              e.target.value
                .split('\n')
                .map((h) => h.trim())
                .filter(Boolean),
            )
          }
        />
      </Field>
    </Section>
  )
}
