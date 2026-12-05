// src/components/admin/settings/AdminRolesCard.tsx
import { Lock, LockOpen, Loader2, Plus, Shield } from 'lucide-react'
import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAdminUsers } from '../../../hooks/useAdminUsers'
import type { AdminUserDrawerMode } from '../../../hooks/useAdminUserDrawer'
import { useAdminPermissions } from '../../../hooks/useAdminPermissions'
import { cn } from '../../../lib/cn'
import type { AdminUserRow } from '../../../types/adminUsers'
import { AdminButton } from '../ui/AdminButton'
import { focusRingClasses } from '../../ui/interactionStyles'
import { EmptyState } from '../ui/EmptyState'
import { GlassCard } from '../ui/GlassCard'
import { Skeleton } from '../ui/Skeleton'
import { StatusBadge } from '../ui/StatusBadge'
import { AdminUserDrawer } from './AdminUserDrawer'

const AVATAR_COLORS = ['bg-[#314158]', 'bg-[#45556c]', 'bg-[#3d4f66]'] as const

function AdminRow({
  admin,
  index,
  locking,
  isSelf,
  canUpdate,
  isLastActiveSuperAdmin,
  onEdit,
  onToggleLock,
}: {
  admin: AdminUserRow
  index: number
  locking: boolean
  isSelf: boolean
  canUpdate: boolean
  isLastActiveSuperAdmin: boolean
  onEdit: (id: string) => void
  onToggleLock: (admin: AdminUserRow) => void
}) {
  const { t } = useTranslation()
  const lockDisabled =
    !canUpdate ||
    locking ||
    (isSelf && admin.active) ||
    (isLastActiveSuperAdmin && admin.active)

  return (
    <div className="flex items-center gap-4 rounded-2xl border border-primary-text/10 bg-card p-[10.4px]">
      <button
        type="button"
        onClick={() => (canUpdate ? onEdit(admin.id) : undefined)}
        disabled={!canUpdate}
        className={cn(
          'flex min-w-0 flex-1 items-center gap-4 text-start',
          focusRingClasses,
          'rounded-xl',
          !canUpdate && 'cursor-default',
        )}
      >
        <span
          className={cn(
            'inline-flex size-10 shrink-0 items-center justify-center rounded-full',
            'text-[0.6875rem] font-bold text-primary-text',
            AVATAR_COLORS[index % AVATAR_COLORS.length],
          )}
          aria-hidden
        >
          {admin.initials}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold leading-5 text-primary-text">
            {admin.name}
          </p>
          <p
            className={cn(
              'truncate text-[0.6875rem] leading-4',
              admin.active ? 'text-accent' : 'text-primary-text/30',
            )}
          >
            {admin.titleLabel}
          </p>
          <StatusBadge
            tone={admin.active ? 'success' : 'neutral'}
            className="mt-1 px-2 py-0.5"
          >
            {admin.active
              ? t('admin.settings.admins.active')
              : t('admin.settings.admins.disabled')}
          </StatusBadge>
        </div>
      </button>

      {canUpdate ? (
        <button
          type="button"
          disabled={lockDisabled}
          onClick={() => onToggleLock(admin)}
          className={cn(
            'inline-flex size-8 shrink-0 items-center justify-center rounded-lg',
            'text-primary-text/50 transition-colors hover:bg-primary-text/10 hover:text-primary-text',
            'disabled:cursor-not-allowed disabled:opacity-50',
            focusRingClasses,
          )}
          aria-label={
            isLastActiveSuperAdmin && admin.active
              ? t('admin.settings.admins.lastSuperAdminLock')
              : isSelf && admin.active
                ? 'You cannot lock your own account'
                : admin.active
                  ? t('admin.settings.admins.lockAria', { name: admin.name })
                  : t('admin.settings.admins.unlockAria', { name: admin.name })
          }
          title={
            isLastActiveSuperAdmin && admin.active
              ? t('admin.settings.admins.lastSuperAdminLock')
              : isSelf && admin.active
                ? 'You cannot lock your own account'
                : admin.active
                  ? t('admin.settings.admins.lock')
                  : t('admin.settings.admins.unlock')
          }
        >
          {locking ? (
            <Loader2 size={13} className="animate-spin" aria-hidden />
          ) : admin.active ? (
            <Lock size={13} aria-hidden />
          ) : (
            <LockOpen size={13} aria-hidden />
          )}
        </button>
      ) : null}
    </div>
  )
}

/**
 * Admin users — list + create/edit drawer + lock/unlock (Phase 7E).
 * Figma Settings `937:22011`. Lock/unlock maps to backend `active`.
 */
