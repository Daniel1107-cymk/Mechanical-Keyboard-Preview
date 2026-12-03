import { useRef, useState } from 'react'
import { DEFAULT_SOUNDS_URL, soundFolderFor } from '../audio/soundFolder'
import { buildManifest, checkFolder } from './soundHelper'
import { Button, Field, Text } from './fields'

interface Props {
  soundPack: string | undefined
  soundUrl: string | undefined
  /** The switch's id, used as the folder name when none is given. */
  fallbackName: string | undefined
  /** The store's own sound location, if it set one. */
  baseUrl?: string
  onChange: (key: 'soundPack' | 'soundUrl', value: string) => void
}

/** Where a switch's recordings live, with a check on the folder and a maker for its manifest.json. */
export function SoundFolderHelper({ soundPack, soundUrl, fallbackName, baseUrl, onChange }: Props) {
  const [result, setResult] = useState<{ ok: boolean; notes: string[] } | null>(null)
  const [busy, setBusy] = useState(false)
  const files = useRef<HTMLInputElement>(null)

  const base = baseUrl ? (baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`) : DEFAULT_SOUNDS_URL
  const folder = soundFolderFor(base, {
    soundPack: soundPack || fallbackName || '',
    soundUrl: soundUrl || undefined,
  })

  const check = async () => {
    setBusy(true)
    setResult(await checkFolder(folder))
    setBusy(false)
  }

  const makeManifest = (names: string[]) => {
    const { manifest, notes } = buildManifest(names)
    setResult({ ok: manifest !== null, notes: manifest ? [...notes, 'Downloaded manifest.json. Put it in the sound folder with the clips.'] : notes })
    if (!manifest) return
    const blob = new Blob([JSON.stringify(manifest, null, 2) + '\n'], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'manifest.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }

  return (
    <div className="space-y-3 rounded-xl bg-stone-900/[0.03] p-3">
      <p className="text-xs font-medium text-stone-700">Typing sounds</p>
      <p className="text-[11px] text-stone-500">
        Until recordings are added, the viewer plays placeholder sounds. Recordings go in a folder with a manifest.json; see
        &quot;Adding real typing sounds&quot; in the README.
      </p>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Folder name" hint="In the viewer's sounds folder. Defaults to the id.">
          <Text value={soundPack} onChange={(v) => onChange('soundPack', v)} placeholder={fallbackName} />
        </Field>
        <Field label="Or the folder's full address" hint="Starts with https:// or /. Replaces the folder name.">
          <Text value={soundUrl} onChange={(v) => onChange('soundUrl', v)} placeholder="https://cdn.example.com/my-switch/" />
        </Field>
      </div>
      <p className="break-all font-mono text-[11px] text-stone-500">Looks in: {folder}</p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={check} disabled={busy}>
          {busy ? 'Checking…' : 'Check the sounds'}
        </Button>
        <Button onClick={() => files.current?.click()}>Make a manifest.json…</Button>
        <input
          ref={files}
          type="file"
          accept="audio/*"
          multiple
          hidden
          onChange={(e) => {
            makeManifest([...(e.target.files ?? [])].map((f) => f.name))
            e.target.value = ''
          }}
        />
      </div>
      {result && (
        <ul className={`list-disc space-y-0.5 pl-5 text-xs ${result.ok ? 'text-emerald-800' : 'text-red-800'}`} role="status">
          {result.notes.map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ul>
      )}
      <p className="text-[11px] text-stone-500">
        Name clips <code>down_1.ogg</code>, <code>up_1.ogg</code>, and for the space bar and Enter/Shift keys{' '}
        <code>space_down_1.ogg</code> and <code>stab_down_1.ogg</code>. &quot;Make a manifest&quot; lists whichever files you choose.
      </p>
    </div>
  )
}
