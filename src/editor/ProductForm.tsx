import { useMemo } from 'react'
import { buildBuyUrl } from '../embed/buy'
import { CASE_COLORS } from '../data/caseColors'
import { KEYCAP_SETS } from '../data/keycapSets'
import { LAYOUT_IDS, LAYOUT_NAMES } from '../data/layouts/presets'
import { CUSTOM_PART_IDS, CUSTOM_PART_LABELS, type CustomPartId } from '../data/partChoices'
import { SWITCHES } from '../data/switches'
import { entryId, setOrDelete, type Raw } from './draft'
import { Button, Check, Field, Section, Select, Text, inputClass } from './fields'
import { PartTextForm, tidyPartText } from './PartTextForm'

interface Props {
  product: Raw
  /** The store's shared switches, keycap sets and part versions. */
  library: Raw | undefined
  /** The store-wide part wording (a keyboard's own wording replaces it). */
  storePartText: Raw | undefined
  edit: (fn: (product: Raw) => void) => void
  onRemove?: () => void
  onDuplicate: () => void
}

/** Toggle a built-in's id in a list that may also hold store-made objects. Absent list means "all built-ins". */
function toggleBuiltIn(list: unknown, builtIns: { id: string }[], id: string): unknown[] {
  const current: unknown[] = Array.isArray(list) ? list : builtIns.map((b) => b.id)
  return current.includes(id) ? current.filter((e) => e !== id) : [...current, id]
}

function Choices({
  title,
  list,
  builtIns,
  yours = [],
  onToggle,
}: {
  title: string
  list: unknown
  builtIns: { id: string; name: string }[]
  /** The store's own entries from the Library tab. */
  yours?: { id: string; name: string }[]
  onToggle: (id: string) => void
}) {
  const current: unknown[] = Array.isArray(list) ? list : builtIns.map((b) => b.id)
  const custom = current.filter((e) => typeof e === 'object' && e !== null)
  return (
    <div>
      <span className="text-xs font-medium text-stone-700">{title}</span>
      {yours.length > 0 && (
        <>
          <p className="mt-1 text-[11px] font-medium uppercase tracking-wide text-stone-400">Yours (from the Library tab)</p>
          <div className="mt-1 grid grid-cols-2 gap-x-3 gap-y-1">
            {yours.map((b) => (
              <Check key={b.id} checked={current.includes(b.id)} onChange={() => onToggle(b.id)} label={b.name} />
            ))}
          </div>
          <p className="mt-2 text-[11px] font-medium uppercase tracking-wide text-stone-400">Built in</p>
        </>
      )}
      <div className="mt-1 grid grid-cols-2 gap-x-3 gap-y-1">
        {builtIns.map((b) => (
          <Check key={b.id} checked={current.includes(b.id)} onChange={() => onToggle(b.id)} label={b.name} />
        ))}
      </div>
      {custom.length > 0 && (
        <p className="mt-1 text-[11px] text-stone-500">
          Written into this keyboard, edit in the JSON tab: {custom.map((c) => (c as Raw).name ?? (c as Raw).id).join(', ')}
        </p>
      )}
    </div>
  )
}

/** The library's entries for a list, as {id, name} (skipping any that are half-written). */
const libraryEntries = (items: unknown): { id: string; name: string }[] =>
  (Array.isArray(items) ? items : [])
    .filter((e): e is Raw => !!e && typeof e === 'object' && typeof e.id === 'string' && e.id !== '')
    .map((e) => ({ id: e.id, name: e.name || e.id }))

