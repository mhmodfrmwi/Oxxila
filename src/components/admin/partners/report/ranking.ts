// The four ways the report orders partners. Someone with nothing to compare always comes last.
import type { PartnersReportRow } from '../../../../types/partner'

export type RankBy = 'sales' | 'profit' | 'content' | 'conversion'

/** Numbers to compare, the first one first; null = nothing to compare. */
const SCORE: Record<RankBy, (r: PartnersReportRow) => (number | null)[]> = {
  sales: (r) => [r.sales || null, r.orders],
  profit: (r) => [r.profit?.sales || r.profit?.paid ? r.profit.net : null, r.sales],
  content: (r) => [r.quality?.stars ?? null, r.quality?.engagement ?? null, r.quality?.posts || null],
  conversion: (r) => [r.visits?.conversion ?? null, r.visits?.visitors ?? null],
}

export const ranks = (r: PartnersReportRow, by: RankBy) => SCORE[by](r).some((n, i) => n != null && (by === 'content' || i === 0))

export function rankPartners(rows: readonly PartnersReportRow[], by: RankBy): PartnersReportRow[] {
  const score = SCORE[by]
  return [...rows].sort((a, b) => {
    const [x, y] = [score(a), score(b)]
    for (let i = 0; i < x.length; i += 1) {
      const diff = (y[i] ?? -Infinity) - (x[i] ?? -Infinity)
      if (diff) return Number.isNaN(diff) ? 0 : diff
    }
    return 0
  })
}
