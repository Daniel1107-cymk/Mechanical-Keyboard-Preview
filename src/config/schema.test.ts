import { describe, expect, it } from 'vitest'
import demo from './demo.json'
import { parseStore, type ResolvedStore } from './schema'

const samples = import.meta.glob('../../public/stores/*.json', { eager: true, import: 'default' })

/** The store, or a failed test that lists every problem. */
function parsed(raw: unknown): ResolvedStore {
  const result = parseStore(raw)
  if (!result.ok) throw new Error(result.errors.join('\n'))
  return result.store
}

const errorsOf = (raw: unknown) => {
  const result = parseStore(raw)
  return result.ok ? [] : result.errors
}

const oneKeyboard = (product: Record<string, unknown>, rest: Record<string, unknown> = {}) => ({
  version: 1,
  products: [{ id: 'kb', name: 'Keyboard', layout: 'tkl', ...product }],
  ...rest,
})

describe('parseStore', () => {
  it('accepts the built-in demo', () => {
    const store = parsed(demo)
    expect(store.products[0].defaults.switchId).toBe('brown')
  })

  it.each(Object.entries(samples))('accepts the bundled sample %s', (_, raw) => {
    expect(parsed(raw).products.length).toBeGreaterThan(0)
  })

  it('reports every problem at once, each with the path of the bad field', () => {
    const errors = errorsOf({ version: 2, products: [{ id: 'kb', name: 'Keyboard', layout: 'huge', switches: ['nope'] }] })
    expect(errors.some((e) => e.startsWith('version '))).toBe(true)
    expect(errors.some((e) => e.startsWith('products[0].layout '))).toBe(true)
    expect(errors.some((e) => e.startsWith('products[0].switches[0] '))).toBe(true)
  })

  it('rejects things that are not a settings file', () => {
    expect(errorsOf(null)).not.toEqual([])
    expect(errorsOf([])).not.toEqual([])
    expect(errorsOf({ version: 1 })).toContainEqual(expect.stringMatching(/^products /))
  })

  it('resolves library switches by id and checks the default against the list', () => {
    const library = { switches: [{ id: 'silent', name: 'Silent', type: 'linear', stemColor: '#112233' }] }
    const store = parsed(oneKeyboard({ switches: ['silent', 'red'], defaults: { switch: 'silent' } }, { library }))
    expect(store.products[0].switches.map((s) => s.id)).toEqual(['silent', 'red'])
    expect(store.products[0].defaults.switchId).toBe('silent')

    expect(errorsOf(oneKeyboard({ switches: ['red'], defaults: { switch: 'blue' } }))).toContainEqual(
      expect.stringMatching(/^products\[0\]\.defaults\.switch /),
    )
  })

  it('refuses a library entry that reuses a built-in id', () => {
    const library = { switches: [{ id: 'red', name: 'Mine', type: 'linear', stemColor: '#112233' }] }
    expect(errorsOf(oneKeyboard({}, { library }))).toContainEqual(expect.stringMatching(/^library\.switches\[0\]\.id /))
  })

  it('refuses two keyboards with one id and an entry listed twice', () => {
    const twice = { version: 1, products: [oneKeyboard({}).products[0], oneKeyboard({}).products[0]] }
    expect(errorsOf(twice)).toContainEqual(expect.stringContaining('used by more than one keyboard'))
    expect(errorsOf(oneKeyboard({ switches: ['red', 'red'] }))).toContainEqual(expect.stringContaining('listed twice'))
  })

  it('refuses a default case colour outside the list when custom colours are off', () => {
    const product = { caseColors: [{ name: 'Grey', hex: '#d9d6cf' }], allowCustomCaseColor: false, defaults: { case: '#000000' } }
    expect(errorsOf(oneKeyboard(product))).toContainEqual(expect.stringMatching(/^products\[0\]\.defaults\.case /))
  })
})
