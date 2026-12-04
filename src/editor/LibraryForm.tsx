import { useEffect, useState } from 'react'
import { CUSTOM_PART_IDS, CUSTOM_PART_LABELS, type CustomPartId } from '../data/partChoices'
import { KEYCAP_SETS } from '../data/keycapSets'
import { SWITCHES } from '../data/switches'
import { freshId, setOrDelete, updateReferences, type Raw } from './draft'
import { Button, ColorField, Field, ItemCard, ListField, NumberField, Section, Select, Text, TextArea } from './fields'
import { PART_STARTERS } from './partStarters'

interface Props {
  raw: Raw
  edit: (fn: (draft: Raw) => void) => void
}

const ID_PATTERN = /^[a-z0-9][a-z0-9_-]{0,31}$/i

/**
 * An id box. The change is applied when the visitor leaves the box, so keyboards that use the entry are
 * pointed at the new id once, not at every half-typed version of it.
 */
function IdField({ value, taken, onCommit }: { value: string | undefined; taken: string[]; onCommit: (id: string) => void }) {
  const [text, setText] = useState(value ?? '')
  // Follow the file when the entry changes from elsewhere (a duplicate or a removal above it).
  useEffect(() => setText(value ?? ''), [value])
  const bad = text !== '' && !ID_PATTERN.test(text)
  // Two entries with one id would merge the keyboards that use them, and renaming back couldn't split them again.
  const clash = text !== value && taken.includes(text)
  const commit = () => {
    if (!ID_PATTERN.test(text) || clash) return setText(value ?? '')
    if (text !== value) onCommit(text)
  }
  return (
    <>
      <input
        className={`w-full rounded-lg bg-white px-2.5 py-1.5 text-sm text-stone-900 ring-1 outline-none focus:ring-2 focus:ring-accent ${bad || clash ? 'ring-red-500' : 'ring-stone-900/15'}`}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
      {bad && <span className="mt-1 block text-[11px] text-red-700">Letters, numbers, - and _ only.</span>}
      {clash && <span className="mt-1 block text-[11px] text-red-700">Something else already uses this id.</span>}
    </>
  )
}

function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-3">{children}</div>
}

// ---- Switches -----------------------------------------------------------------------------------

