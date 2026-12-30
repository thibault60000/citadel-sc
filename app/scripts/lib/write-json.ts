// one value per line so data pull requests show which field moved; short plain lists ([1, 2, 4]) stay on one line
import fs from 'node:fs'

const SHORT_LIST = /\[\n\s+([^[\]{}]*?)\n\s*\]/g

export function writeJson(file: string, data: unknown) {
  const text = JSON.stringify(data, null, 2).replace(SHORT_LIST, (list, inner: string) => {
    const one = `[${inner.split(/,\n\s+/).join(', ')}]`
    return one.length <= 100 ? one : list
  })
  fs.writeFileSync(file, `${text}\n`)
}
