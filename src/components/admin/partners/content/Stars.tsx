// The team's rating of a video, one to five stars. Picking the same star again takes the rating away.
import { Star } from 'lucide-react'
import { cn } from '../../../../lib/cn'
import { focusRingClasses } from '../../../ui/interactionStyles'
import { useCT } from './helpers'

export function Stars({ value, disabled, onChange }: { value: number | null; disabled?: boolean; onChange?: (stars: number | null) => void }) {
  const { t } = useCT()
  const stars = [1, 2, 3, 4, 5]
  const icon = (n: number) => <Star size={19} strokeWidth={1.8} aria-hidden className={n <= (value ?? 0) ? 'fill-support-warning text-support-warning' : 'text-primary-text/45'} />
  if (!onChange) return <span role="img" aria-label={value ? t('content.stars.of', { n: value }) : t('content.stars.none')} className="inline-flex gap-0.5">{stars.map((n) => <span key={n}>{icon(n)}</span>)}</span>
  return (
    <span role="group" aria-label={t('content.stars.label')} className="inline-flex">
      {stars.map((n) => (
        <button key={n} type="button" disabled={disabled} aria-pressed={value === n} aria-label={t('content.stars.of', { n })} onClick={() => onChange(value === n ? null : n)} className={cn('flex size-8 items-center justify-center rounded-lg transition-colors hover:bg-primary-text/[0.06] disabled:opacity-50', focusRingClasses)}>
          {icon(n)}
        </button>
      ))}
    </span>
  )
}
