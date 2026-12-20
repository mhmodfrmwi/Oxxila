// src/components/admin/orders/OrdersCatalogTable.tsx
import { Truck } from 'lucide-react'
import { useMemo, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { AdminOrderRow } from '../../../types/adminOrders'
import {
  formatAdminOrderDate,
  formatAdminOrderMoney,
  orderStatusBadgeTone,
} from '../../../utils/adminOrdersFormat'
import { cn } from '../../../lib/cn'
import { focusRingClasses } from '../../ui/interactionStyles'
import { DataTable, type DataTableColumn } from '../ui/DataTable'
import { AdminPersonCell } from '../ui/AdminPersonCell'
import { StatusBadge } from '../ui/StatusBadge'
import { OrderRowActionsMenu } from './OrderRowActionsMenu'

interface OrdersCatalogTableProps {
  orders: readonly AdminOrderRow[]
  loading?: boolean
  emptyTitle: string
  emptyDescription?: string
  emptyAction?: ReactNode
  showingCount: number
  totalCount: number
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
  onOpenOrder?: (orderId: string) => void
  /** Opens the order drawer focused on the Assign panel. */
  onAssignOrder?: (orderId: string) => void
  onCancelOrder?: (order: AdminOrderRow) => void
  /** Orders with a return request awaiting review — shows a "Return requested" chip. */
  pendingReturnOrderIds?: ReadonlySet<string>
  onChangeStatus?: (order: AdminOrderRow) => void
}

function CustomerCell({
  name,
  email,
  initials,
}: {
  name: string
  email: string | null
  initials: string
}) {
  return <AdminPersonCell name={name} email={email} initials={initials} />
}

export function OrdersCatalogTable({
  orders,
  loading = false,
  emptyTitle,
  emptyDescription,
  emptyAction,
  showingCount,
  totalCount,
  currentPage,
  totalPages,
  onPageChange,
  onOpenOrder,
  onAssignOrder,
  onCancelOrder,
  onChangeStatus,
  pendingReturnOrderIds,
}: OrdersCatalogTableProps) {
  const { t, i18n } = useTranslation()
  const locale = i18n.language

  const columns = useMemo<DataTableColumn<AdminOrderRow>[]>(
    () => [
      {
        id: 'orderId',
        header: t('admin.orders.columns.orderId'),
        className: 'whitespace-nowrap',
        cell: (row) => (
          <span className="inline-flex items-center gap-2">
            <span className="text-sm font-semibold text-primary-text/90">
              {row.orderNumber}
            </span>
            {row.pr ? (
              <StatusBadge tone="info" title={row.pr.label}>
                {t('admin.orders.pr.badge')}
              </StatusBadge>
            ) : null}
          </span>
        ),
      },
      {
        id: 'date',
        header: t('admin.orders.columns.date'),
        className: 'whitespace-nowrap',
        cell: (row) => (
          <time
            dateTime={row.createdAt}
            className="text-sm text-primary-text/60"
          >
            {formatAdminOrderDate(row.createdAt, locale)}
          </time>
        ),
      },
      {
        id: 'customer',
        header: t('admin.orders.columns.customer'),
        cell: (row) => (
          <CustomerCell
            name={row.customerName}
            email={row.customerEmail}
            initials={row.customerInitials}
          />
        ),
      },
      {
        id: 'carrier',
        header: t('admin.orders.columns.carrier'),
        cell: (row) =>
          row.hasCommittedCarrier && row.carrierName ? (
            <span className="inline-flex items-center gap-1.5 text-sm text-primary-text/80">
              <Truck size={13} className="text-accent" aria-hidden />
              {row.carrierName}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onAssignOrder?.(row.id)}
              aria-label={t('admin.orders.carrierCell.assignAria', {
                id: row.orderNumber,
              })}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-[rgba(163,148,255,0.1)]',
                'px-3 py-1 text-xs font-semibold text-accent transition-colors hover:bg-[rgba(163,148,255,0.18)]',
                focusRingClasses,
              )}
            >
              {t('admin.orders.carrierCell.assign')}
            </button>
          ),
      },
      {
        id: 'tracking',
        header: t('admin.orders.columns.tracking'),
        cell: (row) => (
          <span className="truncate text-sm text-primary-text/60">
            {row.trackingLabel ?? t('admin.orders.carrierCell.unassigned')}
          </span>
        ),
      },
      {
        id: 'status',
        header: t('admin.orders.columns.orderStatus'),
        headerClassName: 'text-center',
        className: 'text-center',
        cell: (row) => (
          <div className="inline-flex flex-col items-center gap-1">
          <StatusBadge
            tone={orderStatusBadgeTone(row.orderStatus)}
            className={cn(
              'border border-current/20 text-[0.6875rem] font-bold tracking-[0.05em]',
              row.orderStatus === 'delivered' &&
                'shadow-[0_0_10px_0_rgba(52,211,153,0.1)]',
            )}
          >
            {t(`admin.orders.orderStatus.${row.orderStatus}`, {
              defaultValue: row.orderStatusLabel,
            })}
          </StatusBadge>
          {pendingReturnOrderIds?.has(row.id) ? (
            <StatusBadge
              tone="warning"
              className=""
            >
              {t('admin.orders.returnRequested')}
            </StatusBadge>
          ) : null}
          </div>
        ),
      },
      {
        id: 'total',
        header: t('admin.orders.columns.total'),
        headerClassName: 'text-end',
        className: 'text-end',
        cell: (row) => (
          <span
            className={cn(
              'text-base font-bold tabular-nums',
              row.totalPrice < 0 ? 'text-support-error' : 'text-accent',
            )}
          >
            {formatAdminOrderMoney(row.totalPrice, locale)}
          </span>
        ),
      },
      {
        id: 'action',
        header: t('admin.orders.columns.action'),
        headerClassName: 'text-center',
        className: 'text-center',
        cell: (row) => (
          <OrderRowActionsMenu
            order={row}
            onOpenOrder={(orderId) => onOpenOrder?.(orderId)}
            onCancelOrder={(order) => onCancelOrder?.(order)}
            onChangeStatus={(order) => onChangeStatus?.(order)}
          />
        ),
      },
    ],
    [locale, onOpenOrder, onAssignOrder, onCancelOrder, onChangeStatus, pendingReturnOrderIds, t],
  )

  return (
    <DataTable
      minWidth="64rem"
      columns={columns}
      rows={orders}
      getRowId={(row) => row.id}
      loading={loading}
      emptyTitle={emptyTitle}
      emptyDescription={emptyDescription}
      emptyAction={emptyAction}
      aria-label={t('admin.orders.tableAria')}
      className="rounded-[1.6rem]"
      onRowDoubleClick={
        onOpenOrder
          ? (row) => {
              onOpenOrder(row.id)
            }
          : undefined
      }
      pagination={{
        page: currentPage,
        totalPages,
        onPageChange,
        summary: t('admin.orders.showing', {
          showing: showingCount,
          total: totalCount,
        }),
      }}
    />
  )
}