function SwitchesSection({ raw, edit }: Props) {
  const list: Raw[] = Array.isArray(raw.library?.switches) ? raw.library.switches : []
  const take = (fn: (switches: Raw[], d: Raw) => void) =>
    edit((d) => {
      d.library ??= {}
      d.library.switches ??= []
      fn(d.library.switches, d)
      if (d.library.switches.length === 0) delete d.library.switches
      if (Object.keys(d.library).length === 0) delete d.library
    })
  const set = (i: number, key: string, value: unknown) => take((l) => setOrDelete(l[i], key, value))
  const taken = [...SWITCHES.map((s) => s.id), ...list.map((s) => s.id)]

  return (
    <Section title="Your switches" hint="Define each switch once here, then tick it on any keyboard. Visitors hear and see it like a built-in one.">
      {list.length === 0 && <p className="text-xs text-stone-500">No switches of your own yet.</p>}
      {list.map((sw, i) => (
        <ItemCard
          key={i}
          title={sw.name || sw.id || `Switch ${i + 1}`}
          subtitle={sw.type}
          actions={
            <>
              <Button
                onClick={() =>
                  take((l) => {
                    const copy = structuredClone(l[i])
                    copy.id = freshId(copy.id || 'switch', taken)
                    copy.name = `${copy.name ?? 'Switch'} (copy)`
                    l.splice(i + 1, 0, copy)
                  })
                }
              >
                Duplicate
              </Button>
              <Button
                onClick={() =>
                  take((l, d) => {
                    const [gone] = l.splice(i, 1)
                    if (gone?.id) updateReferences(d, { kind: 'switches' }, gone.id, null)
                  })
                }
              >
                Remove
              </Button>
            </>
          }
        >
          <Grid>
            <Field label="Name">
              <Text value={sw.name} onChange={(v) => set(i, 'name', v)} />
            </Field>
            <Field label="Id" hint="Used in links. Changing it updates your keyboards.">
              <IdField
                taken={taken}
                value={sw.id}
                onCommit={(id) =>
                  take((l, d) => {
                    const old = l[i].id
                    l[i].id = id
                    if (old) updateReferences(d, { kind: 'switches' }, old, id)
                  })
                }
              />
            </Field>
          </Grid>
          <Grid>
            <Field label="Type">
              <Select
                value={sw.type ?? 'linear'}
                onChange={(v) => set(i, 'type', v)}
                options={[
                  { value: 'linear', label: 'Linear (smooth)' },
                  { value: 'tactile', label: 'Tactile (bump)' },
                  { value: 'clicky', label: 'Clicky (click)' },
                ]}
              />
            </Field>
            <Field label="Made by" hint="Optional.">
              <Text value={sw.maker} onChange={(v) => set(i, 'maker', v)} />
            </Field>
          </Grid>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Stem colour">
              <ColorField value={sw.stemColor} onChange={(v) => set(i, 'stemColor', v)} label="Stem colour" />
            </Field>
            <Field label="Top housing">
              <ColorField value={sw.topHousingColor ?? '#2b2b2e'} onChange={(v) => set(i, 'topHousingColor', v)} label="Top housing colour" />
            </Field>
            <Field label="Bottom housing">
              <ColorField
                value={sw.bottomHousingColor ?? sw.topHousingColor ?? '#2b2b2e'}
                onChange={(v) => set(i, 'bottomHousingColor', v)}
                label="Bottom housing colour"
              />
            </Field>
          </div>
          <Grid>
            <Field label="Force to press (grams)" hint="At the 2 mm actuation point, 20 to 120. Default 50.">
              <NumberField value={sw.actuationForce} onChange={(v) => set(i, 'actuationForce', v)} min={20} max={120} placeholder="50" />
            </Field>
            <Field label="Force at the bottom (grams)" hint="Optional, 20 to 200. Shapes the force graph.">
              <NumberField value={sw.bottomOutForce} onChange={(v) => set(i, 'bottomOutForce', v)} min={20} max={200} />
            </Field>
          </Grid>
          <Field label="Description" hint="Shown under the switch picker.">
            <TextArea value={sw.description} onChange={(v) => set(i, 'description', v)} />
          </Field>
        </ItemCard>
      ))}
      <Button
        onClick={() =>
          take((l) =>
            l.push({ id: freshId('switch', taken), name: 'New switch', type: 'linear', stemColor: '#cc3333', actuationForce: 50 }),
          )
        }
      >
        Add a switch
      </Button>
    </Section>
  )
}

// ---- Keycap sets --------------------------------------------------------------------------------

const ROLES = [
  { key: 'alpha', label: 'Letter keys' },
  { key: 'mod', label: 'Modifier keys (Shift, Enter...)' },
  { key: 'accent', label: 'Accent keys' },
] as const

