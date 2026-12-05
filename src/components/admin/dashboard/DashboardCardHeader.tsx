// src/components/admin/dashboard/DashboardCardHeader.tsx
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '../../../lib/cn'
import { focusRingClasses } from '../../ui/interactionStyles'

interface DashboardCardHeaderProps {
  icon?: LucideIcon
  title: string
  subtitle?: string
  /** "View all" style link on the end edge. */
  link?: { to: string; label: string }
  actions?: ReactNode
  className?: string
}

/** Shared home-page card header: icon tile, title, subtitle, end action. */
export function DashboardCardHeader({
  icon: Icon,
  title,
  subtitle,
  link,
  actions,
  className,
}: DashboardCardHeaderProps) {
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-3', className)}>
      <div className="flex min-w-0 items-center gap-3">
        {Icon ? (
          <span
            className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent/12 text-accent"
            aria-hidden
          >
            <Icon size={17} strokeWidth={1.9} />
          </span>
        ) : null}
        <div className="min-w-0">
          <h2 className="truncate text-[0.95rem] leading-6 font-bold text-primary-text">{title}</h2>
          {subtitle ? <p className="text-xs text-secondary-text">{subtitle}</p> : null}
        </div>
      </div>
      {actions}
      {link ? (
        <Link
          to={link.to}
          className={cn(
            'shrink-0 rounded-full px-2.5 py-1 text-xs font-medium text-accent transition-colors hover:bg-accent/10',
            focusRingClasses,
          )}
        >
          {link.label}
        </Link>
      ) : null}
    </div>
  )
}
