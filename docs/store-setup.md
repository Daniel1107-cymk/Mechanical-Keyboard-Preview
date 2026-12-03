# Setting up a store

This is the checklist for putting the keyboard viewer on a keyboard store's site. It takes about an
hour for a store that already knows which keyboards it sells.

## 1. Collect what you need from the store

- The keyboards to show: name, size (60%, 65%, 75%, tenkeyless or full size) and whether it has an ISO
  (European) Enter key.
- For each keyboard: which switches, keycap sets and case colours it is sold with, and the starting
  combination to show.
- Branding: store name, logo (a link to an image), and a brand colour for buttons.
- The product page address for each keyboard, and which parts of it can carry the shopper's choices
  (a variant id, a query string, or none).
- The address of the site that will embed the viewer, for example `https://shop.example.com`.

## 2. Write the settings file

Open the **store editor** (`/editor.html` on the viewer's site).

1. Press **Start from the example** (or **New**) and fill in the form: store name, colour, then each
   keyboard (name, id, layout, what shoppers can choose, starting choices, buy link).
2. Watch the **live preview** on the right. It shows the last settings that worked, so a half-typed
   address never breaks it.
3. Fix everything under **problems**. Each message names the field, for example
   `products[1].defaults.switch "blue" is not in this product's list`.
4. Open the **Library** tab for what the store makes itself, defined once and reused on any keyboard:
   - **Switches**: name, type, colours, force to press and at the bottom, and a sound folder.
   - **Keycap sets**.
   - **Versions of a part**: plate, plate foam, case foam, circuit board colour and case finish
     (for example a brass, an aluminium and a polycarbonate plate), each with its own description.
     Starter buttons add common ones.

   Then, on the **Keyboards** tab, tick which of them each keyboard offers. A part shows a picker to
   shoppers once a keyboard offers two or more versions. **Part descriptions** (store-wide, and per
   keyboard) change the wording on the part cards. Anything else is in the **JSON** tab; the field
   list is in [src/config/schema.ts](../src/config/schema.ts) and a worked example is
   [public/stores/example.json](../public/stores/example.json).
5. Press **Download**. Your work is also kept in your browser, but nowhere else, so keep the file.

### Things worth knowing

- **Ids** (keyboards, store-made switches and keycap sets) are used in links, so keep them short and
  don't rename them after the store has started linking to them.
- **Case colours:** leave the list empty for the six built-in colours, or list the exact finishes the
  store sells and untick "Let shoppers pick any colour".
- **Buy links** can include `{product}`, `{switch}`, `{caps}`, `{case}`, `{build}` and, for the parts a
  keyboard offers versions of, `{plate}`, `{plateFoam}`, `{bottomFoam}`, `{pcb}` and `{finish}`. Those are the
  ids and the colour from the settings file, not store product numbers. If the store's cart needs
  its own variant ids, name the keyboards' switches and keycap sets with ids the store can map.
- **Sounds** are placeholders until real recordings are added; see "Adding real typing sounds" in the
  [README](../README.md). A store-made switch can have its own recordings: in the Library tab give it
  a folder name (under the viewer's `sounds` folder) or a full address, then use **Check the sounds**
  and **Make a manifest.json…** to prepare the folder. Part versions can also shift the pitch
  (`pitch`, 0.8 to 1.2).

## 3. Put the file on the viewer's site

1. Save it as `public/stores/<name>.json` (for example `acme.json`), run `npm run build`, and deploy.
2. Check `https://viewer.example.com/?store=acme`. If a problem is found, a yellow notice lists it and
   the demo is shown instead, so a bad file can never leave the store with a broken page.

## 4. Embed it

Follow [embedding.md](embedding.md): add the iframe to the store's page, list the store's site in
`brand.allowedHosts`, and (optionally) listen for the build and Buy messages.

## 5. Check before launch

- Open the embed on a phone and on a laptop. Tap or click through every keyboard.
- On each keyboard: change the switch, keycaps and colour, take it apart, open the switch close-up,
  press Buy, and confirm the store's page opens with the right choices in the address.
- Confirm sound works after clicking inside the frame (browsers need a click first).
- If limiting who can frame the viewer, check the store's page still shows it.

## Changing a store later

Open the editor, press **Open a file…**, choose the store's existing file, edit, download, and replace
the file on the viewer's site. Nothing else needs to change.
