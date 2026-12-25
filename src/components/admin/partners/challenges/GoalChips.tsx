import { Gift } from 'lucide-react'
import type { ChLevel, ChMetric } from '../../../../types/partnerAdmin'
import { useChLabels } from './labels'

/** What reaching each goal gives. */
export function GoalChips({ metric, levels }: { metric: ChMetric; levels: ChLevel[] }) {
  const { t, unit, reward } = useChLabels()
  return (
    <ul className="flex flex-wrap gap-2" aria-label={t('ch.modal.levels')}>
      {levels.map((l, i) => (
        <li key={i} className="inline-flex items-center gap-1.5 rounded-full bg-accent/10 px-3 py-1.5 text-xs font-medium text-accent">
          <Gift size={13} aria-hidden className="shrink-0" />
          {t('ch.live.goalReward', { goal: unit(metric, l.target), reward: reward(l) })}
        </li>
      ))}
    </ul>
  )
}
