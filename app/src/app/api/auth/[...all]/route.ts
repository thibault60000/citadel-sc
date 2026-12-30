import { toNextJsHandler } from 'better-auth/next-js'
import { accountsConfigured } from '@/lib/account/config'
import { auth, ensureReady } from '@/lib/account/server'

// Discord sign-in, session, sign-out and account deletion (Better Auth); closed until the settings exist
const closed = () => new Response('Not found', { status: 404 })

// a database that does not answer is a plain 503, never an error page
const handle = (method: 'GET' | 'POST') => async (req: Request) => {
  if (!accountsConfigured()) return closed()
  try {
    await ensureReady()
  } catch {
    return new Response('Unavailable', { status: 503, headers: { 'cache-control': 'no-store' } })
  }
  return toNextJsHandler(auth())[method](req)
}
export const GET = handle('GET')
export const POST = handle('POST')
