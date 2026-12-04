export type Page = 'gallery' | 'view' | 'editor'

const LINKS: { page: Page; href: string; label: string }[] = [
  { page: 'gallery', href: './', label: 'Gallery' },
  { page: 'view', href: 'view', label: 'Viewer' },
  { page: 'editor', href: 'editor', label: 'Create' },
]

/** The same way around the site on every page. Relative links keep it working under a sub-folder host. */
export function SiteNav({ current }: { current: Page }) {
  return (
    <nav aria-label="Site" className="pointer-events-auto flex flex-wrap items-center gap-x-1 gap-y-1">
      <a href="./" className="mr-1 whitespace-nowrap text-sm font-semibold tracking-tight text-stone-900">
        Keyboard Showcase
      </a>
      {LINKS.map((l) => (
        <a
          key={l.page}
          href={l.href}
          aria-current={current === l.page ? 'page' : undefined}
          className={`rounded-lg px-2 py-1 text-sm ${
            l.page === 'editor' && current !== 'editor'
              ? 'bg-accent font-medium text-accent-fg'
              : 'text-stone-600 hover:bg-stone-900/5 aria-[current=page]:bg-stone-900/5 aria-[current=page]:font-medium aria-[current=page]:text-stone-900'
          }`}
        >
          {l.label}
        </a>
      ))}
    </nav>
  )
}
