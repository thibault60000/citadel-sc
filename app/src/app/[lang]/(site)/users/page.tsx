import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { UsersTable, type UserRow } from '@/components/users-table'
import { access, isOwnerEmail } from '@/lib/account/admin'
import { db } from '@/lib/account/server'
import { PageHead } from '@/components/page-head'
import '@/styles/users.css'

// owner only (checked in src/proxy.ts and here), not linked, not indexed
export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Utilisateurs', robots: { index: false, follow: false } }

type Row = { id: string; name: string; email: string; role: string | null; created: Date; used: Date | null; sessions: number }

export default async function UsersPage() {
  if (!(await access(await headers())).owner) notFound()
  const { rows } = await db().query<Row>(
    `select u.id, u.name, u.email, u.role, u."createdAt" as created, max(s."updatedAt") as used,
       count(s.id) filter (where s."expiresAt" > now())::int as sessions
     from "user" u left join session s on s."userId" = u.id
     group by u.id order by used desc nulls last, u."createdAt" desc limit 1000`,
  )
  const users: UserRow[] = rows.map((r) => ({
    id: r.id,
    name: r.name,
    email: r.email,
    admin: r.role === 'admin',
    owner: isOwnerEmail(r.email),
    created: r.created.toISOString(),
    used: r.used?.toISOString() ?? null,
    connected: r.sessions > 0,
  }))
  return (
    <>
      <PageHead data-quiet eyebrow="Privé" amber title="Utilisateurs">
        <p className="lead">
          {users.length} compte{users.length > 1 ? 's' : ''}, dont {users.filter((u) => u.connected).length} avec une session ouverte (une session se ferme sept
          jours après sa dernière utilisation).
        </p>
      </PageHead>
      <UsersTable users={users} />
    </>
  )
}
