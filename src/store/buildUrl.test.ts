import { describe, expect, it } from 'vitest'
import { parseStore, type ResolvedProduct } from '../config/schema'
import { buildToUrlParams, readSelectionFromUrl, reconcileBuild } from './buildUrl'

function product(extra: Record<string, unknown> = {}): ResolvedProduct {
  const result = parseStore({
    version: 1,
    products: [
      {
        id: 'kb',
        name: 'Keyboard',
        layout: '65',
        switches: ['red', 'brown'],
        keycapSets: ['classic', 'olive'],
        caseColors: [{ name: 'Grey', hex: '#d9d6cf' }, { name: 'Navy', hex: '#27324a' }],
        partChoices: { plate: [{ id: 'alu', name: 'Aluminium' }, { id: 'brass', name: 'Brass' }] },
        ...extra,
      },
    ],
  })
  if (!result.ok) throw new Error(result.errors.join('\n'))
  return result.store.products[0]
}

describe('reconcileBuild', () => {
  it('keeps every choice the keyboard offers', () => {
    const wanted = { switchId: 'brown', keycapSetId: 'olive', caseColor: '#27324a', parts: { plate: 'brass' } }
    expect(reconcileBuild(product(), wanted)).toEqual(wanted)
  })

  it('falls back to the defaults for anything it does not offer', () => {
    const build = reconcileBuild(product(), { switchId: 'blue', keycapSetId: 'sakura', parts: { plate: 'gold', pcb: 'black' } })
    expect(build).toEqual({ switchId: 'red', keycapSetId: 'classic', caseColor: '#d9d6cf', parts: { plate: 'alu' } })
  })

  it('allows any case colour only when the keyboard does', () => {
    expect(reconcileBuild(product(), { caseColor: '#123456' }).caseColor).toBe('#123456')
    expect(reconcileBuild(product({ allowCustomCaseColor: false }), { caseColor: '#123456' }).caseColor).toBe('#d9d6cf')
  })
})

describe('build links', () => {
  it('read back the build they were made from', () => {
    const kb = product()
    const build = { switchId: 'brown', keycapSetId: 'olive', caseColor: '#27324a', parts: { plate: 'brass' } }
    const read = readSelectionFromUrl([kb], `?${buildToUrlParams(kb.id, build)}`)
    expect(read.product).toBe(kb)
    expect(read.build).toEqual(build)
  })

  it('ignore a malformed colour', () => {
    expect(readSelectionFromUrl([product()], '?case=red').build.caseColor).toBe('#d9d6cf')
  })
})
