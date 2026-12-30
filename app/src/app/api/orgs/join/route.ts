import { joinByCode, OrgError } from '@/lib/orgs/actions'
import { viewer } from '@/lib/orgs/db'
import { line } from '@/lib/orgs/model'
import { handle, readBody } from '../respond'

// the player joins at the lowest rank
export async function POST(req: Request) {
  return handle(async () => {
    const me =
      (await viewer(req.headers)) ??
      (() => {
        throw new OrgError('signin', 401)
      })()
    const code = line((await readBody(req)).code, 20).toUpperCase()
    return joinByCode(me, code)
  })
}
