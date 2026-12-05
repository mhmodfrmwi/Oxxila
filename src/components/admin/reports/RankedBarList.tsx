// src/components/admin/reports/RankedBarList.tsx
import type { ReactNode } from 'react'
import { cn } from '../../../lib/cn'

export interface RankedBarItem {
  id: string
  title: ReactNode
  subtitle?: ReactNode
  /** Drives the bar length. */
  value: number
  /** Shown on the end side. */
  valueLabel: ReactNode
}

interface RankedBarListProps {
  items: readonly RankedBarItem[]
  className?: string
  /** Bar colour (CSS colour). */
  color?: string
}

/** Leaderboard: rank, name, a bar relative to the leader, and the value. */
export function RankedBarList({ items, className, color = 'var(--accent)' }: RankedBarListProps) {
  const max = Math.max(...items.map((item) => item.value), 1)
  return (
    <ol className={cn('flex flex-col gap-4', className)}>
      {items.map((item, index) => (
        <li key={item.id} className="flex items-center gap-3">
          <span
            className={cn(
              'flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums',
              index === 0 ? 'bg-accent/20 text-accent' : 'bg-primary-text/[0.06] text-secondary-text',
            )}
          >
            {index + 1}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-3">
              <p className="min-w-0 truncate text-sm font-medium text-primary-text">{item.title}</p>
              <p className="shrink-0 text-sm font-semibold text-primary-text tabular-nums">{item.valueLabel}</p>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-primary-text/[0.06]" aria-hidden>
              <div
                className="h-full rounded-full"
                style={{ width: `${Math.max((item.value / max) * 100, 2)}%`, background: color }}
              />
            </div>
            {item.subtitle ? <p className="mt-1 truncate text-xs text-secondary-text">{item.subtitle}</p> : null}
          </div>
        </li>
      ))}
    </ol>
  )
}
