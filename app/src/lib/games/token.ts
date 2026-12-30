// a daily game's state signed into a token the player keeps; the server trusts nothing else it is sent
import crypto from 'node:crypto'

export function runTokens<Run extends { d: string; r: string; g: string[] }>(hmac: (text: string) => string, valid: (run: Run) => boolean) {
  const mac = (body: string) => hmac(body).slice(0, 32)
  return {
    sign(run: Run): string {
      const body = Buffer.from(JSON.stringify(run)).toString('base64url')
      return `${body}.${mac(body)}`
    },
    read(token: unknown): Run | null {
      if (typeof token !== 'string' || token.length > 4000) return null
      const [body, given] = token.split('.')
      if (!body || !given || !crypto.timingSafeEqual(Buffer.from(mac(body)), Buffer.from(given.padEnd(32).slice(0, 32)))) return null
      try {
        const run = JSON.parse(Buffer.from(body, 'base64url').toString()) as Run
        return typeof run.r === 'string' && Array.isArray(run.g) && valid(run) ? run : null
      } catch {
        return null
      }
    },
  }
}

export const randomRunId = () => crypto.randomBytes(9).toString('base64url')
