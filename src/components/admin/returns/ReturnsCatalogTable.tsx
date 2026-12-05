// src/components/admin/returns/ReturnsCatalogTable.tsx
import { useMemo, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { AdminReturnRow } from '../../../types/adminReturns'
import {
  formatAdminReturnMoney,
  returnStatusBadgeTone,
} from '../../../utils/adminReturnsFormat'
import { DataTable, type DataTableColumn } from '../ui/DataTable'
import { AdminPersonCell } from '../ui/AdminPersonCell'
import { StatusBadge } from '../ui/StatusBadge'

interface ReturnsCatalogTableProps {
  returns: readonly AdminReturnRow[]
  loading?: boolean
  emptyTitle: string
  emptyDescription?: string
  emptyAction?: ReactNode
  showingCount: number
  totalCount: number
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
  selectedReturnId: string | null
  onSelectReturn: (returnId: string) => void
}

function UserCell({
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

export function ReturnsCatalogTable({
  returns,
  loading = false,
  emptyTitle,
  emptyDescription,
  emptyAction,
  showingCount,
  totalCount,
  currentPage,
  totalPages,
  onPageChange,
  selectedReturnId,
  onSelectReturn,
}: ReturnsCatalogTableProps) {
  const { t, i18n } = useTranslation()
  const locale = i18n.language

  const columns = useMemo<DataTableColumn<AdminReturnRow>[]>(
    () => [
      {
        id: 'id',
        header: t('admin.returns.columns.id'),
        cell: (row) => (
          <span className="text-sm font-semibold text-primary-text/90">{row.shortId}</span>
        ),
      },
      {
        id: 'user',
        header: t('admin.returns.columns.user'),
        cell: (row) => (
          <UserCell
            name={row.userName}
            email={row.userEmail}
            initials={row.userInitials}
          />
        ),
      },
      {
        id: 'order',
        header: t('admin.returns.columns.order'),
        cell: (row) => (
          <span className="text-sm text-primary-text/70">
            {row.orderShortLabel ?? t('admin.returns.unknownOrder')}
          </span>
        ),
      },
      {
        id: 'amount',
        header: t('admin.returns.columns.amount'),
        headerClassName: 'text-end',
        className: 'text-end',
        cell: (row) => (
          <span className="text-base font-bold tabular-nums text-accent">
            {formatAdminReturnMoney(row.refundAmount, locale)}
          </span>
        ),
      },
      {
        id: 'status',
        header: t('admin.returns.columns.status'),
        headerClassName: 'text-center',
        className: 'text-center',
        cell: (row) => (
          <StatusBadge
            tone={returnStatusBadgeTone(row.refundStatus)}
            className=""
          >
            {t(`admin.returns.status.${row.refundStatus}`)}
          </StatusBadge>
        ),
      },
    ],
    [locale, t],
  )

  return (
    <DataTable
      columns={columns}
      rows={returns}
      getRowId={(row) => row.id}
      loading={loading}
      emptyTitle={emptyTitle}
      emptyDescription={emptyDescription}
      emptyAction={emptyAction}
      aria-label={t('admin.returns.tableAria')}
      className="rounded-[1.6rem]"
      selectedRowId={selectedReturnId}
      onRowClick={(row) => onSelectReturn(row.id)}
      pagination={{
        page: currentPage,
        totalPages,
        onPageChange,
        summary: t('admin.returns.showing', { showing: showingCount, total: totalCount }),
      }}
    />
  )
}
