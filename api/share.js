// Link previews: chat and social crawlers don't run JavaScript, so vercel.json sends them here
// instead of the viewer. People get the normal page. No image yet (shortcut: text-only card, add a picture when there is one to show).
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const LAYOUT = { 60: '60%', 65: '65%', 75: '75%', tkl: 'TKL', full: 'Full size' }

export default async function handler(req, res) {
  const url = new URL(req.url, `https://${req.headers.host}`)
  const slug = url.searchParams.get('s') ?? ''
  const base = process.env.VITE_SUPABASE_URL
  const key = process.env.VITE_SUPABASE_ANON_KEY
  let row = null
  if (base && key && /^[a-z0-9][a-z0-9-]{0,63}$/.test(slug)) {
    // The anon key only sees what the public may see, so a hidden showcase gets no preview.
    const r = await fetch(`${base}/rest/v1/showcases?slug=eq.${slug}&hidden=eq.false&select=title,description,summary,profiles(handle)`, {
      headers: { apikey: key },
    }).catch(() => null)
    row = r?.ok ? ((await r.json())[0] ?? null) : null
  }
  const keyboards = Array.isArray(row?.summary?.keyboards) ? row.summary.keyboards.filter((k) => typeof k?.name === 'string') : []
  const title = row ? `${row.title} | Keyboard Showcase` : 'Keyboard Showcase'
  const list = keyboards.map((k) => `${k.name}${LAYOUT[k.layout] ? ` (${LAYOUT[k.layout]})` : ''}`).join(', ')
  const description = row
    ? [row.description, list && `Keyboards: ${list}`, `By @${row.profiles?.handle ?? 'someone'}`].filter(Boolean).join(' · ')
    : 'Mechanical keyboard builds from the community, in 3D, with sound.'
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=3600')
  res.status(row ? 200 : 404).send(`<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(`https://${req.headers.host}/view?s=${encodeURIComponent(slug)}`)}">
<meta name="twitter:card" content="summary">
</head><body><a href="/view?s=${encodeURIComponent(slug)}">${esc(title)}</a></body></html>`)
}
