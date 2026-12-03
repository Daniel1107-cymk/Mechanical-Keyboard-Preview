// The settings being edited are plain JSON (the same shape as a store's file). They are kept in the
// browser so a refresh doesn't lose work. Nothing is sent anywhere.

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
  brand: { name: 'My Keyboard Store' },
  products: [{ id: 'my-keyboard', name: 'My keyboard', layout: 'tkl' }],
})

/** Set `key` on `obj`, or remove it when the value is empty, so the file stays tidy. */
export function setOrDelete(obj: Raw, key: string, value: unknown) {
  if (value === undefined || value === '' || value === null) delete obj[key]
  else obj[key] = value
}

/** The id of a list entry that is either a built-in's id or a store-made object with an id. */
export const entryId = (entry: unknown): string => (typeof entry === 'string' ? entry : ((entry as Raw | null)?.id ?? ''))
