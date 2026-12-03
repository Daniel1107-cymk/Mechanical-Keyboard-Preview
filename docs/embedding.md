# Embedding the viewer in a store's site

## 1. The snippet

```html
<iframe
  src="https://viewer.example.com/?store=acme&product=pro&embed=1"
  title="Build your keyboard"
  style="width:100%;height:640px;border:0"
  allow="autoplay"
  loading="lazy"
></iframe>
```

| Parameter | Meaning |
|---|---|
| `store=acme` | Which settings file to use (`public/stores/acme.json`). |
| `product=pro` | Which of the store's keyboards to show first. Optional. |
| `switch`, `caps`, `case` | Preselected build (case is a hex colour without `#`). Optional; anything the keyboard doesn't offer is ignored. |
| `embed=1` | Hides the viewer's own heading and welcome card. Added automatically when the page is in an iframe, so only needed for previewing. |

Give the frame at least about 600 px of height. Keys only reach the viewer after the shopper clicks it,
so it shows "Click here, then type to hear the keys" until then.

## 2. Allow the store's site

Set `brand.allowedHosts` in the store's settings file to the site's origin (scheme and host, no path):

```json
"brand": { "name": "Acme Keys", "allowedHosts": ["https://shop.example.com"] }
```

This does two things:

- **Messages are only sent to those origins.** The viewer never posts to `*`; a page on any other site
  receives nothing. With no `allowedHosts`, no messages are sent.
- **It should match the headers below**, so only the store's site can put the viewer in a frame.

## 3. Messages the store's page receives

Every message is an object with `source: "keyboard-preview"` and a `type`. Check both, and check
`event.origin` against the viewer's address.

| `type` | When | Fields |
|---|---|---|
| `kbp:ready` | The viewer has loaded | `products: [{id, name}]`, `build` |
| `kbp:build-changed` | The shopper changed keyboard, switch, keycaps or case colour | `build` |
| `kbp:buy` | The shopper pressed "Buy this build" | `url`, `build` |

`build` is `{ product, switch, caps, case, parts, params }`. `parts` holds the chosen version of each
part the keyboard offers (`{ plate: "brass", pcb: "black" }`, empty if none), and `params` is the
same build as a query string (`product=pro&switch=brown&caps=classic&case=27324a&plate=brass`).

```js
window.addEventListener('message', (e) => {
  if (e.origin !== 'https://viewer.example.com') return
  if (e.data?.source !== 'keyboard-preview') return
  if (e.data.type === 'kbp:build-changed') updateYourCart(e.data.build)
})
```

## 4. The Buy button

A keyboard shows the button when it has a `buy` setting:

```json
"buy": { "urlTemplate": "https://shop.example.com/products/{product}?s={switch}&k={caps}&c={case}", "openIn": "top" }
```

Placeholders (each value is URL-encoded): `{product}`, `{switch}`, `{caps}`, `{case}` (no `#`) and
`{build}` (`switch.caps.case` in one piece), and `{plate}`, `{plateFoam}`, `{bottomFoam}`, `{pcb}`,
`{finish}` (the chosen version's id, or empty when the keyboard offers none). The address must be a full `https://` (or `http://`) link.
`openIn` is `"top"` (take the whole tab to the product page when embedded) or `"blank"` (a new tab).
The `kbp:buy` message is sent first, so the store's page can add to a cart before the shopper leaves.

## Trying it: the demo shop page

`/demo-shop.html` is a fake product page with the viewer embedded and a panel listing every message it
receives. Open it on the viewer's own address, or serve that one file from another port or site and add
`?viewer=<viewer address>`. The example store lists `http://localhost:5173` and `http://localhost:5199`
in `allowedHosts` for this; remove them from a store's real file.

## 5. Headers on the viewer's host

To stop other sites from framing the viewer, serve it with
`Content-Security-Policy: frame-ancestors https://shop.example.com`. A template for Netlify is in
[public/_headers](../public/_headers). Use one policy listing every store's site that you host,
or one deployment per store.