function KeycapSetsSection({ raw, edit }: Props) {
  const list: Raw[] = Array.isArray(raw.library?.keycapSets) ? raw.library.keycapSets : []
  const take = (fn: (sets: Raw[], d: Raw) => void) =>
    edit((d) => {
      d.library ??= {}
      d.library.keycapSets ??= []
      fn(d.library.keycapSets, d)
      if (d.library.keycapSets.length === 0) delete d.library.keycapSets
      if (Object.keys(d.library).length === 0) delete d.library
    })
  const setColor = (i: number, role: string, part: 'cap' | 'legend', value: string) =>
    take((l) => {
      l[i].colors ??= {}
      l[i].colors[role] ??= {}
      l[i].colors[role][part] = value
    })
  const taken = [...KEYCAP_SETS.map((s) => s.id), ...list.map((s) => s.id)]

  return (
    <Section title="Your keycap sets" hint="Colours for the letter keys, the modifier keys and the accent keys (Esc and Enter).">
      {list.length === 0 && <p className="text-xs text-stone-500">No keycap sets of your own yet.</p>}
      {list.map((set, i) => (
        <ItemCard
          key={i}
          title={set.name || set.id || `Set ${i + 1}`}
          actions={
            <>
              <Button
                onClick={() =>
                  take((l) => {
                    const copy = structuredClone(l[i])
                    copy.id = freshId(copy.id || 'caps', taken)
                    copy.name = `${copy.name ?? 'Set'} (copy)`
                    l.splice(i + 1, 0, copy)
                  })
                }
              >
                Duplicate
              </Button>
              <Button
                onClick={() =>
                  take((l, d) => {
                    const [gone] = l.splice(i, 1)
                    if (gone?.id) updateReferences(d, { kind: 'keycapSets' }, gone.id, null)
                  })
                }
              >
                Remove
              </Button>
            </>
          }
        >
          <Grid>
            <Field label="Name">
              <Text value={set.name} onChange={(v) => take((l) => setOrDelete(l[i], 'name', v))} />
            </Field>
            <Field label="Id" hint="Used in links. Changing it updates your keyboards.">
              <IdField
                taken={taken}
                value={set.id}
                onCommit={(id) =>
                  take((l, d) => {
                    const old = l[i].id
                    l[i].id = id
                    if (old) updateReferences(d, { kind: 'keycapSets' }, old, id)
                  })
                }
              />
            </Field>
          </Grid>
          {ROLES.map((role) => (
            <div key={role.key} className="grid grid-cols-[1fr_auto_auto] items-center gap-3">
              <span className="text-xs font-medium text-stone-700">{role.label}</span>
              <div className="flex items-center gap-1.5 text-[11px] text-stone-500">
                Key <ColorField value={set.colors?.[role.key]?.cap} onChange={(v) => setColor(i, role.key, 'cap', v)} label={`${role.label} key colour`} />
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-stone-500">
                Letters <ColorField value={set.colors?.[role.key]?.legend} onChange={(v) => setColor(i, role.key, 'legend', v)} label={`${role.label} letter colour`} />
              </div>
            </div>
          ))}
        </ItemCard>
      ))}
      <Button
        onClick={() =>
          take((l) =>
            l.push({
              id: freshId('caps', taken),
              name: 'New set',
              colors: {
                alpha: { cap: '#e8e4da', legend: '#2b2b2e' },
                mod: { cap: '#b9b4a8', legend: '#2b2b2e' },
                accent: { cap: '#c8553d', legend: '#ffffff' },
              },
            }),
          )
        }
      >
        Add a keycap set
      </Button>
    </Section>
  )
}

// ---- Versions of a part -------------------------------------------------------------------------

