import { orgAction, OrgError } from '@/lib/orgs/actions'
import { viewer } from '@/lib/orgs/db'
import { handle, readBody } from '../respond'

// every change to an organisation as { act, ...values }; src/lib/orgs/actions.ts checks the rank
export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  return handle(async () => {
    const me =
      (await viewer(req.headers)) ??
      (() => {
        throw new OrgError('signin', 401)
      })()
    const body = await readBody(req)
    return orgAction(me, slug, typeof body.act === 'string' ? body.act : '', body)
  })
}
