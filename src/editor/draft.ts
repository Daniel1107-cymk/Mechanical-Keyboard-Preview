// The settings being edited are plain JSON (the same shape as a showcase's settings file). They are kept in the
// browser so a refresh doesn't lose work. Nothing is sent anywhere until you publish.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Raw = Record<string, any>

const KEY = 'keyboard-preview:editor-draft'

export function loadDraft(): Raw | null {
  try {
    const text = localStorage.getItem(KEY)
    const parsed = text ? JSON.parse(text) : null
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null
  } catch {
    return null
  }
}

export function saveDraft(raw: Raw) {
  try {
    localStorage.setItem(KEY, JSON.stringify(raw))
  } catch {
    // storage full or blocked: editing still works, it just won't survive a refresh
  }
}

export function clearDraft() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // ignore
  }
}

/** A fresh file with one keyboard, ready to edit. */
export const newStore = (): Raw => ({
  version: 1,
  brand: { name: 'My keyboards' },
  products: [{ id: 'my-keyboard', name: 'My keyboard', layout: 'tkl' }],
})

/** Set `key` on `obj`, or remove it when the value is empty, so the file stays tidy. */
export function setOrDelete(obj: Raw, key: string, value: unknown) {
  if (value === undefined || value === '' || value === null) delete obj[key]
  else obj[key] = value
}

/** A new id like "switch-2" that none of `taken` uses. */
export function freshId(base: string, taken: string[]): string {
  let n = 1
  while (taken.includes(`${base}-${n}`)) n++
  return `${base}-${n}`
}

/** Which entry of a keyboard refers to a library entry: a list of ids, and the starting choice. */
export type Reference = { kind: 'switches' | 'keycapSets' } | { kind: 'partChoices'; part: string }

/**
 * After a library entry is renamed (`to` is its new id) or removed (`to` is null), update every keyboard
 * that listed it or started with it, so the file stays valid.
 */
export function updateReferences(raw: Raw, ref: Reference, from: string, to: string | null) {
  const products: Raw[] = Array.isArray(raw.products) ? raw.products : []
  for (const p of products) {
    if (!p || typeof p !== 'object') continue
    const list: unknown = ref.kind === 'partChoices' ? p.partChoices?.[ref.part] : p[ref.kind]
    if (Array.isArray(list)) {
      const next = list.flatMap((e) => (e === from ? (to === null ? [] : [to]) : [e]))
      if (ref.kind === 'partChoices') {
        if (next.length) p.partChoices[ref.part] = next
        else {
          delete p.partChoices[ref.part]
          if (Object.keys(p.partChoices).length === 0) delete p.partChoices
        }
      } else if (next.length) p[ref.kind] = next
      else delete p[ref.kind]
    }
    const d: Raw | undefined = p.defaults
    if (!d) continue
    const holder = ref.kind === 'partChoices' ? d.parts : d
    const key = ref.kind === 'partChoices' ? ref.part : ref.kind === 'switches' ? 'switch' : 'caps'
    if (holder && holder[key] === from) {
      if (to === null) delete holder[key]
      else holder[key] = to
    }
    if (ref.kind === 'partChoices' && d.parts && Object.keys(d.parts).length === 0) delete d.parts
    if (Object.keys(d).length === 0) delete p.defaults
  }
}

/** The id of a list entry that is either a built-in's id or a store-made object with an id. */
export const entryId = (entry: unknown): string => (typeof entry === 'string' ? entry : ((entry as Raw | null)?.id ?? ''))
