import { useEffect, useState, type ReactNode } from 'react'

export const inputClass =
  'w-full rounded-lg bg-white px-2.5 py-1.5 text-sm text-stone-900 ring-1 ring-stone-900/15 outline-none focus:ring-2 focus:ring-accent'

export function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl bg-white/70 p-4 ring-1 ring-stone-900/5">
      <h2 className="text-sm font-semibold text-stone-900">{title}</h2>
      {hint && <p className="mt-0.5 text-xs text-stone-500">{hint}</p>}
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  )
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-stone-700">{label}</span>
      <div className="mt-1">{children}</div>
      {hint && <span className="mt-1 block text-[11px] text-stone-500">{hint}</span>}
    </label>
  )
}

export function Text({
  value,
  onChange,
  placeholder,
}: {
  value: string | undefined
  onChange: (value: string) => void
  placeholder?: string
}) {
  return <input className={inputClass} value={value ?? ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
}

export function TextArea({
  value,
  onChange,
  placeholder,
  rows = 3,
}: {
  value: string | undefined
  onChange: (value: string) => void
  placeholder?: string
  rows?: number
}) {
  return (
    <textarea
      className={inputClass}
      rows={rows}
      value={value ?? ''}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
    />
  )
}

const splitList = (text: string) =>
  text
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

/** A comma-separated list in one box. Keeps what is typed (a trailing comma included) until the box loses focus. */
export function ListField({
  value,
  onChange,
  placeholder,
}: {
  value: string[] | undefined
  onChange: (value: string[] | undefined) => void
  placeholder?: string
}) {
  const external = (value ?? []).join(', ')
  const [text, setText] = useState(external)
  // Follow the file when it changes from elsewhere, but not while the box already means the same list.
  useEffect(() => {
    setText((current) => (splitList(current).join(', ') === external ? current : external))
  }, [external])
  return (
    <input
      className={inputClass}
      value={text}
      placeholder={placeholder}
      onChange={(e) => {
        setText(e.target.value)
        const items = splitList(e.target.value)
        onChange(items.length ? items : undefined)
      }}
      onBlur={() => setText(external)}
    />
  )
}

/** A colour picker with its six-digit value beside it. */
export function ColorField({ value, onChange, label }: { value: string | undefined; onChange: (value: string) => void; label: string }) {
  const valid = typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
  return (
    <div className="flex items-center gap-2">
      <input
        type="color"
        value={valid ? value : '#cccccc'}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 w-10 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
        aria-label={label}
      />
      <span className="font-mono text-[11px] text-stone-500">{valid ? value : value ? 'not a colour' : 'not set'}</span>
    </div>
  )
}

/** A number box. Empty means "not set" (the value is removed from the file). */
export function NumberField({
  value,
  onChange,
  min,
  max,
  step,
  placeholder,
}: {
  value: number | undefined
  onChange: (value: number | undefined) => void
  min?: number
  max?: number
  step?: number
  placeholder?: string
}) {
  return (
    <input
      type="number"
      className={inputClass}
      min={min}
      max={max}
      step={step}
      value={value ?? ''}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))}
    />
  )
}

/** One entry of a list (a switch, a keycap set, a version of a part) that opens to show its fields. */
export function ItemCard({
  title,
  subtitle,
  children,
  actions,
  defaultOpen = false,
}: {
  title: string
  subtitle?: string
  children: ReactNode
  actions?: ReactNode
  defaultOpen?: boolean
}) {
  return (
    <details open={defaultOpen} className="group rounded-xl bg-white ring-1 ring-stone-900/10">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-sm font-medium text-stone-900">
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0 transition-transform group-open:rotate-90" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
          <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="max-w-[70%] shrink-0 truncate">{title}</span>
        <span className="ml-auto min-w-0 truncate text-xs font-normal text-stone-500">{subtitle}</span>
      </summary>
      <div className="space-y-3 border-t border-stone-900/5 px-3 py-3">
        {children}
        {actions && <div className="flex flex-wrap gap-2 pt-1">{actions}</div>}
      </div>
    </details>
  )
}

export function Check({ checked, onChange, label }: { checked: boolean; onChange: (checked: boolean) => void; label: string }) {
  return (
    <label className="flex items-center gap-2 text-sm text-stone-800">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-stone-800" />
      {label}
    </label>
  )
}

export function Select({
  value,
  onChange,
  options,
}: {
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string }[]
}) {
  return (
    <select className={inputClass} value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  )
}

export function Button({
  children,
  onClick,
  primary,
  disabled,
  title,
}: {
  children: ReactNode
  onClick: () => void
  primary?: boolean
  disabled?: boolean
  title?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
        primary ? 'bg-accent text-accent-fg hover:bg-accent/85' : 'bg-stone-900/5 text-stone-800 hover:bg-stone-900/10'
      }`}
    >
      {children}
    </button>
  )
}
