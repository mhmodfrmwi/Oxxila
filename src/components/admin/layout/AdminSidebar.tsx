// src/components/admin/layout/AdminSidebar.tsx
import { ChevronDown, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAdminNavBadges } from '../../../hooks/useAdminNavBadges'
import { useAdminPermissions } from '../../../hooks/useAdminPermissions'
import { cn } from '../../../lib/cn'
import { focusRingClasses } from '../../ui/interactionStyles'
import {
  type AdminNavItem,
  type AdminNavLeaf,
  filterAdminNavTree,
  findActiveNav,
  itemHref,
  itemLeaves,
} from '../config/adminNav'
import { ADMIN_PATH } from '../../../config/routes'
import { Logo } from '../../ui/Logo'
import { AdminBrandLogo } from './AdminBrandLogo'
import { AdminLogoutButton } from './AdminLogoutButton'

interface AdminSidebarProps {
  className?: string
  /** Desktop icon rail. Ignored in the mobile drawer. */
  collapsed?: boolean
  onToggleCollapsed?: () => void
  /** Called after any navigation (closes the mobile drawer). */
  onNavigate?: () => void
  /** Mobile drawer variant: always expanded, no rail toggle. */
  variant?: 'desktop' | 'drawer'
}

function CountBadge({ count, compact = false }: { count: number; compact?: boolean }) {
  const { t } = useTranslation()
  if (!count) return null
  return (
    <span
      className={cn(
        'rounded-full bg-accent text-center font-semibold tabular-nums text-on-emphasis',
        compact
          ? 'absolute -top-1 -end-1 min-w-4 px-1 text-[0.6875rem] leading-4'
          : 'ms-auto min-w-5 px-1.5 py-px text-[0.65rem]',
      )}
      aria-label={t('admin.nav.pendingBadgeAria', { count })}
    >
      {count > 99 ? '99+' : count}
    </span>
  )
}

function SubLink({
  leaf,
  active,
  badgeCount,
  onNavigate,
}: {
  leaf: AdminNavLeaf
  /** Only the closest match: a page under «browse» must not light «browse» and its own tab together. */
  active: boolean
  badgeCount: number
  onNavigate?: () => void
}) {
  const { t } = useTranslation()
  return (
    <Link
      to={leaf.to}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'admin-nav-sub flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors',
        focusRingClasses,
        active
          ? 'is-active bg-[var(--admin-nav-active-bg)] font-medium text-accent'
          : 'text-secondary-text hover:bg-[var(--admin-nav-hover-bg)] hover:text-primary-text',
      )}
    >
      <span className="admin-nav-sub-dot size-1.5 shrink-0 rounded-full" aria-hidden />
      <span className="min-w-0 truncate">{t(leaf.labelKey)}</span>
      <CountBadge count={badgeCount} />
    </Link>
  )
}

function ItemIcon({ item, active }: { item: AdminNavItem; active: boolean }) {
  const Icon = item.icon
  return (
    <span
      className={cn(
        'flex size-8 shrink-0 items-center justify-center rounded-[0.6rem] transition-colors',
        active
          ? 'bg-accent text-on-emphasis'
          : 'bg-[var(--admin-nav-tile-bg)] text-secondary-text group-hover:text-primary-text',
      )}
      aria-hidden
    >
      <Icon size={16} strokeWidth={1.8} />
    </span>
  )
}

/**
 * Admin sidebar — grouped sections, expandable parents with sub-tabs,
 * optional desktop icon rail with hover flyouts.
 */
