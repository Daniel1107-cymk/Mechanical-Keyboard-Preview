# Keyboard Showcase

A free home for the mechanical keyboard community. Build a showcase (a small collection of
keyboards) in the editor, publish it, and anyone can open it in 3D, take it apart and hear it.

- **Gallery:** `index.html` lists published showcases, newest first, with search.
- **Viewer:** `view.html?s=<showcase>` opens one. Type to hear it, take it apart, switch the switches,
  keycaps and case colour, and share the build in the page link
  (e.g. `?s=my-keys&switch=blue&caps=midnight&case=27324a`). A switch close-up shows one switch in
  slow motion with a force graph.
- **Editor:** `editor.html` builds a showcase with a live preview. Sign in with GitHub or Google to
  publish, change or delete your showcases. Downloading the file works without an account.
- **Moderation:** showcases go live at once; signed-in people can report one, and the site owner
  hides it from the Supabase dashboard.

Setting up the community backend (a free Supabase project) is in [docs/community.md](docs/community.md).
Without it the site still opens: the viewer shows the demo, the editor works offline, and the gallery
says it isn't connected.

## What a showcase contains

A showcase is a settings file: one or more keyboards, each with a layout, the switches, keycap sets
and case colours it offers, and its own part descriptions. With no `?s=` the built-in demo
([src/config/demo.json](src/config/demo.json)) is shown; `?store=example` opens
`public/stores/example.json`, a sample that uses everything below.

A file can have a `library` defined once and reused by every keyboard: `switches` (name, type,
colours, `actuationForce`, `bottomOutForce`, `maker`, `soundPack`), `keycapSets`, and `partChoices`
for `plate`, `plateFoam`, `bottomFoam`, `pcb` and `caseFinish` (each version has a name, description,
optional colour, `metalness`, `roughness`, `pitch`). A keyboard lists the ids it offers and may
preselect with `defaults.parts`. `partText` (whole showcase, and per keyboard) rewrites the part
cards. Part picks go in the share link (`plate=`, `plateFoam=`, `bottomFoam=`, `pcb=`, `finish=`).
The editor's **Library** tab covers all of it.

Because strangers write these files, they can't make the viewer load anything from other sites:
there are no logo, audio or link fields.

### Layouts

A keyboard's `layout` is one of `60`, `65`, `75`, `tkl` (tenkeyless) or `full` (with number pad).
Add `"isoEnter": true` for the European layout (L-shaped Enter, short left Shift and an extra key).
Each board's case, plate, circuit board and camera framing follow its size.
`public/stores/all-layouts.json` shows every layout, ANSI and ISO, for checking.

A file with mistakes is never shown half-working: the viewer lists the problems (with the field name)
in a notice and in the browser console, and shows the demo instead. The rules are in
[src/config/schema.ts](src/config/schema.ts).

## Running it

```
npm install
npm run dev        # development server with live reload
npm run build      # production build into dist/
npm run preview    # serve the production build locally to check it
```

## Hosting the site

`npm run build` produces a static `dist/` folder for any static host (Netlify, Vercel, Cloudflare
Pages, GitHub Pages). Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the host's build
settings (see [docs/community.md](docs/community.md)). For a sub-folder such as GitHub Pages at
`/keyboard-preview/`, build with `npx vite build --base=/keyboard-preview/`.

## Adding real typing sounds

Until recordings are added, each switch plays placeholder sounds generated in code.
To use real recordings, put them in `public/sounds/<pack>/` with a `manifest.json`.
`<pack>` is the switch's `soundPack` in `src/data/switches.ts` (`red`, `brown`, `blue`, `cream`). A
switch in a showcase uses the pack named by its `soundPack`; a pack that doesn't exist plays the
placeholder sounds.

```
public/sounds/brown/
  manifest.json
  down_1.ogg … down_5.ogg
  up_1.ogg … up_5.ogg
  space_down_1.ogg, space_up_1.ogg, …
  stab_down_1.ogg, stab_up_1.ogg, …
```

`manifest.json` lists the files for each key group. Only `normal.down` is required.
If `space` or `stab` (Enter, Backspace, Shift) is missing, those keys use the `normal` clips.
If an `up` list is missing, releasing a key is silent.

```json
{
  "normal": { "down": ["down_1.ogg", "down_2.ogg"], "up": ["up_1.ogg", "up_2.ogg"] },
  "space": { "down": ["space_down_1.ogg"], "up": ["space_up_1.ogg"] },
  "stab": { "down": ["stab_down_1.ogg"], "up": ["stab_up_1.ogg"] }
}
```

### Recording tips

- Phone or USB mic about 10–15 cm above the keyboard, in a quiet room.
- Record about 5 takes of each sound: a normal key pressed and released, the spacebar, and a big key like Enter or Backspace.
- Trim each clip tightly (e.g. in Audacity), normalise the volume, and export as `.ogg`. `.mp3` and `.wav` also work.
- Keep a full pack under about 300 KB so it loads quickly.
- If you use downloaded samples, check that their licence allows reuse.
