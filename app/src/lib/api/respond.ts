// responses of the private APIs (games, accounts, organisations), never cached or indexed
import { NextResponse } from 'next/server'

export const NO_STORE = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' }

export const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: NO_STORE })

// null when the body is not JSON
export async function readJson<T>(req: Request): Promise<T | null> {
  try {
    return (await req.json()) as T
  } catch {
    return null
  }
}
