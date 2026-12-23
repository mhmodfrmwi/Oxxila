// src/components/admin/products/ProductsCatalogTable.tsx
import { ImageOff, Pencil, Play, TrendingDown, TrendingUp } from 'lucide-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { AdminProductRow } from '../../../types/adminProducts'
import {
  categoryBadgeTone,
  formatAdminProductPrice,
  formatPerformancePercent,
} from '../../../utils/adminProductsFormat'
import { cn } from '../../../lib/cn'
import { focusRingClasses } from '../../ui/interactionStyles'
import { DataTable, type DataTableColumn } from '../ui/DataTable'
import { StatusBadge } from '../ui/StatusBadge'
import { InventoryStatusCell } from './InventoryStatusCell'

interface ProductsCatalogTableProps {
  products: readonly AdminProductRow[]
  loading?: boolean
  emptyTitle: string
  emptyDescription?: string
  emptyAction?: ReactNode
  showingCount: number
  totalCount: number
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
  onEditProduct?: (productId: string) => void
  onEditVideos?: (productId: string) => void
  togglingBestSellerId?: string | null
  onToggleBestSeller?: (productId: string) => void
}

/** Best-seller switch — PATCH /products/:id/best-seller. */
function BestSellerSwitch({
  checked,
  label,
  disabled,
  onToggle,
}: {
  checked: boolean
  label: string
  disabled?: boolean
  onToggle?: () => void
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled}
      className={cn(
        'relative inline-flex h-5 w-9 shrink-0 rounded-full border transition-colors',
        checked
          ? 'border-accent/40 bg-accent'
          : 'border-primary-text/15 bg-primary-text/15',
        'disabled:pointer-events-none disabled:opacity-50',
        focusRingClasses,
      )}
      role="switch"
      aria-checked={checked}
      aria-busy={disabled || undefined}
      aria-label={label}
      title={label}
    >
      <span
        className={cn(
          'absolute top-0.5 start-0.5 size-4 rounded-full bg-white shadow transition-transform',
          checked && 'translate-x-4 rtl:-translate-x-4',
        )}
        aria-hidden
      />
    </button>
  )
}

function ProductThumbnail({ src, name }: { src: string | null; name: string }) {
  const [failed, setFailed] = useState(false)
  const showImage = Boolean(src) && !failed

  useEffect(() => {
    setFailed(false)
  }, [src])

  return (
    <div className="size-11 shrink-0 overflow-hidden rounded-xl border border-border-subtle bg-card p-0.5">
      {showImage ? (
        <img
          src={src!}
          alt=""
          className="size-full rounded-[0.56rem] object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <div
          className="flex size-full items-center justify-center rounded-[0.56rem] bg-card text-primary-text/25"
          aria-hidden
          title={name}
        >
          <ImageOff size={14} strokeWidth={1.5} />
        </div>
      )}
    </div>
  )
}

