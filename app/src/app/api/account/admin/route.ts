import { NextResponse } from 'next/server'
import { access } from '@/lib/account/admin'
import { ADMIN_LABEL, adminPages } from '@/lib/account/admin-pages'
import { NO_STORE } from '@/lib/api/respond'

// private pages for the home page's shortcuts; an empty list without the role
export async function GET(req: Request) {
  const { admin, owner } = await access(req.headers)
  return NextResponse.json(admin ? { label: ADMIN_LABEL, pages: adminPages(owner) } : { label: '', pages: [] }, { headers: NO_STORE })
}
