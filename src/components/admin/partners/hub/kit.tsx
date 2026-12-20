// Small shared pieces for the admin partners-hub pages.
import { ArrowDownRight, ArrowUpRight, Loader2 } from 'lucide-react'
import { type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { GlassCard } from '../../ui/GlassCard'
import { adminPartnerPath } from '../../../../config/routes'
import { usePT } from './hooks'
import { cn } from '../../../../lib/cn'
import { focusRingClasses } from '../../../ui/interactionStyles'

/** Partner name that opens the partner page. */
export function PartnerLink({ id, name, className }: { id: string; name: string; className?: string }) {
  return (
    <Link
      to={adminPartnerPath(id)}
      onClick={(e) => e.stopPropagation()}
      className={cn('font-medium text-primary-text underline-offset-2 hover:text-accent hover:underline', focusRingClasses, className)}
    >
      {name}
    </Link>
  )
}

/** +22% / −5% pill. */
export function Delta({ percent, suffix }: { percent: number | null | undefined; suffix?: string }) {
  const { t } = usePT()
  if (percent === null || percent === undefined) return <span className="text-xs text-primary-text/45">{t('common.noCompare')}</span>
  const up = percent >= 0
  return (
    <span className={cn('inline-flex items-center gap-1 text-xs font-medium', up ? 'text-support-success' : 'text-support-error')}>
      {up ? <ArrowUpRight size={13} aria-hidden /> : <ArrowDownRight size={13} aria-hidden />}
      <span dir="ltr">{up ? '+' : ''}{Math.round(percent)}%</span>
      {suffix && <span className="font-normal text-primary-text/50">{suffix}</span>}
    </span>
  )
}

export function SectionCard({
  title,
  subtitle,
  actions,
  children,
  className,
}: {
  title?: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <GlassCard strong className={cn('flex flex-col gap-4 rounded-[var(--admin-radius-2xl)]', className)}>
      {(title || actions) && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <h2 className="text-base font-bold text-primary-text">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-primary-text/55">{subtitle}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </GlassCard>
  )
}

export function LoadingBlock({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center justify-center py-16 text-primary-text/50', className)} role="status">
      <Loader2 className="animate-spin" size={22} aria-hidden />
    </div>
  )
}

export function ErrorBlock({ onRetry }: { onRetry?: () => void }) {
  const { t } = usePT()
  return (
    <div className="flex flex-col items-center gap-3 py-12 text-center text-sm text-primary-text/60" role="alert">
      {t('common.loadFailed')}
      {onRetry && (
        <button type="button" onClick={onRetry} className={cn('rounded-lg px-3 py-1.5 text-accent hover:underline', focusRingClasses)}>
          {t('common.retry')}
        </button>
      )}
    </div>
  )
}

/** Small label/value pair. */
export function Fact({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="text-xs text-primary-text/50">{label}</span>
      <span className="min-w-0 break-words text-sm font-medium text-primary-text">{children}</span>
    </div>
  )
}

export function Pill({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'accent' | 'warning' | 'danger' | 'success' }) {
  const cls = {
    neutral: 'bg-primary-text/[0.07] text-primary-text/75',
    accent: 'bg-accent/12 text-accent',
    warning: 'bg-support-warning/12 text-support-warning',
    danger: 'bg-support-error/10 text-support-error',
    success: 'bg-support-success/10 text-support-success',
  }[tone]
  return <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', cls)}>{children}</span>
}

/** Pill-style switch between a few options (period, template, ...). */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  disabled,
}: {
  value: T
  onChange: (v: T) => void
  options: readonly { value: T; label: ReactNode }[]
  label: string
  disabled?: boolean
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-xl border border-primary-text/10 bg-primary-text/[0.04] p-0.5">
      {options.map((o) => {
        const on = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={disabled}
            onClick={() => onChange(o.value)}
            className={cn(
              'h-8 rounded-[10px] px-3 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
              focusRingClasses,
              on ? 'bg-accent text-on-emphasis shadow-sm' : 'text-primary-text/60 hover:text-primary-text',
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
