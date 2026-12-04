import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import demoJson from '../config/demo.json'
import { parseStore } from '../config/schema'
import { SiteNav } from '../ui/SiteNav'
import { BrandForm } from './BrandForm'
import { ProductForm } from './ProductForm'
import { loadDraft, newStore, saveDraft, type Raw } from './draft'
import { Button, inputClass } from './fields'
import { LibraryForm } from './LibraryForm'
import { PublishPanel, type Linked } from './PublishPanel'
import { Steps, neighbours, type Step } from './Steps'
import { WordingForm } from './WordingForm'

const PREVIEW_DELAY_MS = 400

const LINK_KEY = 'keyboard-preview:editor-showcase'

/** Which published showcase the draft belongs to, kept with the draft in this browser. */
function loadLink(): Linked | null {
  try {
    const v = JSON.parse(localStorage.getItem(LINK_KEY) ?? 'null')
    return v && typeof v.id === 'string' && typeof v.slug === 'string' ? { id: v.id, slug: v.slug } : null
  } catch {
    return null
  }
}

function saveLink(link: Linked | null) {
  try {
    if (link) localStorage.setItem(LINK_KEY, JSON.stringify(link))
    else localStorage.removeItem(LINK_KEY)
  } catch {
    // storage blocked: the link just won't survive a refresh
  }
}

/** A file name from the showcase's name: "Acme Keys" becomes "acme-keys.json". */
const fileNameFor = (raw: Raw) =>
  `${String(raw.brand?.name ?? 'store').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'store'}.json`

