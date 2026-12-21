import { SiteNav } from '../ui/SiteNav'

/** Where people send takedown, privacy and deletion requests. Set this before the site is announced. */
const CONTACT = ''

const h2 = 'mt-10 text-lg font-semibold tracking-tight'
const p = 'mt-3 text-sm leading-relaxed text-stone-700'

export function Rules() {
  return (
    <div className="h-full overflow-y-auto text-stone-900">
      <header className="mx-auto max-w-2xl px-4 pt-4">
        <SiteNav current="gallery" />
      </header>
      <main className="mx-auto max-w-2xl px-4 pb-16">
        <h1 className="mt-8 text-2xl font-semibold tracking-tight">Rules and privacy</h1>
        <p className={p}>
          Keyboard Showcase is a free, community-run place to share keyboard builds. It is run by one person, so these rules are
          short. By publishing you agree to them.
        </p>

        <h2 className={h2}>What you can publish</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-stone-700">
          <li>Keyboard builds you made or have the right to share, with names and descriptions that are your own.</li>
          <li>No hate, harassment, sexual content, or personal details about other people.</li>
          <li>No advertising, spam, scams or links that mislead. No malware or anything illegal.</li>
          <li>Don't pretend to be a person or brand you are not, and don't use someone else's trademark as your own name.</li>
          <li>Up to 20 showcases each.</li>
        </ul>
        <p className={p}>
          Anyone can open a published showcase and its link, with or without an account. We can hide or remove any showcase, and
          close any account, without notice. There is no promise the service stays up.
        </p>

        <h2 className={h2}>Reporting</h2>
        <p className={p}>
          Open a showcase and use <strong>Report</strong> (you need to be signed in). Reports are read by the site owner, who may
          hide the showcase while it is checked.
        </p>

        <h2 className={h2}>What we store about you</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-stone-700">
          <li>
            <strong>When you sign in</strong> with GitHub or Google: an account id, and a public handle and profile picture link
            made from your provider name. The sign-in service also keeps the email address from your account, but it is never shown or put in your public profile.
          </li>
          <li>
            <strong>When you publish:</strong> the showcase settings, title and description. These are public, with your handle
            beside them.
          </li>
          <li>
            <strong>When you report:</strong> which showcase, your reason and your account id. Only the site owner can read it.
          </li>
          <li>
            <strong>In your browser:</strong> your unfinished draft and a "seen the welcome" flag, kept on your device only.
          </li>
        </ul>
        <p className={p}>
          We don't run advertising or analytics, and we don't sell or share your data. It is kept with Supabase (database and
          sign-in) and served by Vercel (hosting), which process requests and keep their own server logs, such as IP addresses.
        </p>

        <h2 className={h2}>Your choices</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-stone-700">
          <li>
            <strong>Delete a showcase</strong> yourself any time from the editor's Publish step.
          </li>
          <li>
            <strong>Delete your account</strong> and everything you published, or ask what is stored about you, by contacting us
            below. Deleting the account also deletes your showcases and reports.
          </li>
          <li>Sign out any time from the menu at the top.</li>
        </ul>

        <h2 className={h2}>Contact</h2>
        <p className={p}>
          {CONTACT ? (
            <>
              For takedowns, privacy questions and account deletion: <a className="underline" href={`mailto:${CONTACT}`}>{CONTACT}</a>
            </>
          ) : (
            'Contact details are not set up yet.'
          )}
        </p>
        <p className="mt-10 text-xs text-stone-500">Last updated December 2026.</p>
      </main>
    </div>
  )
}
