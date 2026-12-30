// mails "Bug ou avis ?" reports through Resend (RESEND_API_KEY, REPORT_TO, RESEND_FROM)
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

interface Report {
  // « bug » (default) or « feedback » (an opinion: good, recommendation, improvement)
  kind?: string
  mood?: string
  message?: string
  contact?: string
  website?: string
  page?: { url?: string; title?: string }
  viewport?: { w?: number; h?: number; dpr?: number }
  userAgent?: string
  lang?: string
  at?: string
  element?: { selector?: string; path?: string; text?: string; tag?: string; rect?: { x: number; y: number; w: number; h: number }; html?: string } | null
  shots?: { name?: string; data?: string }[]
}

const MAX_BODY = 3_200_000
const MAX_SHOT = 1_500_000
// a few reports per address and per quarter hour: enough for a player, not for a script
const WINDOW = 10 * 60_000
const PER_WINDOW = 5
const seen = new Map<string, number[]>()

// as the mail names them
const FEEDBACK: Record<string, string> = { good: 'Ça me plaît', tip: 'Recommandation', improve: 'Amélioration' }

const esc = (s: unknown) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
const cut = (s: unknown, n: number) => String(s ?? '').slice(0, n)
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

export async function POST(req: Request) {
  // only from the site's own pages; a browser always sends the origin
  const origin = req.headers.get('origin')
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host')
  let sameSite = false
  try {
    sameSite = Boolean(origin && host && new URL(origin).host === host)
  } catch {
    // not an origin
  }
  if (!sameSite || !/application\/json/.test(req.headers.get('content-type') ?? '')) return json({ ok: false }, 403)
  if (Number(req.headers.get('content-length') ?? 0) > MAX_BODY) return json({ ok: false, error: 'trop lourd' }, 413)

  const raw = await req.text()
  if (raw.length > MAX_BODY) return json({ ok: false, error: 'trop lourd' }, 413)
  let r: Report
  try {
    r = JSON.parse(raw) as Report
  } catch {
    return json({ ok: false }, 400)
  }
  // a honeypot only robots fill: say yes, send nothing
  if (r.website) return json({ ok: true })
  const feedback = r.kind === 'feedback'
  const mood = feedback ? FEEDBACK[r.mood ?? ''] : undefined
  if (feedback && !mood) return json({ ok: false, error: 'type' }, 400)
  const message = cut(r.message, 4000).trim()
  if (message.length < 5) return json({ ok: false, error: 'message' }, 400)

  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'local'
  const now = Date.now()
  const recent = (seen.get(ip) ?? []).filter((t) => now - t < WINDOW)
  if (recent.length >= PER_WINDOW) return json({ ok: false, error: 'trop de signalements' }, 429)
  seen.set(ip, [...recent, now])

  const key = process.env.RESEND_API_KEY
  const to = process.env.REPORT_TO
  if (!key || !to) return json({ ok: false, error: 'indisponible' }, 503)

  const url = cut(r.page?.url, 500)
  let path = url
  try {
    const u = new URL(url)
    path = `${u.pathname}${u.search}`
  } catch {
    // keep what came
  }
  const title = cut(r.page?.title, 160) || path
  const contact = cut(r.contact, 200).trim()
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact) ? contact : null
  const el = r.element ?? null
  const vp = r.viewport ?? {}
  const shots = (r.shots ?? [])
    .slice(0, 2)
    .map((s, i) => ({ filename: cut(s.name, 60) || `capture-${i + 1}.png`, content: String(s.data ?? '').replace(/^data:image\/png;base64,/, '') }))
    .filter((s) => s.content && s.content.length <= MAX_SHOT * 1.4)

  const head = feedback ? `${mood} · ${path}` : `Bug signalé sur ${path}`
  const rows: [string, string][] = [
    ...(feedback ? ([['Type', esc(mood)]] as [string, string][]) : []),
    // link only addresses of the site; the field is free text, never a javascript: link in the owner's mail
    ['Page', url ? (/^https:\/\/(www\.)?citadelsc\.com\//.test(url) ? `<a href="${esc(url)}">${esc(path)}</a>` : esc(path)) : '—'],
    ['Titre', esc(title)],
    ...(feedback && !el ? [] : ([['Élément', el ? `<code>${esc(el.path)}</code>` : 'aucun (pas pointé)']] as [string, string][])),
    ...(el
      ? ([
          ['Sélecteur', `<code>${esc(el.selector)}</code>`],
          ['Texte visible', esc(cut(el.text, 300)) || '—'],
          ['Position', el.rect ? `${Math.round(el.rect.x)}, ${Math.round(el.rect.y)} · ${Math.round(el.rect.w)} × ${Math.round(el.rect.h)} px` : '—'],
        ] as [string, string][])
      : []),
    ['Écran', vp.w ? `${vp.w} × ${vp.h} px${vp.dpr && vp.dpr !== 1 ? ` (×${vp.dpr})` : ''}` : '—'],
    ['Navigateur', esc(cut(r.userAgent, 300))],
    ['Langue', esc(cut(r.lang, 40))],
    ['Contact', contact ? esc(contact) : 'anonyme'],
    ['Envoyé le', esc(cut(r.at, 40) || new Date().toISOString())],
    ...(feedback && !shots.length
      ? []
      : ([['Captures', shots.length ? shots.map((s) => esc(s.filename)).join(', ') + ' (en pièces jointes)' : 'aucune']] as [string, string][])),
  ]
  const html = `<div style="font-family:system-ui,sans-serif;max-width:680px">
<h2 style="margin:0 0 12px">${esc(head)}</h2>
<p style="white-space:pre-wrap;font-size:15px;line-height:1.5;padding:12px 14px;background:#f4f6f8;border-radius:8px">${esc(message)}</p>
<table style="border-collapse:collapse;font-size:13px;margin-top:12px">${rows
    .map(
      ([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#667;vertical-align:top;white-space:nowrap">${k}</td><td style="padding:4px 0">${v}</td></tr>`,
    )
    .join('')}</table>
