// server-only accounts (Better Auth with Discord, Postgres, the player's document)
// nothing runs without the four settings, and the site works the same without them
import { betterAuth } from 'better-auth'
import { getMigrations } from 'better-auth/db/migration'
import { Pool } from 'pg'
import { SITE_URL } from '../seo'

import { devLogin } from './config'

let pool: Pool | null = null
export const db = () => (pool ??= new Pool({ connectionString: process.env.DATABASE_URL, max: 3, idleTimeoutMillis: 10_000 }))

let instance: ReturnType<typeof create> | null = null
function create() {
  return betterAuth({
    database: db(),
    baseURL: process.env.BETTER_AUTH_URL ?? SITE_URL,
    secret: process.env.BETTER_AUTH_SECRET,
    trustedOrigins: [SITE_URL, ...(process.env.BETTER_AUTH_URL ? [process.env.BETTER_AUTH_URL] : [])],
    socialProviders: {
      // default scopes (identify, email); Better Auth needs an address per account, never shown or written to
      discord: { clientId: process.env.DISCORD_CLIENT_ID as string, clientSecret: process.env.DISCORD_CLIENT_SECRET as string },
    },
    // dev test accounts (config.ts devLogin), never in production
    ...(devLogin() ? { emailAndPassword: { enabled: true } } : {}),
    // the session cookie is trusted for five minutes without a database read
    session: { cookieCache: { enabled: true, maxAge: 5 * 60 } },
    // Discord tokens are unused after sign-in, so keep them encrypted
    account: { encryptOAuthTokens: true },
    // no IP kept with the session; src/proxy.ts rate-limits the sign-in routes
    rateLimit: { enabled: false },
    // the avatar is neither shown (the CSP blocks outside images) nor kept
    databaseHooks: {
      user: {
        create: { before: async (user) => ({ data: { ...user, image: null } }) },
        update: { before: async (user) => ({ data: { ...user, image: null } }) },
      },
    },
    // deleting the account also deletes the data
    user: { deleteUser: { enabled: true } },
    advanced: { useSecureCookies: process.env.NODE_ENV === 'production', ipAddress: { disableIpTracking: true } },
  })
}
export const auth = () => (instance ??= create())

// creates or migrates Better Auth's tables and the players' documents once per instance
// two instances starting together are safe
let ready: Promise<void> | null = null
export function ensureReady(): Promise<void> {
  ready ??= (async () => {
    const missing = async () => {
      const m = await getMigrations(auth().options)
      return { m, any: m.toBeCreated.length > 0 || m.toBeAdded.length > 0 }
    }
    const first = await missing()
    if (first.any) {
      try {
        await first.m.runMigrations()
      } catch (e) {
        // another instance may be creating them; wait, then it is fine if nothing is missing
        for (let i = 0; i < 6; i += 1) {
          await new Promise((r) => setTimeout(r, 500))
          if (!(await missing()).any) return ensureTable()
        }
        throw e
      }
    }
    await ensureTable()
  })().catch((e) => {
    ready = null
    throw e
  })
  return ready
}

// one row per account, written with the version the device read so two devices cannot overwrite each other blindly
export async function ensureTable() {
  await db().query(
    `create table if not exists user_data (
       user_id text primary key references "user"(id) on delete cascade,
       doc jsonb not null,
       version integer not null default 1,
       updated_at timestamptz not null default now()
     )`,
  )
  // role for the private pages (admin.ts), set by hand in the database, see README.md
  await db().query('alter table "user" add column if not exists role text')
}