export function Editor() {
  const [raw, setRaw] = useState<Raw>(() => loadDraft() ?? newStore())
  const [step, setStep] = useState<Step>('showcase')
  const [showProblems, setShowProblems] = useState(false)
  const fileMenu = useRef<HTMLDetailsElement>(null)
  const [linked, setLinked] = useState<Linked | null>(loadLink)
  const [selected, setSelected] = useState(0)
  const [jsonText, setJsonText] = useState('')
  const [jsonError, setJsonError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [previewReady, setPreviewReady] = useState(false)
  const frame = useRef<HTMLIFrameElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const result = useMemo(() => parseStore(raw), [raw])
  const products: Raw[] = Array.isArray(raw.products) ? raw.products : []
  const index = Math.min(selected, Math.max(products.length - 1, 0))

  /** Change a copy of the settings, so React sees a new object. */
  const edit = useCallback((fn: (draft: Raw) => void) => {
    setRaw((prev) => {
      const next = structuredClone(prev)
      fn(next)
      return next
    })
  }, [])

  useEffect(() => saveLink(linked), [linked])

  // Keep a draft in the browser.
  useEffect(() => {
    const t = setTimeout(() => saveDraft(raw), 300)
    return () => clearTimeout(t)
  }, [raw])

  // The JSON view shows the settings as text; refresh it when the settings change from elsewhere (the File
  // menu, a published showcase), but not after typing in it, which would reformat the text under the cursor.
  const typedRaw = useRef<Raw | null>(null)
  useEffect(() => {
    if (step !== 'json') {
      typedRaw.current = null
      return
    }
    if (raw === typedRaw.current) return
    setJsonText(JSON.stringify(raw, null, 2))
    setJsonError(null)
  }, [step, raw])

  // The preview tells us when it is ready; then it is sent the settings, and again after every edit.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.source === frame.current?.contentWindow && e.data?.type === 'kbp:preview-ready') {
        setPreviewReady(true)
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  const selectedId = products[index]?.id
  useEffect(() => {
    if (!previewReady || !result.ok) return
    const t = setTimeout(() => {
      frame.current?.contentWindow?.postMessage(
        { source: 'keyboard-preview-editor', type: 'kbp:set-config', config: raw, productId: selectedId },
        window.location.origin,
      )
    }, PREVIEW_DELAY_MS)
    return () => clearTimeout(t)
  }, [previewReady, result.ok, raw, selectedId])

  const note = (text: string) => {
    setMessage(text)
    setTimeout(() => setMessage((m) => (m === text ? null : m)), 3500)
  }

  /** Swap what is being edited for something else, after asking: the draft is saved over a moment later. */
  const replaceAll = (next: Raw, text: string, link: Linked | null = null) => {
    if (!untouched && !window.confirm('Replace the showcase you are editing? Anything you have not published or downloaded will be lost.')) {
      return
    }
    setRaw(next)
    setLinked(link)
    setSelected(0)
    setJsonError(null)
    note(text)
  }

  const importText = (text: string, source: string) => {
    try {
      const parsed = JSON.parse(text)
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('it is not a settings file')
      replaceAll(parsed, `Loaded ${source}.`)
    } catch (err) {
      note(`Couldn't read ${source}: ${err instanceof Error ? err.message : 'not valid JSON'}.`)
    }
  }

  const download = () => {
    const blob = new Blob([JSON.stringify(raw, null, 2) + '\n'], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileNameFor(raw)
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000) // not at once: the browser may still be reading it
    note(`Downloaded ${fileNameFor(raw)}.`)
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(raw, null, 2))
      note('Copied the settings.')
    } catch {
      note("Couldn't copy. Use the advanced JSON view and copy from there.")
    }
  }

  const addProduct = () => {
    let n = products.length + 1
    while (products.some((p) => p.id === `keyboard-${n}`)) n++
    edit((d) => {
      if (!Array.isArray(d.products)) d.products = [] // the JSON view can leave something else here
      d.products.push({ id: `keyboard-${n}`, name: `Keyboard ${n}`, layout: 'tkl' })
    })
    setSelected(products.length)
  }

  const errors = result.ok ? [] : result.errors
  const untouched = JSON.stringify(raw) === JSON.stringify(newStore())
  const { prev, next } = neighbours(step)

  /** Run a file action and close the File menu. */
  const fromMenu = (fn: () => void) => () => {
    if (fileMenu.current) fileMenu.current.open = false
    fn()
  }
  const loadExample = async () => {
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}stores/example.json`)
      importText(await res.text(), 'the example')
    } catch {
      note("Couldn't load the example.")
    }
  }
  const menuItem = 'block w-full rounded-md px-3 py-1.5 text-left text-xs text-stone-800 hover:bg-stone-900/5 disabled:opacity-40'

  return (
    <div className="flex min-h-full flex-col bg-[#f4f2ee] text-stone-900 lg:h-full">
      <div className="border-b border-stone-900/10 px-4 py-2">
        <SiteNav current="editor" />
      </div>
      <header className="flex flex-wrap items-center gap-2 border-b border-stone-900/10 bg-white/70 px-4 py-2.5">
        <h1 className="text-base font-semibold">Showcase editor</h1>
        <span className="mr-auto hidden text-xs text-stone-500 sm:inline">Saved in this browser as you type</span>
        {message && <span role="status" className="text-xs text-stone-600">{message}</span>}
        <details ref={fileMenu} className="relative">
          <summary className="cursor-pointer list-none rounded-lg bg-stone-900/5 px-3 py-1.5 text-xs font-medium text-stone-800 hover:bg-stone-900/10">
            File ▾
          </summary>
          <div className="absolute right-0 z-20 mt-1 w-56 rounded-xl bg-white p-1 shadow-lg ring-1 ring-stone-900/10">
            <button type="button" className={menuItem} onClick={fromMenu(() => replaceAll(newStore(), 'a new empty showcase'))}>
              New empty showcase
            </button>
            <button type="button" className={menuItem} onClick={fromMenu(() => void loadExample())}>
              Start from the example
            </button>
            <button type="button" className={menuItem} onClick={fromMenu(() => replaceAll(structuredClone(demoJson) as Raw, 'the demo'))}>
              Start from the demo
            </button>
            <button type="button" className={menuItem} onClick={fromMenu(() => fileInput.current?.click())}>
              Open a file…
            </button>
            <hr className="my-1 border-stone-900/10" />
            <button type="button" className={menuItem} onClick={fromMenu(() => void copy())}>
              Copy the settings
            </button>
            <button
              type="button"
              className={menuItem}
              disabled={!result.ok}
              title={result.ok ? undefined : 'Fix the problems first'}
              onClick={fromMenu(download)}
            >
              Download the file
            </button>
          </div>
        </details>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={async (e) => {
            const file = e.target.files?.[0]
            if (file) importText(await file.text(), file.name)
            e.target.value = ''
          }}
        />
        <Button primary onClick={() => setStep('publish')}>
          Publish
        </Button>
      </header>

      <div className="grid flex-1 grid-cols-1 lg:min-h-0 lg:grid-cols-[minmax(0,34rem)_1fr]">
        <div className="p-4 lg:min-h-0 lg:overflow-y-auto">
          {step !== 'json' && <Steps current={step} errors={errors} onSelect={setStep} />}

          {step === 'showcase' && (
            <div className="space-y-4">
              <BrandForm raw={raw} edit={edit} />
              {untouched && (
                <div className="rounded-2xl bg-white/70 p-4 text-sm text-stone-600 ring-1 ring-stone-900/5">
                  <p className="font-medium text-stone-800">Not sure where to begin?</p>
                  <p className="mt-0.5 text-xs">Start from a finished showcase and change it.</p>
                  <div className="mt-2">
                    <Button onClick={() => void loadExample()}>Start from the example</Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 'keyboards' && (
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                {products.map((p, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSelected(i)}
                    aria-pressed={i === index}
                    className="rounded-lg bg-stone-900/5 px-3 py-1.5 text-xs font-medium text-stone-700 aria-pressed:bg-accent aria-pressed:text-accent-fg"
                  >
                    {p.name || p.id || `Keyboard ${i + 1}`}
                  </button>
                ))}
                <Button onClick={addProduct}>Add a keyboard</Button>
              </div>
              {products[index] ? (
                <ProductForm
                  key={index}
                  product={products[index]}
                  library={raw.library}
                  edit={(fn) => edit((d) => fn(d.products[index]))}
                  onDuplicate={() => {
                    edit((d) => {
                      const copy = structuredClone(d.products[index])
                      copy.id = `${copy.id ?? 'keyboard'}-copy`
                      copy.name = `${copy.name ?? 'Keyboard'} (copy)`
                      d.products.splice(index + 1, 0, copy)
                    })
                    setSelected(index + 1)
                  }}
                  onRemove={
                    products.length > 1
                      ? () => {
                          edit((d) => d.products.splice(index, 1))
                          setSelected(Math.max(0, index - 1))
                        }
                      : undefined
                  }
                />
              ) : (
                <p className="text-sm text-stone-600">No keyboards yet. Add one above.</p>
              )}
            </div>
          )}

          {step === 'parts' && (
            <div className="space-y-4">
              <p className="text-xs text-stone-600">
                Optional. Make your own switches, keycap sets and versions of a part (like a brass plate) once here. Then tick
                them on each keyboard in step 2.
              </p>
              <LibraryForm raw={raw} edit={edit} />
            </div>
          )}

          {step === 'wording' && (
            <div className="space-y-4">
              <p className="text-xs text-stone-600">Optional. Write your own text for the part info cards.</p>
              <WordingForm raw={raw} edit={edit} />
            </div>
          )}

          {step === 'publish' && (
            <PublishPanel
              raw={raw}
              result={result}
              linked={linked}
              onLink={setLinked}
              onOpen={(config, link) => replaceAll(config, 'your published showcase', link)}
            />
          )}

          {step === 'json' && (
            <div>
              <button type="button" className="mb-2 text-xs underline" onClick={() => setStep('showcase')}>
                ← Back to the steps
              </button>
              <p className="mb-2 text-xs text-stone-600">
                The whole settings file, for anything the steps don't cover. Valid changes apply as you type.
              </p>
              <textarea
                aria-label="Settings JSON"
                spellCheck={false}
                className={`${inputClass} h-[60vh] font-mono text-xs`}
                value={jsonText}
                onChange={(e) => {
                  setJsonText(e.target.value)
                  try {
                    const parsed = JSON.parse(e.target.value)
                    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('should be an object')
                    typedRaw.current = parsed
                    setRaw(parsed)
                    setJsonError(null)
                  } catch (err) {
                    setJsonError(err instanceof Error ? err.message : 'not valid JSON')
                  }
                }}
              />
              {jsonError && <p className="mt-1 text-xs text-red-700">Not valid JSON yet: {jsonError}</p>}
            </div>
          )}

          {step !== 'json' && (
            <div className="mt-6 flex items-center justify-between gap-2">
              {prev ? <Button onClick={() => setStep(prev.id)}>← {prev.label}</Button> : <span />}
              {next && (
                <Button primary onClick={() => setStep(next.id)}>
                  Next: {next.label} →
                </Button>
              )}
            </div>
          )}
          {step !== 'json' && (
            <p className="mt-4 text-center text-xs text-stone-500">
              <button type="button" className="underline" onClick={() => setStep('json')}>
                Advanced: edit the JSON
              </button>
            </p>
          )}
        </div>

        <div className="flex min-h-[28rem] flex-col border-t border-stone-900/10 lg:border-l lg:border-t-0">
          <div className="flex items-center gap-2 px-4 py-2 text-xs text-stone-600">
            <span className="font-medium text-stone-800">Live preview</span>
            {!previewReady && <span>Loading…</span>}
          </div>
          {previewReady && !result.ok && (
            <div role="alert" className="mx-4 mb-2 rounded-lg bg-amber-100 px-3 py-2 text-xs text-amber-900 ring-1 ring-amber-300">
              <strong>The preview is paused.</strong> Your latest changes aren't shown because of {errors.length} problem
              {errors.length === 1 ? '' : 's'}. First: {errors[0]}
            </div>
          )}
          <iframe
            ref={frame}
            title="Live preview"
            src={`${import.meta.env.BASE_URL}view?preview=1`}
            className="h-[40rem] w-full flex-none border-0 lg:h-auto lg:min-h-0 lg:flex-1"
          />
          <div className="border-t border-stone-900/10 bg-white/70 px-4 py-2" aria-live="polite">
            {result.ok ? (
              <p className="text-xs font-medium text-emerald-800">
                No problems. {result.store.products.length} keyboard{result.store.products.length === 1 ? '' : 's'}.
              </p>
            ) : (
              <>
                <button
                  type="button"
                  aria-expanded={showProblems}
                  onClick={() => setShowProblems((v) => !v)}
                  className="text-xs font-medium text-red-800"
                >
                  {errors.length} problem{errors.length === 1 ? '' : 's'} to fix {showProblems ? '▴' : '▾'}
                </button>
                {showProblems && (
                  <ul className="mt-1 max-h-40 list-disc space-y-0.5 overflow-y-auto pl-5 text-xs text-stone-700">
                    {errors.map((e, i) => (
                      <li key={i}>{e}</li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <footer className="border-t border-stone-900/10 bg-white/70 px-4 py-1.5 text-[11px] text-stone-500">
        Your work is saved in this browser only.{' '}
        <button
          type="button"
          className="underline"
          onClick={() => replaceAll(newStore(), 'a new empty showcase')}
        >
          Discard the saved draft
        </button>
      </footer>
    </div>
  )
}
