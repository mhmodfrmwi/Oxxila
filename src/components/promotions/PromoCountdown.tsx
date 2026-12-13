// src/components/promotions/PromoCountdown.tsx
import { useTranslation } from 'react-i18next'
import { cn } from '../../lib/cn'
import { useCountdown } from '../promo-carousel/useCountdown'

interface PromoCountdownProps {
  endDate: string
  /** `chips` = boxed D/H/M/S (banner), `inline` = compact hh:mm:ss text (drawer). */
  variant?: 'chips' | 'inline'
  className?: string
}

/** Live countdown to a promotion's end. Always rendered LTR so the digits read in order. */
export function PromoCountdown({ endDate, variant = 'chips', className }: PromoCountdownProps) {
  const { t } = useTranslation()
  const { days, hours, minutes, seconds, isExpired } = useCountdown(endDate)
  const pad = (value: number) => String(value).padStart(2, '0')

  if (variant === 'inline') {
    // Days and clock as separate flex items: in Arabic, "3 يوم" next to the digits would
    // otherwise be reordered by the bidi algorithm ("304:58:35 يوم").
    return (
      <time role="timer" dateTime={endDate} className={cn('inline-flex items-center gap-1', className)}>
        {!isExpired && days > 0 ? <span>{t('topBar.days', { count: days })}</span> : null}
        <span dir="ltr" className="font-mono tabular-nums">
          {isExpired ? '00:00:00' : `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`}
        </span>
      </time>
    )
  }

  const parts = [
    ...(days > 0 ? [{ key: 'd', value: days }] : []),
    { key: 'h', value: hours },
    { key: 'm', value: minutes },
    { key: 's', value: seconds },
  ]

  return (
    <time
      dir="ltr"
      role="timer"
      dateTime={endDate}
      aria-label={t('promotions.endsIn')}
      className={cn('inline-flex items-center gap-1', className)}
    >
      {parts.map((part, index) => (
        <span key={part.key} className="inline-flex items-center gap-1">
          {index > 0 && <span aria-hidden className="opacity-60">:</span>}
          <span className="inline-flex min-w-9 flex-col items-center rounded-lg bg-white/15 px-1.5 py-0.5 leading-none">
            <span className="font-mono text-sm font-semibold tabular-nums">
              {isExpired ? '00' : pad(part.value)}
            </span>
            <span className="mt-0.5 text-[9px] uppercase opacity-75">{t(`promotions.unit.${part.key}`)}</span>
          </span>
        </span>
      ))}
    </time>
  )
}
