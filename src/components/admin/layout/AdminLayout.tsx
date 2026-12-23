// src/components/admin/layout/AdminLayout.tsx
import '@fontsource-variable/inter/wght.css'
import '@fontsource/playfair-display/400.css'
import { X } from 'lucide-react'
import type { CSSProperties } from 'react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAdminChromePrefs } from '../../../hooks/useAdminChromePrefs'
import { useAdminPermissions } from '../../../hooks/useAdminPermissions'
import { cn } from '../../../lib/cn'
import { rememberAdminPath } from '../../../utils/adminReturn'
import { focusRingClasses } from '../../ui/interactionStyles'
import { AdminPermissionGate } from '../AdminPermissionGate'
import { filterAdminNavTree, findActiveNav } from '../config/adminNav'
import { adminPageShellStyle, resolveAdminPageShell } from '../config/adminPageShell'
import { AdminSidebar } from './AdminSidebar'
import { UploadsPanel } from '../media/UploadsPanel'
import { AdminTopbar } from './AdminTopbar'

/**
 * Admin chrome.
 * ≥lg: fixed sidebar (full or icon rail). <lg: top bar + off-canvas drawer from the start edge.
 */
export function AdminLayout() {
  const { t } = useTranslation()
  const { pathname, search } = useLocation()
  const { permissions, isSuperAdmin } = useAdminPermissions()
  const { theme, toggleTheme, collapsed, toggleCollapsed } = useAdminChromePrefs()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const closeRef = useRef<HTMLButtonElement>(null)
  const shell = resolveAdminPageShell(pathname)

  const groups = useMemo(
    () => filterAdminNavTree(permissions, isSuperAdmin),
    [permissions, isSuperAdmin],
  )
  const active = useMemo(() => findActiveNav(pathname, groups), [pathname, groups])

  // Close the drawer on navigation.
  useEffect(() => setDrawerOpen(false), [pathname])
  useEffect(() => rememberAdminPath(`${pathname}${search}`), [pathname, search])

  useEffect(() => {
    if (!drawerOpen) return
    closeRef.current?.focus()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKey)
    }
  }, [drawerOpen])

  return (
    <div
      className="admin-shell flex min-h-dvh flex-col lg:block"
      data-admin-screen={shell.id}
      data-admin-theme={theme}
      data-sidebar={collapsed ? 'collapsed' : 'expanded'}
      style={adminPageShellStyle(shell) as CSSProperties}
    >
      <AdminSidebar
        className="fixed inset-y-0 start-0 z-30 hidden lg:flex"
        collapsed={collapsed}
        onToggleCollapsed={toggleCollapsed}
      />

      {/* Mobile / tablet drawer */}
      <div
        className={cn('fixed inset-0 z-40 lg:hidden', drawerOpen ? 'visible' : 'invisible')}
        aria-hidden={!drawerOpen}
        inert={!drawerOpen}
      >
        <div
          className={cn(
            'absolute inset-0 bg-[var(--admin-overlay)] transition-opacity duration-200',
            drawerOpen ? 'opacity-100' : 'opacity-0',
          )}
          onClick={() => setDrawerOpen(false)}
        />
        <div
          id="admin-mobile-drawer"
          role="dialog"
          aria-modal="true"
          aria-label={t('admin.nav.ariaLabel')}
          className={cn(
            'absolute inset-y-0 start-0 transition-transform duration-250 ease-out',
            drawerOpen ? 'translate-x-0' : '-translate-x-full rtl:translate-x-full',
          )}
        >
          {drawerOpen ? (
            <AdminSidebar variant="drawer" onNavigate={() => setDrawerOpen(false)} className="shadow-2xl" />
          ) : null}
          <button
            ref={closeRef}
            type="button"
            onClick={() => setDrawerOpen(false)}
            className={cn(
              'absolute top-5 end-3 flex size-8 items-center justify-center rounded-lg text-secondary-text hover:bg-[var(--admin-nav-hover-bg)] hover:text-primary-text',
              focusRingClasses,
            )}
            aria-label={t('nav.closeMenu')}
          >
            <X size={16} aria-hidden />
          </button>
        </div>
      </div>

      <div className="flex min-h-dvh min-w-0 flex-1 flex-col transition-[padding] duration-200 lg:ps-[var(--admin-sidebar-width)]">
        <AdminTopbar
          active={active}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenMenu={() => setDrawerOpen(true)}
          menuOpen={drawerOpen}
        />

        <main className="flex min-h-0 min-w-0 flex-1 flex-col px-4 py-5 sm:p-[var(--admin-content-padding)]">
          <div className="flex w-full min-w-0 flex-1 flex-col gap-[var(--admin-content-gap)]">
            <AdminPermissionGate>
              <Outlet />
            </AdminPermissionGate>
          </div>
        </main>
      </div>
      <UploadsPanel />
    </div>
  )
}
