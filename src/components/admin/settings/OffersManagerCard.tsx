// src/components/admin/settings/OffersManagerCard.tsx
import { Pencil, Trash2 } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAdminOffers } from '../../../hooks/useAdminOffers'
import { useTopBarLinks } from '../../../hooks/useTopBarLinks'
import { TopBarChip } from '../top-bar/TopBarSwitch'
import type { OfferDrawerMode } from '../../../hooks/useOfferDrawer'
import { cn } from '../../../lib/cn'
import type { AdminOfferRow } from '../../../types/adminOffers'
import { AdminButton } from '../ui/AdminButton'
import { focusRingClasses } from '../../ui/interactionStyles'
import { DataTable, type DataTableColumn } from '../ui/DataTable'
import { EmptyState } from '../ui/EmptyState'
import { DeleteAllOffersDialog } from './DeleteAllOffersDialog'
import { DeleteOfferDialog } from './DeleteOfferDialog'
import { OfferDrawer } from './OfferDrawer'

/**
 * Offers Manager — list + create/edit drawer (Phase 7D).
 * Figma Settings Offers card; second "Start Time" column rendered as End Time.
 */
export function OffersManagerCard() {
  const { t } = useTranslation()
  const {
    offers,
    pagination,
    loading,
    error,
    page,
    deletingOfferId,
    deletingAll,
    setPage,
    reload,
    upsertOffer,
    deleteOffer,
    deleteAllOffers,
  } = useAdminOffers()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerMode, setDrawerMode] = useState<OfferDrawerMode>('create')
  const [editOfferId, setEditOfferId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AdminOfferRow | null>(null)
  const [deleteAllOpen, setDeleteAllOpen] = useState(false)
  const topBar = useTopBarLinks('offer')
  const [showInTopBar, setShowInTopBar] = useState(false)

  const openCreate = useCallback(() => {
    setDrawerMode('create')
    setEditOfferId(null)
    setShowInTopBar(false)
    setDrawerOpen(true)
  }, [])

  const openEdit = useCallback(
    (offerId: string) => {
      setDrawerMode('edit')
      setEditOfferId(offerId)
      setShowInTopBar(topBar.linked.has(offerId))
      setDrawerOpen(true)
    },
    [topBar.linked],
  )

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false)
    setEditOfferId(null)
  }, [])

  const openDelete = useCallback((offer: AdminOfferRow) => {
    setDeleteTarget(offer)
  }, [])

  const closeDelete = useCallback(() => {
    setDeleteTarget(null)
  }, [])

  const openDeleteAll = useCallback(() => {
    setDeleteAllOpen(true)
  }, [])

  const closeDeleteAll = useCallback(() => {
    setDeleteAllOpen(false)
  }, [])

  const handleSaved = useCallback(
    (offer: AdminOfferRow) => {
      upsertOffer(offer)
      reload()
      if (topBar.canLink && showInTopBar !== topBar.linked.has(offer.id)) void topBar.setShown(offer.id, showInTopBar)
    },
    [reload, showInTopBar, topBar, upsertOffer],
  )

  const columns = useMemo<DataTableColumn<AdminOfferRow>[]>(
    () => [
      {
        id: 'product',
        header: t('admin.settings.offers.columns.product'),
        cell: (row) => (
          <span className="flex flex-col items-start gap-1">
            <span className="text-sm font-bold tracking-[0.05em] text-primary-text/90">{row.productName}</span>
            {topBar.canLink ? (
              <TopBarChip shown={topBar.linked.has(row.id)} onToggle={() => void topBar.setShown(row.id, !topBar.linked.has(row.id))} />
            ) : null}
          </span>
        ),
      },
      {
        id: 'discount',
        header: t('admin.settings.offers.columns.discount'),
        headerClassName: 'text-center',
        className: 'text-center',
        cell: (row) => (
          <span className="text-sm font-semibold text-accent">
            {row.discountLabel}
          </span>
        ),
      },
      {
        id: 'amount',
        header: t('admin.settings.offers.columns.amount'),
        headerClassName: 'text-center',
        className: 'text-center',
        cell: (row) => (
          <span className="text-sm font-medium tabular-nums text-primary-text/90">
            {row.amountLabel}
          </span>
        ),
      },
      {
        id: 'startTime',
        header: t('admin.settings.offers.columns.startTime'),
        headerClassName: 'text-center',
        className: 'text-center',
        cell: (row) => (
          <span className="text-sm font-medium whitespace-nowrap text-primary-text/90">
            {row.startLabel}
          </span>
        ),
      },
      {
        id: 'endTime',
        header: t('admin.settings.offers.columns.endTime'),
        headerClassName: 'text-center',
        className: 'text-center',
        cell: (row) => (
          <span className="text-sm font-medium whitespace-nowrap text-primary-text/90">
            {row.endLabel}
          </span>
        ),
      },
      {
        id: 'action',
        header: t('admin.settings.offers.columns.action'),
        headerClassName: 'text-end',
        className: 'text-end',
        cell: (row) => (
          <div className="inline-flex items-center justify-end gap-1">
            <button
              type="button"
              onClick={() => openEdit(row.id)}
              className={cn(
                'inline-flex size-8 items-center justify-center rounded-lg text-primary-text/50',
                'transition-colors hover:bg-primary-text/10 hover:text-primary-text',
                focusRingClasses,
              )}
              aria-label={t('admin.settings.offers.editAria', {
                name: row.productName,
              })}
            >
              <Pencil size={13} aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => openDelete(row)}
              disabled={deletingOfferId === row.id}
              className={cn(
                'inline-flex size-8 items-center justify-center rounded-lg text-primary-text/50',
                'transition-colors hover:bg-support-error/10 hover:text-support-error',
                'disabled:pointer-events-none disabled:opacity-40',
                focusRingClasses,
              )}
              aria-label={t('admin.settings.offers.deleteAria', {
                name: row.productName,
              })}
            >
              <Trash2 size={13} aria-hidden />
            </button>
          </div>
        ),
      },
    ],
    [deletingOfferId, openDelete, openEdit, t, topBar],
  )

  const failed = Boolean(error) && !loading && offers.length === 0
  const staleError = Boolean(error) && offers.length > 0
  const currentPage = pagination?.currentPage ?? page
  const totalPages = Math.max(pagination?.numberOfPages ?? 1, 1)
  const totalOffers = pagination?.totalDocuments ?? offers.length
  const canDeleteAll = !loading && !deletingAll && totalOffers > 0

  if (failed) {
    return (
      <EmptyState
        title={t('admin.settings.offers.loadErrorTitle')}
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
        rows={offers}
        getRowId={(row) => row.id}
        loading={loading}
        emptyTitle={t('admin.settings.offers.emptyTitle')}
        emptyDescription={t('admin.settings.offers.emptyDescription')}
        emptyAction={
          <AdminButton type="button" variant="secondary" onClick={reload}>
            {t('admin.settings.retry')}
          </AdminButton>
        }
        aria-label={t('admin.settings.offers.aria')}
        className="rounded-[2rem]"
        toolbar={
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="admin-card-title">
              {t('admin.settings.offers.title')}
            </h3>
            <div className="flex flex-wrap items-center gap-2 sm:justify-end">
              <AdminButton
                type="button"
                variant="outline"
                size="sm"
                onClick={openDeleteAll}
                disabled={!canDeleteAll}
                className="border-support-error/35 text-support-error hover:bg-support-error/10"
              >
                {t('admin.settings.offers.deleteAll.action')}
              </AdminButton>
              <AdminButton type="button" size="sm" onClick={openCreate}>
                {t('admin.settings.offers.createOffer')}
              </AdminButton>
            </div>
          </div>
        }
      pagination={{
        page: currentPage,
        totalPages,
        onPageChange: setPage,
      }}
      />

      <OfferDrawer
        open={drawerOpen}
        mode={drawerMode}
        offerId={editOfferId}
        onClose={closeDrawer}
        onSaved={handleSaved}
        topBar={topBar.canLink ? { checked: showInTopBar, onChange: setShowInTopBar } : undefined}
      />

      <DeleteOfferDialog
        open={Boolean(deleteTarget)}
        offer={deleteTarget}
        submitting={deleteTarget != null && deletingOfferId === deleteTarget.id}
        onClose={closeDelete}
        onConfirm={deleteOffer}
      />

      <DeleteAllOffersDialog
        open={deleteAllOpen}
        submitting={deletingAll}
        offerCount={totalOffers}
        onClose={closeDeleteAll}
        onConfirm={deleteAllOffers}
      />
    </>
  )
}
