import { headers as requestHeaders } from 'next/headers'
import { myOrgsGlance, viewer } from '@/lib/orgs/db'
import { handle } from '../respond'

// for the dashboard block and the account page
export async function GET() {
  return handle(async () => {
    const me = await viewer(await requestHeaders())
    if (!me) return { signedIn: false, orgs: [] }
    const orgs = await myOrgsGlance(me.id)
    return {
      signedIn: true,
      orgs: orgs.map((o) => ({
        slug: o.slug,
        name: o.name,
        tag: o.tag,
        logo: o.logoV ? `/api/orgs/${encodeURIComponent(o.slug)}/image?k=logo&v=${o.logoV}` : null,
        rank: o.rankName,
        members: o.members,
        requests: o.requests,
        event: o.eventId && o.eventAt ? { id: o.eventId, title: o.eventTitle ?? '', at: o.eventAt.toISOString() } : null,
      })),
    }
  })
}
