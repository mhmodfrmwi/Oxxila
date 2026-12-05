// src/components/admin/layout/AdminSubTabs.tsx
import { NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAdminPendingReturns } from '../../../hooks/useAdminPendingReturns'
import { cn } from '../../../lib/cn'
import { focusRingClasses } from '../../ui/interactionStyles'
import type { AdminNavItem, AdminNavLeaf } from '../config/adminNav'

interface AdminSubTabsProps {
  item: AdminNavItem
  activeLeaf: AdminNavLeaf
  className?: string
}

/**
 * Section tabs for the current sidebar item, rendered as the second row of the top bar.
 * Figma underline style: the active tab sits on the header's bottom border.
 * Scrolls sideways on small screens.
 */
export function AdminSubTabs({ item, activeLeaf, className }: AdminSubTabsProps) {
  const { t } = useTranslation()
  const { count: pendingReturns } = useAdminPendingReturns()
  const leaves = item.children ?? []
  if (leaves.length < 2) return null

  return (
    <nav
      aria-label={t(item.labelKey)}
      className={cn(
        'admin-table-scroll flex gap-6 overflow-x-auto overflow-y-hidden px-4 sm:gap-8 sm:px-[var(--admin-content-padding)]',
        className,
      )}
    >
      {leaves.map((leaf) => {
        const count = leaf.badge === 'pendingReturns' ? pendingReturns : 0
        const isActive = leaf.id === activeLeaf.id
        return (
          <NavLink
            key={leaf.id}
            to={leaf.to}
            end={leaf.end}
            className={cn(
              '-mb-px inline-flex h-11 shrink-0 items-center gap-2 border-b-2 text-sm font-medium whitespace-nowrap transition-colors',
              focusRingClasses,
              isActive
                ? 'border-accent text-accent'
                : 'border-transparent text-primary-text/50 hover:text-primary-text',
            )}
            aria-current={isActive ? 'page' : undefined}
          >
            {t(leaf.labelKey)}
            {count ? (
              <span
                className={cn(
                  'rounded-full px-1.5 py-px text-[0.6875rem] font-semibold tabular-nums',
                  isActive ? 'bg-accent/20 text-accent' : 'bg-primary-text/10 text-primary-text/70',
                )}
              >
                {count > 99 ? '99+' : count}
              </span>
            ) : null}
          </NavLink>
        )
      })}
    </nav>
  )
}
