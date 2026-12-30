// makes stored html safe to inline by closing every opened tag and dropping stray closing tags
// (unbalanced html makes the browser rebuild the page differently from the server and breaks hydration)
const VOID = new Set(['br', 'img', 'hr'])

export function balance(html: string): string {
  const stack: string[] = []
  let out = ''
  let last = 0
  for (const m of html.matchAll(/<(\/?)([a-z][a-z0-9]*)\b[^>]*>/gi)) {
    out += html.slice(last, m.index)
    last = m.index + m[0].length
    const tag = m[2].toLowerCase()
    if (VOID.has(tag)) {
      out += m[0]
    } else if (!m[1]) {
      // a paragraph cannot hold blocks, so close it first as the browser would
      if (stack[stack.length - 1] === 'p' && /^(p|ul|ol|table|h\d|blockquote|pre|figure|details)$/.test(tag)) out += `</${stack.pop()}>`
      stack.push(tag)
      out += m[0]
    } else if (stack.includes(tag)) {
      while (stack.length) {
        const t = stack.pop() as string
        out += `</${t}>`
        if (t === tag) break
      }
    }
  }
  out += html.slice(last)
  while (stack.length) out += `</${stack.pop()}>`
  return out
}
