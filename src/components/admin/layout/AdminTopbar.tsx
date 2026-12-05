// src/components/admin/layout/AdminTopbar.tsx
import {
  Bell,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Languages,
  LogOut,
  Menu,
  Moon,
  RotateCcw,
  Sun,
} from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { ADMIN_PATH, ADMIN_RETURNS_PATH, HOME_PATH, LOGIN_PATH } from '../../../config/routes'
import { useAuth } from '../../../context/AuthContext'
import type { AdminTheme } from '../../../hooks/useAdminChromePrefs'
import { useAdminPendingReturns } from '../../../hooks/useAdminPendingReturns'
import { cn } from '../../../lib/cn'
import type { ApiAdminReturn } from '../../../types/adminReturns'
import { formatCartPrice } from '../../../utils/formatProductPrice'
import { focusRingClasses } from '../../ui/interactionStyles'
import { Logo } from '../../ui/Logo'
import type { ActiveAdminNav } from '../config/adminNav'
import { AdminSubTabs } from './AdminSubTabs'

interface AdminTopbarProps {
  active: ActiveAdminNav | null
  theme: AdminTheme
  onToggleTheme: () => void
  onOpenMenu: () => void
  menuOpen: boolean
}

const iconButton = cn(
  'relative flex size-9 shrink-0 items-center justify-center rounded-xl border border-primary-text/10 bg-primary-text/5',
  'text-primary-text/60 transition-colors hover:bg-primary-text/10 hover:text-primary-text',
  focusRingClasses,
)

const menuPanel =
  'absolute end-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-primary-text/10 bg-[var(--admin-popover-bg)] shadow-2xl'

const menuRow = cn(
  'flex w-full items-center gap-3 px-4 py-2.5 text-start text-sm text-primary-text/80 transition-colors hover:bg-primary-text/5 hover:text-primary-text',
  focusRingClasses,
)

/** Closes a popover on outside click and Escape (returns focus to the trigger). */
function usePopover() {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      triggerRef.current?.focus()
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return { open, setOpen, rootRef, triggerRef }
}

function initials(name: string | undefined) {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'A'
  return parts
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('')
}

function returnCustomer(row: ApiAdminReturn) {
  if (row.user && typeof row.user === 'object') return row.user.name || row.user.email || ''
  return ''
}

