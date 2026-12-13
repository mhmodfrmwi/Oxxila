// src/components/admin/settings/CouponManagerCard.tsx
import { Lock, Pencil, Trash2 } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAdminCoupons } from '../../../hooks/useAdminCoupons'
import { useTopBarLinks } from '../../../hooks/useTopBarLinks'
import { TopBarChip } from '../top-bar/TopBarSwitch'
import type { CouponDrawerMode } from '../../../hooks/useCouponDrawer'
import { cn } from '../../../lib/cn'
import type { AdminCouponRow } from '../../../types/adminCoupons'
import { AdminButton } from '../ui/AdminButton'
import { focusRingClasses } from '../../ui/interactionStyles'
import { DataTable, type DataTableColumn } from '../ui/DataTable'
import { EmptyState } from '../ui/EmptyState'
import { StatusBadge } from '../ui/StatusBadge'
import { AdminTabs } from '../ui/AdminTabs'
import { CouponSourceBadge } from '../coupons/CouponSourceBadge'
import { COUPON_SOURCES, COUPON_SOURCE_META } from '../coupons/couponSourceMeta'
import type { AdminCouponSource } from '../../../types/adminCoupons'
import { CouponDrawer } from './CouponDrawer'
import { DeleteCouponDialog } from './DeleteCouponDialog'

/**
 * Coupon Manager — list + create/edit drawer (Phase 7C).
 * Figma Settings `937:21865` Coupon Manager card.
 */
