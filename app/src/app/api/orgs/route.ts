import { createOrg, OrgError } from '@/lib/orgs/actions'
import { viewer } from '@/lib/orgs/db'
import { handle, readBody } from './respond'

// the player who asks becomes the founder
export async function POST(req: Request) {
  return handle(async () => {
    const me =
      (await viewer(req.headers)) ??
      (() => {
        throw new OrgError('signin', 401)
      })()
    return createOrg(me, await readBody(req))
  })
}