/** Bell with the latest return requests waiting for review. */
function NotificationsMenu() {
  const { t, i18n } = useTranslation()
  const locale = i18n.resolvedLanguage ?? i18n.language
  const { count, items, allowed } = useAdminPendingReturns(5)
  const { open, setOpen, rootRef, triggerRef } = usePopover()
  const panelId = useId()
  if (!allowed) return null

  const dateFormat = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' })

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        className={iconButton}
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={t('admin.topbar.notificationsAria', { count })}
      >
        <Bell size={16} aria-hidden />
        {count > 0 ? (
          <span className="absolute -top-1 -end-1 min-w-4 rounded-full bg-accent px-1 text-center text-[0.625rem] leading-4 font-semibold text-on-emphasis tabular-nums ring-2 ring-[var(--background)]">
            {count > 9 ? '9+' : count}
          </span>
        ) : null}
      </button>

      {open ? (
        <div id={panelId} className={cn(menuPanel, 'w-[min(22rem,calc(100vw-2rem))]')}>
          <div className="flex items-center justify-between gap-3 border-b border-primary-text/10 px-4 py-3">
            <p className="text-sm font-semibold text-primary-text">{t('admin.topbar.notifications')}</p>
            {count > 0 ? (
              <span className="rounded-full bg-accent/20 px-2 py-0.5 text-[0.6875rem] font-semibold text-accent tabular-nums">
                {t('admin.topbar.pendingCount', { count })}
              </span>
            ) : null}
          </div>

          {items.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-primary-text/55">{t('admin.topbar.notificationsEmpty')}</p>
          ) : (
            <ul className="max-h-80 overflow-y-auto py-1">
              {items.map((row) => (
                <li key={row._id}>
                  <Link
                    to={`${ADMIN_RETURNS_PATH}?open=${row._id}`}
                    onClick={() => setOpen(false)}
                    className={cn(menuRow, 'items-start')}
                  >
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-[color-mix(in_srgb,var(--support-warning)_16%,transparent)] text-[var(--support-warning)]">
                      <RotateCcw size={14} aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-primary-text">
                        {t('admin.topbar.returnRequest', { name: returnCustomer(row) || '—' })}
                      </span>
                      <span className="block truncate text-xs text-primary-text/55">
                        {t(`admin.returns.reason.${row.reason}`, { defaultValue: row.reason })}
                        {' · '}
                        {formatCartPrice(row.refundAmount ?? 0, locale)}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs text-primary-text/45 tabular-nums">
                      {dateFormat.format(new Date(row.createdAt))}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <Link
            to={ADMIN_RETURNS_PATH}
            onClick={() => setOpen(false)}
            className={cn(
              'block border-t border-primary-text/10 px-4 py-2.5 text-center text-sm font-medium text-accent hover:bg-primary-text/5',
              focusRingClasses,
            )}
          >
            {t('admin.topbar.viewAllReturns')}
          </Link>
        </div>
      ) : null}
    </div>
  )
}

function MenuButton({ icon, children, onClick }: { icon: ReactNode; children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" className={menuRow} onClick={onClick}>
      <span className="text-primary-text/50" aria-hidden>
        {icon}
      </span>
      {children}
    </button>
  )
}

/** Avatar menu: who is signed in, theme / language, sign out. */
function UserMenu({ theme, onToggleTheme }: { theme: AdminTheme; onToggleTheme: () => void }) {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { open, setOpen, rootRef, triggerRef } = usePopover()
  const panelId = useId()
  const isArabic = (i18n.resolvedLanguage ?? i18n.language) === 'ar'
  const roleName = user?.adminRole?.name || t('admin.topbar.roleAdmin')

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={t('admin.topbar.accountMenu')}
        className={cn(
          'flex h-9 items-center gap-2 rounded-xl ps-1 pe-1 text-start transition-colors hover:bg-primary-text/5 sm:pe-2',
          focusRingClasses,
        )}
      >
        {user?.avatar ? (
          <img src={user.avatar} alt="" className="size-8 rounded-full object-cover" />
        ) : (
          <span className="flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-accent to-[#6d5dfc] text-xs font-semibold text-on-emphasis">
            {initials(user?.name)}
          </span>
        )}
        <span className="hidden min-w-0 flex-col leading-tight md:flex">
          <span className="max-w-[9rem] truncate text-sm font-medium text-primary-text">{user?.name}</span>
          <span className="max-w-[9rem] truncate text-[0.6875rem] text-primary-text/50">{roleName}</span>
        </span>
        <ChevronDown size={14} className="hidden text-primary-text/40 md:block" aria-hidden />
      </button>

      {open ? (
        <div id={panelId} className={cn(menuPanel, 'w-64')}>
          <div className="border-b border-primary-text/10 px-4 py-3">
            <p className="truncate text-sm font-semibold text-primary-text">{user?.name}</p>
            <p className="truncate text-xs text-primary-text/55" dir="ltr">
              {user?.email}
            </p>
            <span className="mt-2 inline-flex rounded-full bg-accent/15 px-2 py-0.5 text-[0.6875rem] font-medium text-accent">
              {roleName}
            </span>
          </div>
          <div className="py-1">
            <MenuButton
              icon={theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
              onClick={onToggleTheme}
            >
              {t(theme === 'dark' ? 'admin.nav.lightMode' : 'admin.nav.darkMode')}
            </MenuButton>
            <MenuButton icon={<Languages size={15} />} onClick={() => void i18n.changeLanguage(isArabic ? 'en' : 'ar')}>
              <span lang={isArabic ? 'en' : 'ar'}>{isArabic ? 'English' : 'العربية'}</span>
            </MenuButton>
            <a href={HOME_PATH} target="_blank" rel="noreferrer" className={menuRow} onClick={() => setOpen(false)}>
              <span className="text-primary-text/50" aria-hidden>
                <ExternalLink size={15} />
              </span>
              {t('admin.topbar.viewStore')}
            </a>
          </div>
          <div className="border-t border-primary-text/10 py-1">
            <MenuButton
              icon={<LogOut size={15} />}
              onClick={() => {
                setOpen(false)
                void logout().then(() => navigate(LOGIN_PATH))
              }}
            >
              {t('admin.topbar.logout')}
            </MenuButton>
          </div>
        </div>
      ) : null}
    </div>
  )
}

/**
 * Sticky two-row admin header.
 * Row 1: menu (mobile), section icon + breadcrumb, notifications, store link, language/theme, account.
 * Row 2: the current section's tabs.
 */
export function AdminTopbar({ active, theme, onToggleTheme, onOpenMenu, menuOpen }: AdminTopbarProps) {
  const { t, i18n } = useTranslation()
  const isArabic = (i18n.resolvedLanguage ?? i18n.language) === 'ar'
  const SectionIcon = active?.item.icon

  const crumbs = active
    ? [
        active.group.labelKey ? t(active.group.labelKey) : null,
        active.item.children && active.item.children.length > 1 ? t(active.item.labelKey) : null,
        t(active.leaf.labelKey),
      ]
        .filter((c): c is string => Boolean(c))
        // Drop repeats such as "Catalog › Catalog" when a group and its item share a name.
        .filter((c, index, all) => index === 0 || all[index - 1] !== c)
    : []

  const hasTabs = Boolean(active?.item.children && active.item.children.length > 1)

  return (
    <header className="sticky top-0 z-20 border-b border-primary-text/10 bg-[var(--admin-topbar-bg)] backdrop-blur-md">
      <div className="flex h-16 items-center gap-2 px-4 sm:gap-3 sm:px-[var(--admin-content-padding)]">
        <button
          type="button"
          className={cn(iconButton, 'lg:hidden')}
          onClick={onOpenMenu}
          aria-label={t('nav.openMenu')}
          aria-expanded={menuOpen}
          aria-controls="admin-mobile-drawer"
        >
          <Menu size={18} aria-hidden />
        </button>

        <div className="lg:hidden">
          <Logo linkTo={ADMIN_PATH} className="h-6 w-6" variant="icon" />
        </div>

        <nav aria-label={t('admin.nav.breadcrumb')} className="flex min-w-0 flex-1 items-center gap-3">
          {SectionIcon ? (
            <span className="hidden size-9 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent sm:flex">
              <SectionIcon size={17} aria-hidden />
            </span>
          ) : null}
          <ol className="flex min-w-0 items-center gap-1.5 text-sm text-primary-text/50">
            {crumbs.map((crumb, index) => {
              const last = index === crumbs.length - 1
              return (
                <li
                  key={`${crumb}-${index}`}
                  className={cn('flex min-w-0 items-center gap-1.5', !last && 'hidden md:flex')}
                >
                  <span
                    className={cn('truncate', last && 'font-semibold text-primary-text')}
                    aria-current={last ? 'page' : undefined}
                  >
                    {crumb}
                  </span>
                  {!last ? <ChevronRight size={14} className="shrink-0 opacity-60 rtl:-scale-x-100" aria-hidden /> : null}
                </li>
              )
            })}
          </ol>
        </nav>

        <NotificationsMenu />

        <a
          href={HOME_PATH}
          target="_blank"
          rel="noreferrer"
          className={cn(iconButton, 'hidden w-auto gap-1.5 px-3 text-xs font-medium sm:flex')}
        >
          <ExternalLink size={14} aria-hidden />
          <span className="hidden xl:inline">{t('admin.topbar.viewStore')}</span>
          <span className="sr-only xl:hidden">{t('admin.topbar.viewStore')}</span>
        </a>

        <div
          role="group"
          aria-label={t('admin.topbar.displayOptions')}
          className="hidden h-9 items-center rounded-xl border border-primary-text/10 bg-primary-text/5 p-0.5 sm:flex"
        >
          <button
            type="button"
            className={cn(
              'flex h-8 items-center gap-1.5 rounded-[0.6rem] px-2.5 text-xs font-medium text-primary-text/60 transition-colors hover:bg-primary-text/10 hover:text-primary-text',
              focusRingClasses,
            )}
            onClick={() => void i18n.changeLanguage(isArabic ? 'en' : 'ar')}
            aria-label={t('admin.nav.switchLanguage')}
            lang={isArabic ? 'en' : 'ar'}
          >
            <Languages size={14} aria-hidden />
            {isArabic ? 'EN' : 'ع'}
          </button>
          <span className="h-4 w-px bg-primary-text/10" aria-hidden />
          <button
            type="button"
            className={cn(
              'flex size-8 items-center justify-center rounded-[0.6rem] text-primary-text/60 transition-colors hover:bg-primary-text/10 hover:text-primary-text',
              focusRingClasses,
            )}
            onClick={onToggleTheme}
            aria-label={t(theme === 'dark' ? 'admin.nav.lightMode' : 'admin.nav.darkMode')}
          >
            {theme === 'dark' ? <Sun size={15} aria-hidden /> : <Moon size={15} aria-hidden />}
          </button>
        </div>

        <span className="hidden h-6 w-px bg-primary-text/10 sm:block" aria-hidden />

        <UserMenu theme={theme} onToggleTheme={onToggleTheme} />
      </div>

      {hasTabs && active ? <AdminSubTabs item={active.item} activeLeaf={active.leaf} /> : null}
    </header>
  )
}
