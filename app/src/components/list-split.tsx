import type { ReactNode } from 'react'
import { WidePage } from './wide-switch'
import { WideFilters } from './wide-filters'

// on a wide screen (src/styles/wide.css) the filters sit in their own column beside the results;
// elsewhere both boxes are display: contents and the filters fold above the results
export function ListSplit({ side, children }: { side: ReactNode; children: ReactNode }) {
  return (
    <div className="lst">
      <WidePage />
      <div className="lst-side">
        {side}
        <WideFilters />
      </div>
      <div className="lst-main">{children}</div>
    </div>
  )
}
