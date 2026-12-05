// src/components/admin/ui/StatusBadge.tsx
import { type HTMLAttributes, type ReactNode } from 'react'
import { cn } from '../../../lib/cn'

export type StatusBadgeTone =
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'neutral'
  | 'accent'

interface StatusBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  children: ReactNode
  tone?: StatusBadgeTone
}

const toneClasses: Record<StatusBadgeTone, string> = {
  success: 'bg-support-success/10 text-support-success ring-support-success/20',
  warning: 'bg-support-warning/12 text-support-warning ring-support-warning/25',
  danger: 'bg-support-error/10 text-support-error ring-support-error/20',
  info: 'bg-support-info/12 text-support-info ring-support-info/25',
  neutral: 'bg-primary-text/[0.06] text-secondary-text ring-primary-text/10',
  accent: 'bg-accent/10 text-accent ring-accent/20',
}

/** Status pill: tone dot + label, readable size, sentence case. */
export function StatusBadge({
  children,
  tone = 'neutral',
  className,
  ...props
}: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1',
        'text-xs leading-none font-medium whitespace-nowrap ring-1 ring-inset',
        toneClasses[tone],
        className,
      )}
      {...props}
    >
      <span className="size-1.5 shrink-0 rounded-full bg-current" aria-hidden />
      <span className="min-w-0 truncate">{children}</span>
    </span>
  )
}