export function CouponManagerCard() {
  const { t } = useTranslation()
  const {
    coupons,
    pagination,
    loading,
    error,
    page,
    source,
    setSource,
    sourceCounts,
    deletingCouponId,
    setPage,
    reload,
    upsertCoupon,
    deleteCoupon,
  } = useAdminCoupons()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerMode, setDrawerMode] = useState<CouponDrawerMode>('create')
  const [editCouponId, setEditCouponId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AdminCouponRow | null>(null)
  // Only store-wide (admin) coupons can be advertised; referral / reward codes are personal.
  const topBar = useTopBarLinks('coupon')
  const [showInTopBar, setShowInTopBar] = useState(false)

  const openCreate = useCallback(() => {
    setDrawerMode('create')
    setEditCouponId(null)
    setShowInTopBar(false)
    setDrawerOpen(true)
  }, [])

  const openEdit = useCallback(
    (couponId: string) => {
      setDrawerMode('edit')
      setEditCouponId(couponId)
      setShowInTopBar(topBar.linked.has(couponId))
      setDrawerOpen(true)
    },
    [topBar.linked],
  )

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false)
    setEditCouponId(null)
  }, [])

  const handleSaved = useCallback(
    (coupon: AdminCouponRow) => {
      upsertCoupon(coupon)
      if (drawerMode === 'create') {
        reload()
      }
      if (topBar.canLink && (coupon.source ?? 'admin') === 'admin' && showInTopBar !== topBar.linked.has(coupon.id)) {
        void topBar.setShown(coupon.id, showInTopBar)
      }
    },
    [drawerMode, reload, showInTopBar, topBar, upsertCoupon],
  )

  const openDelete = useCallback((coupon: AdminCouponRow) => {
    setDeleteTarget(coupon)
  }, [])

  const closeDelete = useCallback(() => {
    setDeleteTarget(null)
  }, [])

  const columns = useMemo<DataTableColumn<AdminCouponRow>[]>(
    () => [
      {
        id: 'code',
        header: t('admin.settings.coupons.columns.code'),
        cell: (row) => (
          <span className="flex flex-col items-start gap-1">
            <span dir="ltr" className="font-mono text-sm font-semibold tracking-[0.05em] text-primary-text/90">
              {row.code}
            </span>
            {topBar.canLink && (row.source ?? 'admin') === 'admin' ? (
              <TopBarChip shown={topBar.linked.has(row.id)} onToggle={() => void topBar.setShown(row.id, !topBar.linked.has(row.id))} />
            ) : null}
          </span>
        ),
      },
      {
        id: 'type',
        header: t('admin.coupons.typeColumn'),
        cell: (row) => (
          <div className="flex flex-col items-start gap-1">
            <CouponSourceBadge source={row.source} />
            {row.customerName ? (
              <span className="max-w-[12rem] truncate text-xs text-primary-text/55">{row.customerName}</span>
            ) : null}
          </div>
        ),
      },
      {
        id: 'discount',
        header: t('admin.settings.coupons.columns.discount'),
        cell: (row) => (
          <span className="text-sm font-semibold text-accent">
            {row.discountLabel}
          </span>
        ),
      },
      {
        id: 'usage',
        header: t('admin.settings.coupons.columns.usage'),
        cell: (row) => (
          <span className="text-sm font-medium tabular-nums text-primary-text/90">
            {row.usageLabel}
          </span>
        ),
      },
      {
        id: 'status',
        header: t('admin.settings.coupons.columns.status'),
        cell: (row) => (
          <StatusBadge
            tone={row.isActive ? 'success' : 'neutral'}
            className="px-2 py-0.5"
          >
            {row.isActive
              ? t('admin.settings.coupons.active')
              : t('admin.settings.coupons.inactive')}
          </StatusBadge>
        ),
      },
      {
        id: 'action',
        header: t('admin.settings.coupons.columns.action'),
        headerClassName: 'text-end',
        className: 'text-end',
        cell: (row) =>
          row.systemManaged ? (
            <span
              className="inline-flex items-center gap-1.5 text-xs text-primary-text/50"
              title={t('admin.coupons.systemManagedHint')}
            >
              <Lock size={12} aria-hidden />
              {t('admin.coupons.systemManaged')}
            </span>
          ) : (
          <div className="inline-flex items-center justify-end gap-1">
            <button
              type="button"
              onClick={() => openEdit(row.id)}
              className={cn(
                'inline-flex size-8 items-center justify-center rounded-lg text-primary-text/50',
                'transition-colors hover:bg-primary-text/10 hover:text-primary-text',
                focusRingClasses,
              )}
              aria-label={t('admin.settings.coupons.editAria', { code: row.code })}
            >
              <Pencil size={13} aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => openDelete(row)}
              disabled={deletingCouponId === row.id}
              className={cn(
                'inline-flex size-8 items-center justify-center rounded-lg text-primary-text/50',
                'transition-colors hover:bg-support-error/10 hover:text-support-error',
                'disabled:pointer-events-none disabled:opacity-40',
                focusRingClasses,
              )}
              aria-label={t('admin.settings.coupons.deleteAria', {
                code: row.code,
              })}
            >
              <Trash2 size={13} aria-hidden />
            </button>
          </div>
          ),
      },
    ],
    [deletingCouponId, openDelete, openEdit, t, topBar],
  )

  const failed = Boolean(error) && !loading && coupons.length === 0
  const staleError = Boolean(error) && coupons.length > 0
  const currentPage = pagination?.currentPage ?? page
  const totalPages = Math.max(pagination?.numberOfPages ?? 1, 1)

  if (failed) {
    return (
      <EmptyState
        title={t('admin.settings.coupons.loadErrorTitle')}
        description={error ?? t('admin.settings.loadErrorTitle')}
        className="rounded-[2rem]"
        action={
          <AdminButton type="button" variant="secondary" onClick={reload}>
            {t('admin.settings.retry')}
          </AdminButton>
        }
      />
    )
  }

  return (
    <>
      {staleError ? (
        <p
          className="mb-3 rounded-xl border border-support-error/30 bg-support-error/10 px-4 py-3 text-sm text-support-error"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      <DataTable
        columns={columns}
        rows={coupons}
        getRowId={(row) => row.id}
        loading={loading}
        emptyTitle={t('admin.settings.coupons.emptyTitle')}
        emptyDescription={t('admin.settings.coupons.emptyDescription')}
        emptyAction={
          <AdminButton type="button" variant="secondary" onClick={reload}>
            {t('admin.settings.retry')}
          </AdminButton>
        }
        aria-label={t('admin.settings.coupons.aria')}
        className="rounded-[2rem]"
        toolbar={
          <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="admin-card-title">
              {t('admin.settings.coupons.title')}
            </h3>
            <button
              type="button"
              onClick={openCreate}
              className={cn(
                'text-sm font-semibold text-accent',
                'transition-opacity hover:opacity-80',
                focusRingClasses,
              )}
            >
              {t('admin.settings.coupons.createCode')}
            </button>
          </div>
          <AdminTabs<AdminCouponSource | 'all'>
            aria-label={t('admin.coupons.sourceFilter')}
            value={source}
            onChange={setSource}
            items={[
              {
                value: 'all',
                label: t('admin.coupons.allTypes'),
                count: sourceCounts ? Object.values(sourceCounts).reduce((sum, n) => sum + (n ?? 0), 0) : null,
              },
              ...COUPON_SOURCES.map((value) => ({
                value,
                label: t(COUPON_SOURCE_META[value].labelKey),
                count: sourceCounts ? (sourceCounts[value] ?? 0) : null,
              })),
            ]}
          />
          </div>
        }
      pagination={{
        page: currentPage,
        totalPages,
        onPageChange: setPage,
      }}
      />

      <CouponDrawer
        open={drawerOpen}
        mode={drawerMode}
        couponId={editCouponId}
        onClose={closeDrawer}
        onSaved={handleSaved}
        topBar={
          topBar.canLink && (editCouponId == null || (coupons.find((c) => c.id === editCouponId)?.source ?? 'admin') === 'admin')
            ? { checked: showInTopBar, onChange: setShowInTopBar }
            : undefined
        }
      />

      <DeleteCouponDialog
        open={Boolean(deleteTarget)}
        coupon={deleteTarget}
        submitting={
          deleteTarget != null && deletingCouponId === deleteTarget.id
        }
        onClose={closeDelete}
        onConfirm={deleteCoupon}
      />
    </>
  )
}
