import { fragmentPicture, readToken } from '@/lib/fragment/server'

// the picture at the step the token reached, wider after each wrong guess and whole at the end
// cut on the server so the browser never learns the source picture
export const maxDuration = 60

export async function GET(req: Request) {
  const run = readToken(new URL(req.url).searchParams.get('t'))
  if (!run) return new Response('not found', { status: 404 })
  try {
    const body = await fragmentPicture(run)
    if (!body) return new Response('unavailable', { status: 502, headers: { 'cache-control': 'no-store' } })
    return new Response(new Uint8Array(body), {
      headers: {
        'content-type': 'image/webp',
        // the token changes with each guess, so a token's picture never changes
        'cache-control': 'private, max-age=86400',
        'x-content-type-options': 'nosniff',
        'x-robots-tag': 'noindex',
      },
    })
  } catch {
    return new Response('unavailable', { status: 502, headers: { 'cache-control': 'no-store' } })
  }
}