export function AdminSidebar({
  className,
  collapsed = false,
  onToggleCollapsed,
  onNavigate,
  variant = 'desktop',
}: AdminSidebarProps) {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const { permissions, isSuperAdmin } = useAdminPermissions()
  const badgeFor = useAdminNavBadges()
  const rail = variant === 'desktop' && collapsed

  const groups = useMemo(
    () => filterAdminNavTree(permissions, isSuperAdmin),
    [permissions, isSuperAdmin],
  )
  const active = useMemo(() => findActiveNav(pathname, groups), [pathname, groups])
  const activeItemId = active?.item.id

  const [openIds, setOpenIds] = useState<Set<string>>(
    () => new Set(activeItemId ? [activeItemId] : []),
  )

  // Keep the section that holds the current page open as the route changes.
  useEffect(() => {
    if (!activeItemId) return
    setOpenIds((prev) => (prev.has(activeItemId) ? prev : new Set(prev).add(activeItemId)))
  }, [activeItemId])

  function toggle(id: string) {
    setOpenIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <aside
      className={cn(
        'admin-sidebar flex h-dvh shrink-0 flex-col border-e border-border-subtle bg-[var(--admin-sidebar-bg)]',
        variant === 'desktop' ? 'w-[var(--admin-sidebar-width)]' : 'w-[min(18rem,85vw)]',
        className,
      )}
      aria-label={t('admin.nav.ariaLabel')}
      data-rail={rail ? '' : undefined}
    >
      <div
        className={cn(
          'flex shrink-0 items-center gap-2 border-b border-border-subtle',
          rail ? 'flex-col justify-center gap-3 px-2 py-4' : 'justify-between px-5 py-5',
        )}
      >
        {rail ? <Logo variant="icon" linkTo={ADMIN_PATH} className="h-7 w-7" /> : <AdminBrandLogo />}
        {variant === 'desktop' && onToggleCollapsed ? (
          <button
            type="button"
            onClick={onToggleCollapsed}
            className={cn(
              'flex size-8 items-center justify-center rounded-lg text-secondary-text hover:bg-[var(--admin-nav-hover-bg)] hover:text-primary-text',
              focusRingClasses,
            )}
            aria-label={t(rail ? 'admin.nav.expandSidebar' : 'admin.nav.collapseSidebar')}
            aria-pressed={rail}
          >
            {rail ? (
              <PanelLeftOpen size={16} className="rtl:-scale-x-100" aria-hidden />
            ) : (
              <PanelLeftClose size={16} className="rtl:-scale-x-100" aria-hidden />
            )}
          </button>
        ) : null}
      </div>

      <nav
        className={cn(
          'flex min-h-0 flex-1 flex-col gap-1 py-3',
          rail ? 'items-center overflow-visible px-2' : 'overflow-y-auto px-3',
        )}
      >
        {groups.map((group) => (
          <div key={group.id} className="flex w-full flex-col gap-0.5">
            {group.labelKey ? (
              rail ? (
                <div className="mx-auto my-2 h-px w-6 bg-border-subtle" aria-hidden />
              ) : (
                <p className="px-2 pt-4 pb-1.5 text-[0.65rem] font-medium text-[var(--admin-nav-group-label)]">
                  {t(group.labelKey)}
                </p>
              )
            ) : null}

            {group.items.map((item) => {
              const isActive = item.id === activeItemId
              const leaves = itemLeaves(item)
              const hasChildren = Boolean(item.children && item.children.length > 0)
              const itemBadge = leaves.reduce((sum, l) => sum + badgeFor(l.badge), 0)
              const open = openIds.has(item.id)
              const subId = `admin-nav-sub-${item.id}`

              const rowClass = cn(
                'group relative flex w-full items-center gap-3 rounded-xl border text-start text-[0.8rem] transition-colors',
                focusRingClasses,
                rail ? 'justify-center p-1.5' : 'px-2 py-1.5',
                isActive
                  ? 'border-[var(--admin-nav-active-border)] bg-[var(--admin-nav-active-bg)] font-medium text-accent'
                  : 'border-transparent text-primary-text/85 hover:bg-[var(--admin-nav-hover-bg)]',
              )

              // Icon rail: icon links to the first sub-tab; children appear in a hover flyout.
              if (rail) {
                return (
                  <div key={item.id} className="group/rail relative">
                    <Link
                      to={itemHref(item)}
                      onClick={onNavigate}
                      className={rowClass}
                      aria-label={t(item.labelKey)}
                      aria-current={isActive ? 'page' : undefined}
                    >
                      <ItemIcon item={item} active={isActive} />
                      <CountBadge count={itemBadge} compact />
                    </Link>
                    <div className="admin-rail-flyout invisible absolute top-0 start-full z-40 ps-3 opacity-0 transition-opacity group-hover/rail:visible group-hover/rail:opacity-100 group-focus-within/rail:visible group-focus-within/rail:opacity-100">
                      <div className="flex min-w-44 flex-col gap-0.5 rounded-xl border border-border-subtle bg-[var(--admin-popover-bg)] p-1.5 shadow-xl">
                        <p className="px-3 py-1.5 text-xs font-medium text-primary-text">
                          {t(item.labelKey)}
                        </p>
                        {hasChildren
                          ? leaves.map((l) => (
                              <SubLink key={l.id} leaf={l} active={l.id === active?.leaf.id} badgeCount={badgeFor(l.badge)} onNavigate={onNavigate} />
                            ))
                          : null}
                      </div>
                    </div>
                  </div>
                )
              }

              if (!hasChildren && item.leaf) {
                return (
                  <NavLink
                    key={item.id}
                    to={item.leaf.to}
                    end={item.leaf.end}
                    onClick={onNavigate}
                    className={rowClass}
                  >
                    <ItemIcon item={item} active={isActive} />
                    <span className="min-w-0 flex-1 truncate">{t(item.labelKey)}</span>
                    <CountBadge count={itemBadge} />
                  </NavLink>
                )
              }

              return (
                <div key={item.id} className="flex flex-col">
                  <button
                    type="button"
                    className={rowClass}
                    aria-expanded={open}
                    aria-controls={subId}
                    onClick={() => toggle(item.id)}
                  >
                    <ItemIcon item={item} active={isActive} />
                    <span className="min-w-0 flex-1 truncate">{t(item.labelKey)}</span>
                    {!open ? <CountBadge count={itemBadge} /> : null}
                    <ChevronDown
                      size={14}
                      className={cn(
                        'shrink-0 text-secondary-text transition-transform duration-200',
                        open ? 'rotate-0' : '-rotate-90 rtl:rotate-90',
                      )}
                      aria-hidden
                    />
                  </button>
                  <div
                    id={subId}
                    className={cn(
                      'grid transition-[grid-template-rows] duration-200 ease-out',
                      open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
                    )}
                    inert={!open}
                  >
                    <div className="overflow-hidden">
                      <div className="ms-6 mt-0.5 mb-1 flex flex-col gap-0.5 border-s border-[var(--admin-nav-sub-line)] ps-2.5">
                        {leaves.map((l) => (
                          <SubLink key={l.id} leaf={l} active={l.id === active?.leaf.id} badgeCount={badgeFor(l.badge)} onNavigate={onNavigate} />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        ))}
      </nav>

      <div className={cn('shrink-0 border-t border-border-subtle', rail ? 'p-2' : 'p-3')}>
        <AdminLogoutButton compact={rail} iconOnly={rail} />
      </div>
    </aside>
  )
}
