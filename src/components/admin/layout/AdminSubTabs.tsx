// src/components/admin/layout/AdminSubTabs.tsx
import { useEffect, useRef } from 'react'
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
  const row = useRef<HTMLElement>(null)
  // On a phone the open tab may be past the edge. In braces: new browsers answer a scroll with a promise, and React
  // would call whatever an effect returns when the tab changes.
  useEffect(() => {
    row.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [activeLeaf.id])
  return (
    <nav ref={row} aria-label={t(item.labelKey)} className={cn('admin-table-scroll flex items-center gap-1 overflow-x-auto overflow-y-hidden px-4 py-2 [scrollbar-width:none]! [&::-webkit-scrollbar]:hidden! sm:px-[var(--admin-content-padding)]', className)}>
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
              'group flex shrink-0 items-center gap-2.5 rounded-2xl text-primary-text transition-colors',
              leaf.quiet ? 'ms-auto p-1.5' : 'py-1.5 ps-1.5 pe-4',
              focusRingClasses,
              on ? 'bg-accent/12' : 'hover:bg-primary-text/[0.05]',
            )}
          >
            {Icon ? (
              <span className={cn('grid size-9 shrink-0 place-items-center rounded-xl transition-colors', on ? 'bg-accent text-on-emphasis' : 'bg-primary-text/[0.06] text-primary-text/70 group-hover:text-primary-text')}>
                <Icon size={17} strokeWidth={1.9} aria-hidden />
              </span>
            ) : null}
            {leaf.quiet ? null : (
              <span className="flex flex-col">
                <span className={cn('flex items-center gap-1.5 text-sm whitespace-nowrap', on ? 'font-bold' : 'font-medium')}>
                  {t(leaf.labelKey)}
                  {count ? <span className="rounded-full bg-accent/15 px-1.5 py-px text-[0.6875rem] font-semibold text-accent tabular-nums">{count > 99 ? '99+' : count}</span> : null}
                </span>
                {leaf.hintKey ? <span className="text-xs whitespace-nowrap text-primary-text/65 max-sm:hidden">{t(leaf.hintKey)}</span> : null}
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
