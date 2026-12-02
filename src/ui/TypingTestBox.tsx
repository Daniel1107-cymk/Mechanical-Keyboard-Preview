import { useRef, useState } from 'react'
import { tapForText } from '../input/keyActions'

const SENTENCES = [
  'The quick brown fox jumps over the lazy dog.',
  'Sphinx of black quartz, judge my vow.',
  'How vexingly quick daft zebras jump!',
  'Pack my box with five dozen jugs of milk.',
  'Bright vixens jump; dozy fowl quack.',
]

/** A sentence to type along with, so there's something to listen to. */
export function TypingTestBox() {
  const [index, setIndex] = useState(0)
  const [typed, setTyped] = useState('')
  const [wpm, setWpm] = useState<number | null>(null)
  const startedAt = useRef<number | null>(null)
  const sentence = SENTENCES[index]

  const onChange = (value: string) => {
    if (wpm !== null) return
    if (!startedAt.current && value) startedAt.current = performance.now()

    // Phone keyboards don't press the 3D keys themselves, so tap them based on the text change.
    if (value.length > typed.length) tapForText(value[value.length - 1])
    else if (value.length < typed.length) tapForText(null)

    setTyped(value)
    if (value === sentence && startedAt.current) {
      const minutes = (performance.now() - startedAt.current) / 60000
      setWpm(Math.round(sentence.length / 5 / minutes))
      setTimeout(() => {
        setIndex((i) => (i + 1) % SENTENCES.length)
        setTyped('')
        setWpm(null)
        startedAt.current = null
      }, 1400)
    }
  }

  return (
    <section className="w-[min(36rem,calc(100vw-2rem))] rounded-2xl bg-white/75 p-4 shadow-sm ring-1 ring-stone-900/5 backdrop-blur">
      <p className="font-mono text-[15px] leading-relaxed" aria-hidden>
        {[...sentence].map((char, i) => {
          const state = i >= typed.length ? 'todo' : typed[i] === char ? 'ok' : 'wrong'
          return (
            <span
              key={i}
              className={
                state === 'ok'
                  ? 'text-stone-900'
                  : state === 'wrong'
                    ? 'rounded-sm bg-red-200 text-red-800'
                    : i === typed.length
                      ? 'border-b-2 border-stone-800 text-stone-400'
                      : 'text-stone-400'
              }
            >
              {char}
            </span>
          )
        })}
      </p>
      <div className="mt-3 flex items-center gap-3">
        <input
          value={typed}
          onChange={(e) => onChange(e.target.value)}
          maxLength={sentence.length}
          placeholder="Type the sentence above…"
          aria-label={`Type: ${sentence}`}
          spellCheck={false}
          autoComplete="off"
          className="min-w-0 flex-1 rounded-lg bg-stone-900/5 px-3 py-2 font-mono text-sm text-stone-800 outline-none placeholder:text-stone-400 focus:ring-2 focus:ring-stone-800/20"
        />
        <span className="w-16 text-right text-sm tabular-nums text-stone-500" aria-live="polite">
          {wpm !== null ? `${wpm} wpm` : ''}
        </span>
      </div>
    </section>
  )
}
