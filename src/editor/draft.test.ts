import { describe, expect, it } from 'vitest'
import { freshId, updateReferences, type Raw } from './draft'

const store = (): Raw => ({
  version: 1,
  products: [
    {
      id: 'a',
      switches: ['silent', 'red'],
      partChoices: { plate: ['brass'] },
      defaults: { switch: 'silent', parts: { plate: 'brass' } },
    },
    { id: 'b', switches: ['red'] },
  ],
})

describe('updateReferences', () => {
  it('follows a renamed library entry in lists and defaults', () => {
    const raw = store()
    updateReferences(raw, { kind: 'switches' }, 'silent', 'quiet')
    expect(raw.products[0].switches).toEqual(['quiet', 'red'])
    expect(raw.products[0].defaults.switch).toBe('quiet')
    expect(raw.products[1].switches).toEqual(['red'])
  })

  it('drops a removed entry and tidies away what becomes empty', () => {
    const raw = store()
    updateReferences(raw, { kind: 'partChoices', part: 'plate' }, 'brass', null)
    expect(raw.products[0].partChoices).toBeUndefined()
    expect(raw.products[0].defaults).toEqual({ switch: 'silent' })

    updateReferences(raw, { kind: 'switches' }, 'silent', null)
    expect(raw.products[0].switches).toEqual(['red'])
    expect(raw.products[0].defaults).toBeUndefined()
  })

  it('leaves keyboards with odd shapes alone instead of failing', () => {
    const raw: Raw = { products: [null, 'x', { id: 'c', switches: 'red' }] }
    expect(() => updateReferences(raw, { kind: 'switches' }, 'red', 'blue')).not.toThrow()
  })
})

describe('freshId', () => {
  it('skips numbers already taken', () => {
    expect(freshId('switch', ['switch-1', 'switch-2'])).toBe('switch-3')
    expect(freshId('switch', [])).toBe('switch-1')
  })
})
