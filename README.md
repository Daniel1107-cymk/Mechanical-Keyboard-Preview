# Keyboard Preview

Explore a mechanical keyboard in 3D and hear it as you type.

- **Type to hear it:** physical keys, clicks or taps press the 3D keys and play the switch's sound.
- **Take it apart:** the layers separate, and clicking one explains what it does.
- **Customize:** switch type, keycap set and case colour, saved in the page link for sharing
  (e.g. `?switch=blue&caps=midnight&case=27324a`).
- **Switch close-up:** a single switch you can press in slow motion, cut open or see-through,
  with a force graph.

## Store settings

What the viewer shows (keyboards, switches, keycap sets, case colours, wording) comes from a settings
file. With no extra parameters the built-in demo ([src/config/demo.json](src/config/demo.json)) is used.

- `?store=example` loads `public/stores/example.json`, a sample with two keyboards, a store-made
  switch and keycap set, restricted colours and custom part wording. Copy it as a starting point.
- `?config=/stores/example.json` loads a settings file by path. A file on another site is refused
  (otherwise anyone could send a link that shows their own keyboards and buy links under this
  address), except in development, or if its origin is listed when the site is built:
  `VITE_ALLOWED_CONFIG_ORIGINS=https://cdn.example.com npm run build`.

### Editor and setup

`/editor.html` is a form-based editor with a live preview that checks the settings as you type and
downloads the file. [docs/store-setup.md](docs/store-setup.md) is the checklist for onboarding a store.

### The store's own switches, parts and wording

A settings file can have a `library` that the store defines once and every keyboard reuses:
`switches` (name, type, colours, `actuationForce`, `bottomOutForce`, `maker`, `soundPack` or
`soundUrl`), `keycapSets`, and `partChoices` for `plate`, `plateFoam`, `bottomFoam`, `pcb` and
`caseFinish` (each version has a name, description, optional colour, `metalness`, `roughness`,
`pitch`). A keyboard lists the ids it offers (`switches`, `partChoices`) and may preselect with
`defaults.parts`. `partText` (store-wide, and per keyboard) rewrites the part cards. Shoppers' part
picks go in links (`plate=`, `plateFoam=`, `bottomFoam=`, `pcb=`, `finish=`), host messages and Buy
placeholders. The editor's **Library** tab covers all of it; `public/stores/example.json` shows it.

### Branding, Buy button and embedding

`brand` sets the store's name, logo, accent colour, page title and whether the intro card shows;
each keyboard can have a `buy` link. To put the viewer in a store's page and receive its events,
see [docs/embedding.md](docs/embedding.md).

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

## Publishing

The site is fully static: `npm run build` produces a `dist/` folder that any static host can serve.
No server, database or environment variables are needed.

- **Netlify Drop (quickest, no account setup beyond sign-in):** run `npm run build`, then drag the
  `dist` folder onto <https://app.netlify.com/drop>.
- **Vercel or Netlify from GitHub (updates on every push):** push this folder to a GitHub repository,
  import it in Vercel or Netlify, and keep the detected defaults (build command `npm run build`,
  output folder `dist`).
- **A sub-folder of a site (e.g. GitHub Pages at `/keyboard-preview/`):** build with
  `npx vite build --base=/keyboard-preview/` so files and sounds load from the right path.

## Adding real typing sounds

Until recordings are added, each switch plays placeholder sounds generated in code.
To use real recordings, put them in `public/sounds/<pack>/` with a `manifest.json`.
`<pack>` is the switch's `soundPack` in `src/data/switches.ts` (`red`, `brown`, `blue`, `cream`). A
store-made switch can point at any folder with `soundUrl` (a full address) or `soundPack`; the
editor's Library tab can check a folder and make its `manifest.json`.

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
