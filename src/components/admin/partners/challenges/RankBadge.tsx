import { cn } from '../../../../lib/cn'

const MEDAL = ['bg-[#e0a100] text-white', 'bg-[#7d879c] text-white', 'bg-[#b9743f] text-white']

/** A partner's place in a round, the first three in gold, silver and bronze. */
export function RankBadge({ rank }: { rank: number | null }) {
  if (!rank) return <span className="text-primary-text/35">–</span>
  return (
    <span className={cn('inline-flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums', rank <= 3 ? MEDAL[rank - 1] : 'bg-primary-text/[0.07] text-primary-text/70')}>
      {rank}
    </span>
  )
}
