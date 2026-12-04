# Running the community site

People sign in with GitHub or Google, build a showcase (a small collection of keyboards) in the
editor, and publish it. Anyone can browse the gallery and open a showcase without an account.
Showcases are stored in a free [Supabase](https://supabase.com) project.

## One-time setup

1. **Create a Supabase project** (free tier). Note its *Project URL* and *anon public key*
   (Project Settings → API). The anon key is meant to be public. Never put the `service_role`
   key in this repo or the site.
2. **Create the tables.** Open the SQL editor, paste [supabase/schema.sql](../supabase/schema.sql)
   and run it. It also sets who may read and change what. Already ran an older copy? Run
   [supabase/upgrade-2026-12.sql](../supabase/upgrade-2026-12.sql) once instead.
3. **Turn on sign-in.** Authentication → Providers: enable GitHub and Google. Each needs a client
   ID and secret from that provider (GitHub: Settings → Developer settings → OAuth Apps; Google:
   Google Cloud console → Credentials). Their callback address is shown on the provider's page in
   Supabase. Keep those secrets in Supabase only.
4. **Allow your site address.** Authentication → URL Configuration: set *Site URL* to the public
   address and add `http://localhost:5173` under *Redirect URLs* for development.
5. **Give the site the project address.** Copy `.env.example` to `.env.local` and fill in:

   ```
   VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```

   Set the same two values in the host's build settings (Netlify, Vercel, Cloudflare Pages…).
   Without them the site still opens, but the gallery says it isn't connected and publishing is
   off.

## Running it

```
npm install
npm run dev
```

## Moderation

Showcases go live at once. Signed-in people can report one from its page. In the SQL editor:

```sql
-- what has been reported
select s.slug, s.title, r.reason, r.created_at
from reports r join showcases s on s.id = r.showcase_id order by r.created_at desc;

-- take one down (and bring it back with false)
update showcases set hidden = true where slug = 'the-slug';
```

A hidden showcase disappears from the gallery and its page for everyone but its author.

## Limits worth knowing

- 20 showcases per person, 200 KB per showcase.
- Free Supabase projects pause after a week with no activity; open the dashboard to wake one.
- Showcases can only use the built-in sound packs; they can't point the viewer at other sites'
  audio files or images.