export function ProductForm({ product, library, storePartText, edit, onRemove, onDuplicate }: Props) {
  const set = (key: string, value: unknown) => edit((p) => setOrDelete(p, key, value))
  const defaults: Raw = product.defaults ?? {}
  const setDefault = (key: string, value: string) =>
    edit((p) => {
      p.defaults ??= {}
      setOrDelete(p.defaults, key, value)
      if (Object.keys(p.defaults).length === 0) delete p.defaults
    })

  const yourSwitches = libraryEntries(library?.switches)
  const yourCaps = libraryEntries(library?.keycapSets)

  /** Tick or untick one version of a part on this keyboard. Unticking all removes the part's choice. */
  const togglePart = (part: CustomPartId, id: string) =>
    edit((p) => {
      p.partChoices ??= {}
      const current: unknown[] = Array.isArray(p.partChoices[part]) ? p.partChoices[part] : []
      const next = current.includes(id) ? current.filter((e) => e !== id) : [...current, id]
      if (next.length > 0) p.partChoices[part] = next
      else {
        delete p.partChoices[part]
        if (p.defaults?.parts?.[part] !== undefined) delete p.defaults.parts[part]
      }
      if (Object.keys(p.partChoices).length === 0) delete p.partChoices
      if (p.defaults?.parts && Object.keys(p.defaults.parts).length === 0) delete p.defaults.parts
      if (p.defaults && Object.keys(p.defaults).length === 0) delete p.defaults
    })
  const setPartDefault = (part: CustomPartId, id: string) =>
    edit((p) => {
      p.defaults ??= {}
      p.defaults.parts ??= {}
      setOrDelete(p.defaults.parts, part, id)
      if (Object.keys(p.defaults.parts).length === 0) delete p.defaults.parts
      if (Object.keys(p.defaults).length === 0) delete p.defaults
    })
  const libraryParts: Raw = library?.partChoices ?? {}
  const definedParts = CUSTOM_PART_IDS.filter((part) => libraryEntries(libraryParts[part]).length > 0)

  const switchIds = (Array.isArray(product.switches) ? product.switches : SWITCHES.map((s) => s.id)).map(entryId)
  const capIds = (Array.isArray(product.keycapSets) ? product.keycapSets : KEYCAP_SETS.map((s) => s.id)).map(entryId)
  const colors: { name: string; hex: string }[] = Array.isArray(product.caseColors) ? product.caseColors : []
  const usingBuiltInColors = !Array.isArray(product.caseColors)
  const caseOptions = (usingBuiltInColors ? CASE_COLORS : colors).filter((c) => c && typeof c.hex === 'string')

  const sampleBuyUrl = useMemo(() => {
    const t = product.buy?.urlTemplate
    if (typeof t !== 'string' || !t) return null
    return buildBuyUrl(
      { urlTemplate: t, openIn: 'blank' },
      String(product.id ?? 'product'),
      { switchId: switchIds[0] ?? 'brown', keycapSetId: capIds[0] ?? 'classic', caseColor: caseOptions[0]?.hex ?? '#d9d6cf', parts: {} },
    )
  }, [product.buy?.urlTemplate, product.id, switchIds, capIds, caseOptions])

  return (
    <div className="space-y-4">
      <Section title="This keyboard">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Name" hint="Shown in the picker.">
            <Text value={product.name} onChange={(v) => set('name', v)} />
          </Field>
          <Field label="Id" hint="Letters, numbers, - and _. Used in links.">
            <Text value={product.id} onChange={(v) => set('id', v)} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Layout">
            <Select
              value={product.layout ?? 'tkl'}
              onChange={(v) => set('layout', v)}
              options={LAYOUT_IDS.map((id) => ({ value: id, label: LAYOUT_NAMES[id] }))}
            />
          </Field>
          <Field label="Typing angle (degrees)" hint="0 to 15. Default 6.">
            <input
              type="number"
              min={0}
              max={15}
              className={inputClass}
              value={product.tiltDeg ?? ''}
              placeholder="6"
              onChange={(e) => set('tiltDeg', e.target.value === '' ? undefined : Number(e.target.value))}
            />
          </Field>
        </div>
        <Check checked={!!product.isoEnter} onChange={(v) => set('isoEnter', v ? true : undefined)} label="ISO layout (L-shaped Enter)" />
      </Section>

      <Section title="What shoppers can choose" hint="Tick what this keyboard offers. Unticking everything is not allowed.">
        <Choices
          title="Switches"
          list={product.switches}
          builtIns={SWITCHES}
          yours={yourSwitches}
          onToggle={(id) => set('switches', toggleBuiltIn(product.switches, SWITCHES, id))}
        />
        <Choices
          title="Keycap sets"
          list={product.keycapSets}
          builtIns={KEYCAP_SETS}
          yours={yourCaps}
          onToggle={(id) => set('keycapSets', toggleBuiltIn(product.keycapSets, KEYCAP_SETS, id))}
        />

        <div>
          <span className="text-xs font-medium text-stone-700">Case colours</span>
          {usingBuiltInColors ? (
            <p className="mt-1 text-xs text-stone-500">
              The six built-in colours.{' '}
              <button type="button" className="underline" onClick={() => set('caseColors', CASE_COLORS.map((c) => ({ ...c })))}>
                Edit the list
              </button>
            </p>
          ) : (
            <div className="mt-1 space-y-1.5">
              {colors.map((c, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    type="color"
                    value={/^#[0-9a-f]{6}$/i.test(c?.hex ?? '') ? c.hex : '#cccccc'}
                    onChange={(e) => edit((p) => (p.caseColors[i].hex = e.target.value))}
                    className="h-8 w-10 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
                    aria-label={`Colour of ${c?.name ?? 'new colour'}`}
                  />
                  <input
                    className={inputClass}
                    value={c?.name ?? ''}
                    placeholder="Colour name"
                    onChange={(e) => edit((p) => (p.caseColors[i].name = e.target.value))}
                  />
                  <Button onClick={() => edit((p) => p.caseColors.splice(i, 1))} title="Remove this colour">
                    Remove
                  </Button>
                </div>
              ))}
              <div className="flex gap-2">
                <Button onClick={() => edit((p) => p.caseColors.push({ name: 'New colour', hex: '#808080' }))}>Add a colour</Button>
                <Button onClick={() => set('caseColors', undefined)}>Use the built-in six</Button>
              </div>
            </div>
          )}
        </div>
        <Check
          checked={product.allowCustomCaseColor !== false}
          onChange={(v) => set('allowCustomCaseColor', v ? undefined : false)}
          label="Let shoppers pick any colour, not just these"
        />
      </Section>

      <Section
        title="Versions of parts"
        hint="Let shoppers choose between your versions of a part, such as a brass or an aluminium plate. A picker appears when two or more are ticked."
      >
        {definedParts.length === 0 ? (
          <p className="text-xs text-stone-500">
            You haven't added any yet. Add them in the Library tab (plate, foam, PCB or case finish), then tick them here.
          </p>
        ) : (
          definedParts.map((part) => {
            const entries = libraryEntries(libraryParts[part])
            const ticked: unknown[] = Array.isArray(product.partChoices?.[part]) ? product.partChoices[part] : []
            const tickedIds = ticked.map(entryId)
            return (
              <div key={part}>
                <span className="text-xs font-medium text-stone-700">{CUSTOM_PART_LABELS[part]}</span>
                <div className="mt-1 grid grid-cols-2 gap-x-3 gap-y-1">
                  {entries.map((c) => (
                    <Check key={c.id} checked={tickedIds.includes(c.id)} onChange={() => togglePart(part, c.id)} label={c.name} />
                  ))}
                </div>
                {tickedIds.length > 1 && (
                  <div className="mt-2 max-w-48">
                    <Field label="Starts as">
                      <Select
                        value={product.defaults?.parts?.[part] ?? ''}
                        onChange={(v) => setPartDefault(part, v)}
                        options={[
                          { value: '', label: 'First' },
                          ...tickedIds.map((id) => ({ value: id, label: entries.find((e) => e.id === id)?.name ?? id })),
                        ]}
                      />
                    </Field>
                  </div>
                )}
              </div>
            )
          })
        )}
      </Section>

      <Section title="Starting choices" hint="What a shopper sees first. Leave blank to start with the first of each.">
        <div className="grid grid-cols-3 gap-3">
          <Field label="Switch">
            <Select
              value={defaults.switch ?? ''}
              onChange={(v) => setDefault('switch', v)}
              options={[{ value: '', label: 'First' }, ...switchIds.map((id: string) => ({ value: id, label: id }))]}
            />
          </Field>
          <Field label="Keycaps">
            <Select
              value={defaults.caps ?? ''}
              onChange={(v) => setDefault('caps', v)}
              options={[{ value: '', label: 'First' }, ...capIds.map((id: string) => ({ value: id, label: id }))]}
            />
          </Field>
          <Field label="Case">
            <Select
              value={defaults.case ?? ''}
              onChange={(v) => setDefault('case', v)}
              options={[{ value: '', label: 'First' }, ...caseOptions.map((c) => ({ value: c.hex, label: c.name }))]}
            />
          </Field>
        </div>
      </Section>

      <Section
        title="Buy button"
        hint="Where the Buy button sends shoppers. Leave empty for no button. Use {product} {switch} {caps} {case} {build}, and {plate} {plateFoam} {bottomFoam} {pcb} {finish} for part versions."
      >
        <Field label="Product page address">
          <Text
            value={product.buy?.urlTemplate}
            onChange={(v) =>
              edit((p) => {
                if (v === '') delete p.buy
                else p.buy = { ...(p.buy ?? {}), urlTemplate: v }
              })
            }
            placeholder="https://shop.example.com/products/{product}?switch={switch}&caps={caps}&case={case}"
          />
        </Field>
        {product.buy && (
          <Field label="Open it">
            <Select
              value={product.buy.openIn ?? 'blank'}
              onChange={(v) => edit((p) => (p.buy.openIn = v))}
              options={[
                { value: 'blank', label: 'In a new tab' },
                { value: 'top', label: 'In the whole page (when embedded)' },
              ]}
            />
          </Field>
        )}
        {sampleBuyUrl && (
          <p className="break-all rounded-lg bg-stone-900/5 p-2 font-mono text-[11px] text-stone-600">Example: {sampleBuyUrl}</p>
        )}
      </Section>

      <Section
        title="Descriptions for this keyboard"
        hint="Change the wording on the part cards just for this keyboard. Empty fields use the store-wide wording, then the usual text."
      >
        <PartTextForm
          value={product.partText}
          fallback={storePartText}
          edit={(fn) =>
            edit((p) => {
              p.partText ??= {}
              fn(p.partText)
              tidyPartText(p)
            })
          }
        />
      </Section>

      <div className="flex gap-2">
        <Button onClick={onDuplicate}>Duplicate this keyboard</Button>
        {onRemove && <Button onClick={onRemove}>Remove this keyboard</Button>}
      </div>
    </div>
  )
}
