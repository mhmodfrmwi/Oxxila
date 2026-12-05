// src/components/admin/ui/StatCard.tsx
import { type ReactNode } from 'react'
import { cn } from '../../../lib/cn'
import { GlassCard } from './GlassCard'

export type StatTrendTone = 'positive' | 'negative' | 'neutral'

interface StatCardProps {
  label: string
  value: ReactNode
  trend?: ReactNode
  trendTone?: StatTrendTone
  className?: string
  /** Customers KPIs use blur 12 in Figma; Dashboard KPIs use blur 6. */
  strong?: boolean
  /** Small icon tile shown before the label. */
  icon?: ReactNode
  /** Footer visual such as a sparkline. */
  sparkline?: ReactNode
  /** Extra line under the value (e.g. "12 active carts"). */
  hint?: ReactNode
}

const trendToneClasses: Record<StatTrendTone, string> = {
  positive: 'bg-support-success/10 text-support-success',
  negative: 'bg-support-error/10 text-support-error',
  neutral: 'bg-card text-secondary-text',
}

export function StatCard({
  label,
  value,
  trend,
  trendTone = 'neutral',
  className,
  strong = false,
  icon,
  sparkline,
  hint,
}: StatCardProps) {
  return (
    <GlassCard
      padding="none"
      strong={strong}
      className={cn(
        'flex min-h-[var(--admin-kpi-min-height)] min-w-0 flex-col gap-2 overflow-hidden p-3.5 sm:p-[var(--admin-card-pad-md)]',
        className,
      )}
    >
      <div className="flex items-center gap-2.5">
        {icon ? (
          <span
            className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent/12 text-accent"
            aria-hidden
          >
            {icon}
          </span>
        ) : null}
        <p className="admin-label min-w-0 truncate">{label}</p>
      </div>
      <p className="truncate text-xl font-bold tabular-nums text-primary-text sm:text-2xl">{value}</p>
      {hint ? <p className="-mt-1 truncate text-xs text-secondary-text">{hint}</p> : null}
      {trend != null && (
        <div>
          <span
            className={cn(
              'inline-flex rounded-full px-2 py-0.5 text-xs font-medium',
              trendToneClasses[trendTone],
            )}
          >
            {trend}
          </span>
        </div>
      )}
      {sparkline ? <div className="mt-auto pt-1">{sparkline}</div> : null}
    </GlassCard>
  )
}
