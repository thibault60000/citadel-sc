// private pages open to accounts with the « admin » role and to the owner, who alone manages roles (/users)
// Better Auth ignores this column, so no player request can read or set it; checked on every visit
import { accountsConfigured } from './config'
import { auth, db, ensureReady } from './server'
import { siteOwner } from '../site-rules'

export function isOwnerEmail(email: string): boolean {
  const owner = siteOwner().email?.trim().toLowerCase()
  return Boolean(owner) && email.trim().toLowerCase() === owner
}

export async function access(headers: Headers): Promise<{ admin: boolean; owner: boolean }> {
  const none = { admin: false, owner: false }
  if (!accountsConfigured()) return none
  try {
    await ensureReady()
    const session = await auth().api.getSession({ headers, query: { disableCookieCache: true } })
    if (!session) return none
    // only a Discord-verified address counts
    const owner = session.user.emailVerified && isOwnerEmail(session.user.email)
    const { rows } = await db().query<{ role: string | null }>('select role from "user" where id = $1', [session.user.id])
    return { admin: owner || rows[0]?.role === 'admin', owner }
  } catch {
    return none
  }
}

export const isAdmin = async (headers: Headers) => (await access(headers)).admin
