// src/components/admin/layout/AdminSubTabs.tsx
import { NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAdminNavBadges } from '../../../hooks/useAdminNavBadges'
import { cn } from '../../../lib/cn'
import { focusRingClasses } from '../../ui/interactionStyles'
import type { AdminNavItem, AdminNavLeaf } from '../config/adminNav'

interface AdminSubTabsProps {
  item: AdminNavItem
  activeLeaf: AdminNavLeaf
  className?: string
}

/** The same row for a section whose pages need a word of explanation: what each page is for, and what waits in it. */
function TabCards({ item, leaves, activeLeaf, className }: AdminSubTabsProps & { leaves: AdminNavLeaf[] }) {
  const { t } = useTranslation()
  const badgeFor = useAdminNavBadges()
  return (
    <nav aria-label={t(item.labelKey)} className={cn('admin-table-scroll flex gap-2 overflow-x-auto overflow-y-hidden px-4 py-2 [scrollbar-width:none]! [&::-webkit-scrollbar]:hidden! sm:px-[var(--admin-content-padding)]', className)}>
      {leaves.map((leaf) => {
        const count = badgeFor(leaf.badge)
        const on = leaf.id === activeLeaf.id
        const Icon = leaf.icon
        return (
          <NavLink
            key={leaf.id}
            to={leaf.to}
            end={leaf.end}
            aria-label={leaf.quiet ? t(leaf.labelKey) : undefined}
            title={leaf.quiet ? t(leaf.labelKey) : undefined}
            aria-current={on ? 'page' : undefined}
            className={cn(
              'flex shrink-0 items-center gap-2.5 rounded-xl border px-3 py-2 transition-colors',
              leaf.quiet ? 'justify-center' : 'lg:min-w-0 lg:flex-1',
              focusRingClasses,
              on ? 'border-accent/45 bg-accent/12 text-accent' : 'border-primary-text/10 text-primary-text hover:border-accent/35 hover:bg-accent/[0.05]',
            )}
          >
            {Icon ? <Icon size={18} strokeWidth={1.9} aria-hidden className={cn('shrink-0', !on && 'text-primary-text/60')} /> : null}
            {leaf.quiet ? null : (
              <span className="flex min-w-0 flex-col">
                <span className="flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap">
                  {t(leaf.labelKey)}
                  {count ? <span className={cn('rounded-full px-1.5 py-px text-[0.6875rem] font-semibold tabular-nums', on ? 'bg-accent text-on-emphasis' : 'bg-primary-text/10 text-primary-text/80')}>{count > 99 ? '99+' : count}</span> : null}
                </span>
                {leaf.hintKey ? <span className={cn('truncate text-xs max-sm:hidden', on ? 'text-accent' : 'text-primary-text/70')}>{t(leaf.hintKey)}</span> : null}
              </span>
            )}
          </NavLink>
        )
      })}
    </nav>
  )
}

/**
 * Section tabs for the current sidebar item, rendered as the second row of the top bar.
 * Figma underline style: the active tab sits on the header's bottom border.
 * Scrolls sideways on small screens.
 */
export function AdminSubTabs({ item, activeLeaf, className }: AdminSubTabsProps) {
  const { t } = useTranslation()
  const badgeFor = useAdminNavBadges()
  const leaves = item.children ?? []
  if (leaves.length < 2) return null

  if (leaves.some((l) => l.hintKey)) return <TabCards item={item} leaves={leaves} activeLeaf={activeLeaf} className={className} />

  return (
    <nav
      aria-label={t(item.labelKey)}
      className={cn(
        'admin-table-scroll flex gap-6 overflow-x-auto overflow-y-hidden px-4 sm:gap-8 sm:px-[var(--admin-content-padding)]',
        className,
      )}
    >
      {leaves.map((leaf) => {
        const count = badgeFor(leaf.badge)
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
