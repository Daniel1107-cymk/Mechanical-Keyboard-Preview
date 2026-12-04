import { signIn, signOut, useSession } from '../lib/auth'
import { supabase } from '../lib/supabase'

export type Page = 'gallery' | 'view' | 'editor'

const LINKS: { page: Page; href: string; label: string }[] = [
  { page: 'gallery', href: './', label: 'Gallery' },
  { page: 'view', href: 'view', label: 'Viewer' },
  { page: 'editor', href: 'editor', label: 'Create' },
]

const item = 'block w-full whitespace-nowrap rounded-md px-3 py-1.5 text-left text-sm text-stone-800 hover:bg-stone-900/5'

/** Sign in, or who is signed in with a way out. Hidden while the site isn't connected to an account service. */
function Account() {
  const session = useSession()
  if (!supabase) return null
  const meta = session?.user.user_metadata
  return (
    <details className="relative ml-auto">
      <summary className="cursor-pointer list-none whitespace-nowrap rounded-lg bg-stone-900/5 px-2.5 py-1 text-sm font-medium text-stone-800 hover:bg-stone-900/10">
        {session ? `@${meta?.user_name ?? meta?.name ?? 'you'}` : 'Sign in'} ▾
      </summary>
      <div className="absolute right-0 z-50 mt-1 rounded-xl bg-white p-1 shadow-lg ring-1 ring-stone-900/10">
        {session ? (
          <button type="button" className={item} onClick={() => void signOut()}>
            Sign out
          </button>
        ) : (
          <>
            <button type="button" className={item} onClick={() => void signIn('github')}>
              Sign in with GitHub
            </button>
            <button type="button" className={item} onClick={() => void signIn('google')}>
              Sign in with Google
            </button>
          </>
        )}
      </div>
    </details>
  )
}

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
      <Account />
    </nav>
  )
}
