import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { Icon } from '@/components/icon'
import Link from '@/components/link'
import { access } from '@/lib/account/admin'
import { adminPages } from '@/lib/account/admin-pages'
import { PageHead } from '@/components/page-head'
import '@/styles/admin.css'

// admin only (checked in src/proxy.ts and here), not linked, not indexed
export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Administration', robots: { index: false, follow: false } }

export default async function AdminPage() {
  const { admin, owner } = await access(await headers())
  if (!admin) notFound()
  return (
    <>
      <PageHead data-quiet eyebrow="Privé" amber title="Administration" />
      <div className="admin-pages">
        {adminPages(owner).map((p) => (
          <Link key={p.href} href={p.href} className="admin-page">
            <Icon name={p.icon} size={20} />
            <span>
              <b>{p.title}</b>
              <span className="muted">{p.text}</span>
            </span>
          </Link>
        ))}
      </div>
    </>
  )
}