function PartChoicesSection({ raw, edit, part }: Props & { part: CustomPartId }) {
  const label = CUSTOM_PART_LABELS[part]
  const list: Raw[] = Array.isArray(raw.library?.partChoices?.[part]) ? raw.library.partChoices[part] : []
  const take = (fn: (choices: Raw[], d: Raw) => void) =>
    edit((d) => {
      d.library ??= {}
      d.library.partChoices ??= {}
      d.library.partChoices[part] ??= []
      fn(d.library.partChoices[part], d)
      if (d.library.partChoices[part].length === 0) delete d.library.partChoices[part]
      if (Object.keys(d.library.partChoices).length === 0) delete d.library.partChoices
      if (Object.keys(d.library).length === 0) delete d.library
    })
  const set = (i: number, key: string, value: unknown) => take((l) => setOrDelete(l[i], key, value))
  const taken = list.map((c) => c.id)
  const shiny = part === 'plate' || part === 'caseFinish'
  const hasColor = part !== 'caseFinish'
  const starters = PART_STARTERS[part].filter((s) => !taken.includes(s.id))

  return (
    <div className="space-y-2">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-stone-500">{label}</h3>
      {list.map((choice, i) => (
        <ItemCard
          key={i}
          title={choice.name || choice.id || `${label} ${i + 1}`}
          actions={
            <>
              <Button
                onClick={() =>
                  take((l) => {
                    const copy = structuredClone(l[i])
                    copy.id = freshId(copy.id || part.toLowerCase(), taken)
                    copy.name = `${copy.name ?? label} (copy)`
                    l.splice(i + 1, 0, copy)
                  })
                }
              >
                Duplicate
              </Button>
              <Button
                onClick={() =>
                  take((l, d) => {
                    const [gone] = l.splice(i, 1)
                    if (gone?.id) updateReferences(d, { kind: 'partChoices', part }, gone.id, null)
                  })
                }
              >
                Remove
              </Button>
            </>
          }
        >
          <Grid>
            <Field label="Name">
              <Text value={choice.name} onChange={(v) => set(i, 'name', v)} />
            </Field>
            <Field label="Id" hint="Used in links. Changing it updates your keyboards.">
              <IdField
                taken={taken}
                value={choice.id}
                onCommit={(id) =>
                  take((l, d) => {
                    const old = l[i].id
                    l[i].id = id
                    if (old) updateReferences(d, { kind: 'partChoices', part }, old, id)
                  })
                }
              />
            </Field>
          </Grid>
          <Field label="Description" hint="Shown under the picker and on this part's card.">
            <TextArea value={choice.description} onChange={(v) => set(i, 'description', v)} />
          </Field>
          <Grid>
            {hasColor && (
              <Field label="Colour in 3D">
                <ColorField value={choice.color} onChange={(v) => set(i, 'color', v)} label={`${label} colour`} />
              </Field>
            )}
            <Field label="Sound pitch" hint="0.8 to 1.2. Over 1 sounds higher, under 1 deeper.">
              <NumberField value={choice.pitch} onChange={(v) => set(i, 'pitch', v)} min={0.8} max={1.2} step={0.01} placeholder="1" />
            </Field>
          </Grid>
          {shiny && (
            <Grid>
              <Field label="Metalness" hint="0 plastic to 1 metal.">
                <NumberField value={choice.metalness} onChange={(v) => set(i, 'metalness', v)} min={0} max={1} step={0.05} />
              </Field>
              <Field label="Roughness" hint="0 glossy to 1 matte.">
                <NumberField value={choice.roughness} onChange={(v) => set(i, 'roughness', v)} min={0} max={1} step={0.05} />
              </Field>
            </Grid>
          )}
          <Field label="Materials" hint="Separate with commas. Replaces the usual list on the part card.">
            <ListField
              value={Array.isArray(choice.materials) ? choice.materials : undefined}
              onChange={(v) => set(i, 'materials', v)}
            />
          </Field>
          <Field label="Effect on sound and feel" hint="Optional. Replaces the usual text on the part card.">
            <TextArea value={choice.soundFeel} onChange={(v) => set(i, 'soundFeel', v)} />
          </Field>
        </ItemCard>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={() =>
            take((l) =>
              l.push({ id: freshId(part.toLowerCase(), taken), name: `New ${label.toLowerCase()}`, description: '', ...(hasColor ? { color: '#b9bcc2' } : {}) }),
            )
          }
        >
          Add a {label.toLowerCase()} version
        </Button>
        {starters.map((s) => (
          <Button key={s.id} onClick={() => take((l) => l.push(structuredClone(s)))}>
            Add {s.name}
          </Button>
        ))}
      </div>
    </div>
  )
}

export function LibraryForm({ raw, edit }: Props) {
  return (
    <div className="space-y-4">
      <SwitchesSection raw={raw} edit={edit} />
      <KeycapSetsSection raw={raw} edit={edit} />
      <Section
        title="Versions of a part"
        hint="Offer visitors a choice, such as a brass or an aluminium plate. Tick which keyboards offer them in each keyboard's settings. A part shows a picker once a keyboard offers two or more."
      >
        {CUSTOM_PART_IDS.map((part) => (
          <PartChoicesSection key={part} raw={raw} edit={edit} part={part} />
        ))}
      </Section>
    </div>
  )
}