export function ProductsCatalogTable({
  products,
  loading = false,
  emptyTitle,
  emptyDescription,
  emptyAction,
  showingCount,
  totalCount,
  currentPage,
  totalPages,
  onPageChange,
  onEditProduct,
  onEditVideos,
  togglingBestSellerId = null,
  onToggleBestSeller,
}: ProductsCatalogTableProps) {
  const { t, i18n } = useTranslation()
  const locale = i18n.language

  const columns = useMemo<DataTableColumn<AdminProductRow>[]>(
    () => [
      {
        id: 'details',
        header: t('admin.products.columns.details'),
        cell: (row) => (
          <div className="flex min-w-[14rem] max-w-[22rem] items-center gap-3">
            <ProductThumbnail src={row.image} name={row.name} />
            <div className="min-w-0">
              <p
                className="truncate text-sm font-semibold text-primary-text"
                title={row.name}
              >
                {row.name}
              </p>
              {row.sku ? (
                <p className="mt-0.5 truncate text-xs text-secondary-text tabular-nums">
                  {t('admin.products.sku', { sku: row.sku })}
                </p>
              ) : null}
            </div>
          </div>
        ),
      },
      {
        id: 'category',
        header: t('admin.products.columns.category'),
        cell: (row) =>
          row.categoryName ? (
            <StatusBadge
              tone={categoryBadgeTone(row.categoryId)}
              className="max-w-[8rem] truncate"
              title={row.categoryName}
            >
              {row.categoryName}
            </StatusBadge>
          ) : (
            <span className="text-sm text-secondary-text" aria-label={t('admin.products.unavailable')}>
              —
            </span>
          ),
      },
      {
        id: 'inventory',
        header: t('admin.products.columns.inventory'),
        cell: (row) => (
          <InventoryStatusCell
            status={row.inventoryStatus}
            stock={row.stock}
            progress={row.inventoryProgress}
          />
        ),
      },
      {
        id: 'price',
        header: t('admin.products.columns.price'),
        cell: (row) => (
          <span className="text-sm font-semibold whitespace-nowrap tabular-nums text-primary-text">
            {formatAdminProductPrice(row.price, locale)}
          </span>
        ),
      },
      {
        id: 'bestSeller',
        header: t('admin.products.columns.bestSeller'),
        cell: (row) => {
          const busy = togglingBestSellerId === row.id
          return (
            <div className="flex items-center gap-2">
              <BestSellerSwitch
                checked={row.isBestSeller}
                disabled={busy || loading}
                label={
                  row.isBestSeller
                    ? t('admin.products.bestSeller.toggleOffAria', { name: row.name })
                    : t('admin.products.bestSeller.toggleOnAria', { name: row.name })
                }
                onToggle={() => onToggleBestSeller?.(row.id)}
              />
              <span className={cn('text-xs', row.isBestSeller ? 'font-medium text-accent' : 'text-secondary-text')}>
                {row.isBestSeller
                  ? t('admin.products.bestSeller.on')
                  : t('admin.products.bestSeller.off')}
              </span>
            </div>
          )
        },
      },
      {
        id: 'performance',
        header: t('admin.products.columns.performance'),
        cell: (row) => {
          const label = formatPerformancePercent(row.performancePercent, locale)
          if (label == null || row.performancePercent == null) {
            return (
              <span className="text-sm text-secondary-text">
                {t('admin.products.unavailable')}
              </span>
            )
          }
          const positive = row.performancePercent > 0
          const negative = row.performancePercent < 0
          return (
            <div
              className={cn(
                'inline-flex items-center gap-1.5 text-sm font-semibold tabular-nums',
                positive && 'text-support-success',
                negative && 'text-support-error',
                !positive && !negative && 'text-secondary-text',
              )}
            >
              <span>{label}</span>
              {positive ? (
                <TrendingUp size={14} aria-hidden />
              ) : negative ? (
                <TrendingDown size={14} aria-hidden />
              ) : null}
            </div>
          )
        },
      },
      {
        id: 'actions',
        header: t('admin.products.columns.actions'),
        headerClassName: 'text-end',
        className: 'text-end',
        cell: (row) => (
          <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            className={cn(
              'inline-flex h-8 min-w-8 items-center justify-center gap-1 rounded-lg px-2 text-xs font-semibold tabular-nums transition-colors',
              row.videoCount ? 'text-accent hover:bg-accent/10' : 'text-secondary-text hover:bg-primary-text/10 hover:text-primary-text',
              focusRingClasses,
            )}
            aria-label={t('admin.products.videosAria', { name: row.name, count: row.videoCount })}
            title={t('admin.products.formula.videos.heading')}
            onClick={() => onEditVideos?.(row.id)}
          >
            <Play size={14} aria-hidden />
            {row.videoCount || null}
          </button>
          <button
            type="button"
            className={cn(
              'inline-flex size-8 items-center justify-center rounded-lg text-secondary-text',
              'transition-colors hover:bg-primary-text/10 hover:text-primary-text',
              focusRingClasses,
            )}
            aria-label={t('admin.products.editAria', { name: row.name })}
            onClick={() => onEditProduct?.(row.id)}
          >
            <Pencil size={15} aria-hidden />
          </button>
          </div>
        ),
      },
    ],
    [loading, locale, onEditProduct, onEditVideos, onToggleBestSeller, t, togglingBestSellerId],
  )

  return (
    <DataTable
      columns={columns}
      rows={products}
      getRowId={(row) => row.id}
      loading={loading}
      emptyTitle={emptyTitle}
      emptyDescription={emptyDescription}
      emptyAction={emptyAction}
      aria-label={t('admin.products.tableAria')}
      className="rounded-[var(--admin-radius-xl)]"
      pagination={{
        page: currentPage,
        totalPages,
        onPageChange,
        summary: t('admin.products.showing', {
          showing: showingCount,
          total: totalCount,
        }),
      }}
    />
  )
}
