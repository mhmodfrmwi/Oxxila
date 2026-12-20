// Ranked partners of a round (live ranking and a finished round's final ranking).
import { useMemo, useState } from 'react'
import { cn } from '../../../../lib/cn'
import type { ChMetric, ChRankRow } from '../../../../types/partnerAdmin'
import { PartnerLink } from '../hub/kit'
import { tierLabel, useDateFmt, usePT } from '../hub/hooks'
import { PartnerStatePill, ProgressBar } from './shared'
import { useChLabels } from './labels'

const MEDAL = ['bg-[#e0a100] text-white', 'bg-[#7d879c] text-white', 'bg-[#b9743f] text-white']

export function RankBadge({ rank }: { rank: number | null }) {
  if (!rank) return <span className="text-primary-text/35">–</span>
  return (
    <span className={cn('inline-flex size-7 items-center justify-center rounded-full text-xs font-bold tabular-nums', rank <= 3 ? MEDAL[rank - 1] : 'bg-primary-text/[0.07] text-primary-text/70')}>
      {rank}
    </span>
  )
}

export function TopThree({ rows, metric, levels }: { rows: ChRankRow[]; metric: ChMetric; levels: number }) {
  const { t, unit } = useChLabels()
  const { i18n } = usePT()
  if (rows.length === 0) return null
  return (
    <ol className="grid gap-3 sm:grid-cols-3" aria-label={t('ch.top3')}>
      {rows.slice(0, 3).map((r, i) => (
        <li key={r.partner} className="flex items-center gap-3 rounded-2xl border border-primary-text/10 bg-primary-text/[0.03] p-4">
          <RankBadge rank={r.rank ?? i + 1} />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <PartnerLink id={r.partner} name={r.name} className="truncate" />
            <span className="truncate text-xs text-primary-text/50">
              <span dir="ltr">{r.code}</span> · {tierLabel(r.tier as never, i18n.language)}
            </span>
          </div>
          <div className="flex flex-col items-end gap-1">
            <span className="text-sm font-bold tabular-nums text-primary-text">{unit(metric, r.value)}</span>
            <PartnerStatePill status={r.status} levelsReached={r.levelsReached} levels={levels} />
          </div>
        </li>
      ))}
    </ol>
  )
}

const STEP = [
  { h: 'h-28', cls: 'bg-[#f6d985] text-[#6b4a00]' },
  { h: 'h-20', cls: 'bg-[#d6dbe5] text-[#3d4658]' },
  { h: 'h-16', cls: 'bg-[#ecc4a0] text-[#6e3d17]' },
]
/** First place in the middle, second and third beside it. */
export function Podium({ rows, metric }: { rows: ChRankRow[]; metric: ChMetric }) {
  const { t, unit } = useChLabels()
  if (rows.length === 0) return null
  return (
    <ol className="flex items-end justify-center gap-2" aria-label={t('ch.top3')}>
      {rows.slice(0, 3).map((r, i) => (
        <li key={r.partner} className="flex min-w-0 max-w-32 flex-1 flex-col items-center gap-1.5 text-center" style={{ order: [1, 0, 2][i] }}>
          <RankBadge rank={r.rank ?? i + 1} />
          <PartnerLink id={r.partner} name={r.name} className="max-w-full truncate text-sm" />
          <span className={cn('flex w-full items-center justify-center rounded-t-2xl px-1 text-sm font-bold tabular-nums', STEP[i]!.h, STEP[i]!.cls)}>{unit(metric, r.value)}</span>
        </li>
      ))}
    </ol>
  )
}

export function RankTable({
  rows,
  metric,
  levels,
  showLast = true,
  pageSize = 15,
}: {
  rows: ChRankRow[]
  metric: ChMetric
  levels: number
  showLast?: boolean
  pageSize?: number
}) {
  const { t, unit } = useChLabels()
  const { i18n } = usePT()
  const fmtDate = useDateFmt()
  const [shown, setShown] = useState(pageSize)
  const visible = useMemo(() => rows.slice(0, shown), [rows, shown])
  const th = 'px-3 py-2.5 text-start text-xs font-medium text-primary-text/50'
  return (
    <div className="flex flex-col gap-3">
      <div className="admin-table-scroll relative overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-primary-text/10">
              <th className={cn(th, 'w-12')}>{t('ch.table.rank')}</th>
              <th className={th}>{t('ch.table.partner')}</th>
              <th className={cn(th, 'w-56')}>{t('ch.table.progress')}</th>
              <th className={th}>{t('ch.table.state')}</th>
              {showLast && <th className={th}>{t('ch.table.last')}</th>}
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => (
              <tr key={r.partner} className="border-b border-primary-text/[0.06] last:border-0">
                <td className="px-3 py-3"><RankBadge rank={r.rank} /></td>
                <td className="px-3 py-3">
                  <div className="flex min-w-0 flex-col">
                    <PartnerLink id={r.partner} name={r.name} />
                    <span className="text-xs text-primary-text/50">
                      <span dir="ltr">{r.code}</span> · {tierLabel(r.tier as never, i18n.language)}
                    </span>
                  </div>
                </td>
                <td className="px-3 py-3">
                  <div className="flex flex-col gap-1.5">
                    <span className="text-sm tabular-nums text-primary-text">
                      {unit(metric, r.value)}
                      <span className="text-primary-text/45"> {t('ch.table.ofGoal', { goal: metric === 'sales' ? unit(metric, r.goal) : r.goal })}</span>
                    </span>
                    <ProgressBar percent={r.percent} tone={r.status} />
                  </div>
                </td>
                <td className="px-3 py-3"><PartnerStatePill status={r.status} levelsReached={r.levelsReached} levels={levels} /></td>
                {showLast && <td className="px-3 py-3 text-xs text-primary-text/55">{r.lastAt ? fmtDate(r.lastAt, true) : '—'}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > shown && (
        <button type="button" className="self-center rounded-lg px-3 py-1.5 text-sm text-accent hover:underline" onClick={() => setShown(shown + pageSize)}>
          {t('ch.showMore', { count: rows.length - shown })}
        </button>
      )}
    </div>
  )
}
