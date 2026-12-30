'use client'

import Link from '@/components/link'
import { useMemo, useState, type MouseEvent } from 'react'
import { linesHref, nextSort, sortParam, sortRows, type TableSort } from '@/lib/table/sort'
import type { TableCell, TableColumn, TableRow } from '@/lib/table/types'
import { CompareToggle } from './compare-buttons'
import { Icon, type IconName } from './icon'
import { Pic } from './pic'
import { SizeBars } from './tags'
import { useT } from '@/i18n/client'
import '@/styles/data-table.css'

function Tag({ tag }: { tag: NonNullable<TableCell['tag']> }) {
  if (tag.bars) return <SizeBars n={tag.bars} />
  return (
    <span className="tag" style={{ '--tag': tag.color }}>
      {tag.icon ? <Icon name={tag.icon as IconName} size={12} /> : null}
      {tag.label}
    </span>
  )
}

// dense "lines" view of a listing, sortable by any column; the first column links to the page
// paged: sorted and cut on the server (see pageLines), headers are links and LinesMore adds rows;
// base is the page url with its filters, without order and n
export function DataTable({
  columns,
  rows,
  sort: initial,
  icon = 'i-hex',
  paged,
}: {
  columns: TableColumn[]
  rows: TableRow[]
  sort?: TableSort | null
  icon?: 'i-hex' | 'i-ship' | 'i-box' | 'i-chip' | 'i-target' | 'i-orbit' | 'i-bookmark'
  paged?: { base: string; n?: string }
}) {
  const t = useT()
  const [own, setSort] = useState<TableSort | null>(initial ?? null)
  const sort = paged ? (initial ?? null) : own
  // cells stay on one line; a cut text gets a tooltip only when actually cut
  const [tip, setTip] = useState<{ text: string; x: number; y: number } | null>(null)
  const hover = (e: MouseEvent) => {
    const el = (e.target as HTMLElement).closest('.dt-clip') as HTMLElement | null
    if (!el || el.scrollWidth <= el.clientWidth + 1) return setTip(null)
    const r = el.getBoundingClientRect()
    setTip({ text: el.textContent ?? '', x: r.left, y: r.bottom + 6 })
  }
  const sorted = useMemo(() => (paged ? rows : sortRows(rows, sort)), [rows, sort, paged])

  const click = (c: TableColumn) => setSort((s) => nextSort(s, c))

  return (
    <div className="dt-wrap" onMouseOver={hover} onMouseLeave={() => setTip(null)} onScroll={() => setTip(null)}>
      <table className="dt">
        <thead>
          <tr>
            {columns.map((c, i) => (
              <th
                key={c.key}
                className={`${c.numeric ? 'is-num' : ''}${c.minor ? ' is-minor' : ''}${c.wrap ? ' is-wrap' : ''}${i === 0 ? ' is-first' : ''}`}
                title={c.hint}
                aria-sort={sort?.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
              >
                {paged ? (
                  <Link href={linesHref(paged.base, sortParam(nextSort(sort, c)), paged.n)} scroll={false} prefetch={false}>
                    {c.label}
                    <i className={`dt-arrow${sort?.key === c.key ? ` is-${sort.dir}` : ''}`} aria-hidden="true" />
                  </Link>
                ) : (
                  <button type="button" onClick={() => click(c)}>
                    {c.label}
                    <i className={`dt-arrow${sort?.key === c.key ? ` is-${sort.dir}` : ''}`} aria-hidden="true" />
                  </button>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => (
            <tr key={r.key}>
              {columns.map((c, i) => {
                const cell = r.cells[c.key]
                const text = cell ? (cell.t ?? (cell.v == null ? '—' : String(cell.v))) : '—'
                const cls = `${c.numeric ? 'is-num' : ''}${c.minor ? ' is-minor' : ''}${c.wrap ? ' is-wrap' : ''}${cell?.tone ? ` is-${cell.tone}` : ''}${i === 0 ? ' is-first' : ''}`
                if (i === 0) {
                  const name = r.href ? (
                    <Link href={r.href} className="dt-name">
                      {r.thumb ? (
                        <span className="dt-thumb dt-thumb--tile">{r.thumb}</span>
                      ) : r.image !== undefined ? (
                        <span className="dt-thumb">
                          <Pic src={r.image} alt="" icon={icon} width={44} />
                        </span>
                      ) : null}
                      <span className="dt-clip">{text}</span>
                    </Link>
                  ) : (
                    <span className="dt-clip">{text}</span>
                  )
                  return (
                    <td key={c.key} className={cls}>
                      {r.compare ? (
                        <span className="dt-first">
                          {name}
                          <CompareToggle cref={r.compare} small icon />
                        </span>
                      ) : (
                        name
                      )}
                    </td>
                  )
                }
                return (
                  <td key={c.key} className={`${cls}${cell?.tag ? ' has-tag' : ''}`}>
                    {cell?.tag ? <Tag tag={cell.tag} /> : null}
                    {cell?.href ? (
                      <Link href={cell.href} className="dt-clip">
                        {text}
                      </Link>
                    ) : (
                      <span className="dt-clip">{text}</span>
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length ? <p className="muted dt-empty">{t('Aucun résultat.')}</p> : null}
      {tip ? (
        <span className="dt-tip" role="tooltip" style={{ left: Math.max(8, Math.min(tip.x, window.innerWidth - 328)), top: tip.y }}>
          {tip.text}
        </span>
      ) : null}
    </div>
  )
}