${el?.html ? `<p style="margin:14px 0 4px;color:#667;font-size:12px">HTML de l’élément</p><pre style="font-size:11px;background:#f4f6f8;padding:10px;border-radius:6px;white-space:pre-wrap;word-break:break-all">${esc(cut(el.html, 1000))}</pre>` : ''}
</div>`
  const text = [
    head,
    '',
    message,
    '',
    `Page : ${url}`,
    ...(feedback && !el ? [] : [el ? `Élément : ${el.path}\nSélecteur : ${el.selector}\nTexte : ${cut(el.text, 300)}` : 'Élément : aucun']),
    `Écran : ${vp.w ?? '?'} × ${vp.h ?? '?'}`,
    `Navigateur : ${cut(r.userAgent, 300)}`,
    `Contact : ${contact || 'anonyme'}`,
  ].join('\n')

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      from: process.env.RESEND_FROM || 'La Citadelle <onboarding@resend.dev>',
      to: to.split(',').map((x) => x.trim()),
      subject: `[${feedback ? `Avis · ${mood}` : 'Bug'}] ${cut(title, 80)} · ${cut(path, 80)}`,
      html,
      text,
      ...(email ? { reply_to: email } : {}),
      ...(shots.length ? { attachments: shots } : {}),
    }),
  }).catch((e: Error) => e)
  if (!(res instanceof Response) || !res.ok) {
    // Resend's own reason (bad key, address not allowed…) stays in the server logs, the visitor only learns it failed
    const detail = res instanceof Response ? `${res.status} ${cut(await res.text().catch(() => ''), 300)}` : `réseau : ${res.message}`
    console.error('report: resend refused', detail)
    return json({ ok: false, error: 'envoi' }, 502)
  }
  return json({ ok: true })
}
