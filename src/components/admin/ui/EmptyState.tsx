// src/components/admin/ui/EmptyState.tsx
import { type ReactNode } from 'react'
import { cn } from '../../../lib/cn'
import { GlassCard } from './GlassCard'

interface EmptyStateProps {
  title: string
  description?: string
  action?: ReactNode
  icon?: ReactNode
  className?: string
  /** Skip GlassCard wrapper when nested inside another glass surface. */
  bare?: boolean
  /** Small inline row (icon + text) for use inside dashboard cards. */
  compact?: boolean
}

export function EmptyState({
  title,
  description,
  action,
  icon,
  className,
  bare = false,
  compact = false,
}: EmptyStateProps) {
  if (compact) {
    return (
      <div
        className={cn(
          'flex items-center gap-3 rounded-xl border border-dashed border-border-subtle px-4 py-3.5',
          className,
        )}
        role="status"
      >
        {icon ? (
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-text/5 text-secondary-text" aria-hidden>
            {icon}
          </span>
        ) : null}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-primary-text">{title}</p>
          {description ? <p className="text-xs text-secondary-text">{description}</p> : null}
        </div>
        {action}
      </div>
    )
  }

  const content = (
    <>
      {icon && (
        <div className="mb-1 text-secondary-text" aria-hidden>
          {icon}
        </div>
      )}
      <h3 className="text-base font-semibold text-primary-text">{title}</h3>
      {description && (
        <p className="max-w-md text-sm text-secondary-text">{description}</p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </>
  )

  if (bare) {
    return (
      <div
        className={cn(
          'flex flex-col items-center justify-center gap-3 px-6 py-12 text-center',
          className,
        )}
        role="status"
      >
        {content}
      </div>
    )
  }

  return (
    <GlassCard
      className={cn(
        'flex flex-col items-center justify-center gap-3 px-6 py-12 text-center',
        className,
      )}
      role="status"
    >
      {content}
    </GlassCard>
  )
}
