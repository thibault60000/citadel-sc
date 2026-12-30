import { devLogin } from '@/lib/account/config'
import { auth, ensureReady } from '@/lib/account/server'
import { DEV_NAMES as NAMES } from '@/lib/orgs/dev'
import { json } from '../respond'

// signs in a test account on a developer's machine (config.ts devLogin) without Discord; 404 anywhere else

export async function POST(req: Request) {
  if (!devLogin()) return json({ error: 'absent' }, 404)
  const { name } = (await req.json().catch(() => ({}))) as { name?: string }
  if (!name || !NAMES.includes(name)) return json({ error: 'name' }, 400)
  await ensureReady()
  const email = `${name.toLowerCase().replace(/[^a-z]/g, '')}@dev.local`
  const password = 'citadelle-dev-password'
  const signIn = () => auth().api.signInEmail({ body: { email, password }, asResponse: true, headers: req.headers })
  let res = await signIn()
  if (!res.ok) {
    await auth().api.signUpEmail({ body: { email, password, name }, headers: req.headers })
    res = await signIn()
  }
  const out = new Headers({ 'content-type': 'application/json', 'cache-control': 'no-store' })
  for (const c of res.headers.getSetCookie()) out.append('set-cookie', c)
  return new Response(JSON.stringify({ ok: res.ok }), { status: res.ok ? 200 : 500, headers: out })
}
