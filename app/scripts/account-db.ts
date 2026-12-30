// creates or updates the Postgres tables of Better Auth and of the players' documents
//   DATABASE_URL=... BETTER_AUTH_SECRET=... DISCORD_CLIENT_ID=... DISCORD_CLIENT_SECRET=... npm run account:db
import { getMigrations } from 'better-auth/db/migration'
import { auth, db, ensureTable } from '../src/lib/account/server'

const { toBeCreated, toBeAdded, runMigrations } = await getMigrations(auth().options)
console.log(`tables to create: ${toBeCreated.map((t) => t.table).join(', ') || 'none'}; columns to add: ${toBeAdded.map((t) => t.table).join(', ') || 'none'}`)
await runMigrations()
await ensureTable()
await db().end()
console.log('Database ready.')