export function AdminRolesCard() {
  const { t } = useTranslation()
  const { can } = useAdminPermissions()
  const canCreate = can('roles', 'create')
  const canUpdate = can('roles', 'update')
  const {
    admins,
    loading,
    error,
    lockingId,
    currentUserId,
    reload,
    upsertAdmin,
    setActive,
  } = useAdminUsers()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerMode, setDrawerMode] = useState<AdminUserDrawerMode>('create')
  const [editAdminId, setEditAdminId] = useState<string | null>(null)

  const activeSuperAdminCount = admins.filter(
    (admin) => admin.isSuperAdmin && admin.active,
  ).length

  const openCreate = useCallback(() => {
    setDrawerMode('create')
    setEditAdminId(null)
    setDrawerOpen(true)
  }, [])

  const openEdit = useCallback((adminId: string) => {
    setDrawerMode('edit')
    setEditAdminId(adminId)
    setDrawerOpen(true)
  }, [])

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false)
    setEditAdminId(null)
  }, [])

  const handleSaved = useCallback(
    (admin: AdminUserRow) => {
      upsertAdmin(admin)
      if (drawerMode === 'create') {
        reload()
      }
    },
    [drawerMode, reload, upsertAdmin],
  )

  const handleToggleLock = useCallback(
    (admin: AdminUserRow) => {
      void setActive(admin.id, !admin.active)
    },
    [setActive],
  )

  const failed = Boolean(error) && !loading && admins.length === 0
  const staleError = Boolean(error) && admins.length > 0
  const empty = !loading && !error && admins.length === 0

  return (
    <>
      <GlassCard
        padding="lg"
        strong
        className="w-full rounded-[var(--admin-radius-2xl)]"
        aria-label={t('admin.settings.admins.aria')}
        aria-busy={loading || undefined}
      >
        <div className="mb-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Shield size={19} className="text-accent" aria-hidden />
            <h3 className="admin-card-title">
              {t('admin.settings.admins.title')}
            </h3>
          </div>
          {canCreate ? (
            <button
              type="button"
              onClick={openCreate}
              className={cn(
                'inline-flex size-8 items-center justify-center rounded-full',
                'bg-primary-text/10 text-primary-text transition-colors hover:bg-primary-text/15',
                focusRingClasses,
              )}
              aria-label={t('admin.settings.admins.addAria')}
            >
              <Plus size={13} aria-hidden />
            </button>
          ) : null}
        </div>

        {staleError ? (
          <p
            className="mb-4 rounded-xl border border-support-error/30 bg-support-error/10 px-4 py-3 text-sm text-support-error"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        {loading && admins.length === 0 ? (
          <div className="flex flex-col gap-4" aria-busy="true">
            <Skeleton className="h-[52.8px] w-full rounded-2xl" />
            <Skeleton className="h-[52.8px] w-full rounded-2xl" />
          </div>
        ) : null}

        {failed ? (
          <EmptyState
            bare
            className="py-8"
            title={t('admin.settings.admins.loadErrorTitle')}
            description={error ?? t('admin.settings.loadErrorTitle')}
            action={
              <AdminButton type="button" variant="secondary" onClick={reload}>
                {t('admin.settings.retry')}
              </AdminButton>
            }
          />
        ) : null}

        {empty ? (
          <EmptyState
            bare
            className="py-8"
            title={t('admin.settings.admins.emptyTitle')}
            description={t('admin.settings.admins.emptyDescription')}
            action={
              <AdminButton type="button" variant="secondary" onClick={reload}>
                {t('admin.settings.retry')}
              </AdminButton>
            }
          />
        ) : null}

        {admins.length > 0 ? (
          <div
            className={cn('flex flex-col gap-4', loading && 'opacity-60')}
          >
            {admins.map((admin, index) => (
              <AdminRow
                key={admin.id}
                admin={admin}
                index={index}
                locking={lockingId === admin.id}
                isSelf={Boolean(currentUserId && admin.id === currentUserId)}
                canUpdate={canUpdate}
                isLastActiveSuperAdmin={
                  admin.isSuperAdmin &&
                  admin.active &&
                  activeSuperAdminCount <= 1
                }
                onEdit={openEdit}
                onToggleLock={handleToggleLock}
              />
            ))}
          </div>
        ) : null}
      </GlassCard>

      {canCreate || canUpdate ? (
        <AdminUserDrawer
          open={drawerOpen}
          mode={drawerMode}
          adminId={editAdminId}
          isSelf={Boolean(
            editAdminId && currentUserId && editAdminId === currentUserId,
          )}
          onClose={closeDrawer}
          onSaved={handleSaved}
        />
      ) : null}
    </>
  )
}
