import fs from 'node:fs'
import { setup } from '@/lib/desktop/setup'

// used by the /companion buttons and the app's update notice; ?os=linux for the AppImage, else Windows
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const os = new URL(request.url).searchParams.get('os') === 'linux' ? 'linux' : 'windows'
  const s = setup(os)
  if (!s) return new Response('Not found', { status: 404, headers: { 'cache-control': 'no-store' } })
  // streamed, never held in memory; a blob stream stops cleanly when the download is cut (Readable.toWeb throws then)
  const body = (await fs.openAsBlob(s.file)).stream()
  return new Response(body, {
    headers: {
      'content-type': os === 'linux' ? 'application/vnd.appimage' : 'application/vnd.microsoft.portable-executable',
      'content-disposition': `attachment; filename="${s.name}"`,
      'content-length': String(s.size),
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex',
    },
  })
}
