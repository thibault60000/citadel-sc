// grading holds the CPU and a fleet page can ask for dozens of pictures at once, so a few run at a time
// and the same picture asked twice is made once
const MAX = 2
let running = 0
const waiting: (() => void)[] = []

export async function gated<T>(job: () => Promise<T>): Promise<T> {
  if (running < MAX) running += 1
  else await new Promise<void>((go) => waiting.push(go))
  try {
    return await job()
  } finally {
    // the slot passes straight to the next in line
    const next = waiting.shift()
    if (next) next()
    else running -= 1
  }
}

const pending = new Map<string, Promise<unknown>>()

export function once<T>(key: string, job: () => Promise<T>): Promise<T> {
  const known = pending.get(key) as Promise<T> | undefined
  if (known) return known
  const started = job().finally(() => pending.delete(key))
  pending.set(key, started)
  return started
}
