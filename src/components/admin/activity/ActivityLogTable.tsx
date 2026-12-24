// src/components/admin/activity/ActivityLogTable.tsx
import { useMemo, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { AdminActivityLogRow } from '../../../types/adminAudit'
import { formatAdminAuditDate } from '../../../utils/adminAuditFormat'
import { resolveActivityLogDisplayTab } from '../../../utils/adminActivityNavigation'
import { cn } from '../../../lib/cn'
import { focusRingClasses } from '../../ui/interactionStyles'
import { DataTable, type DataTableColumn } from '../ui/DataTable'
import { StatusBadge } from '../ui/StatusBadge'
import { ActivityLogResourceLink } from './ActivityLogResourceLink'
import { AdminPersonCell } from '../ui/AdminPersonCell'

interface ActivityLogTableProps {
  logs: readonly AdminActivityLogRow[]
  loading?: boolean
  emptyTitle: string
  emptyDescription?: string
  emptyAction?: ReactNode
  showingCount: number
  totalCount: number
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
}

export function ActivityLogTable({
  logs,
  loading = false,
  emptyTitle,
  emptyDescription,
  emptyAction,
  showingCount,
  totalCount,
  currentPage,
  totalPages,
  onPageChange,
}: ActivityLogTableProps) {
  const { t, i18n } = useTranslation()
  const locale = i18n.language

  const columns = useMemo<DataTableColumn<AdminActivityLogRow>[]>(
    () => [
      {
        id: 'when',
        header: t('admin.audit.table.when'),
        cell: (row) => (
          <span className="whitespace-nowrap text-xs text-primary-text/60">
            {formatAdminAuditDate(row.createdAt, locale)}
          </span>
        ),
      },
      {
        id: 'actor',
        header: t('admin.audit.table.actor'),
        cell: (row) => (
          <AdminPersonCell
            name={row.actorName}
            email={row.actorEmail}
            initials={row.actorInitials}
          />
        ),
      },
      {
        id: 'action',
        header: t('admin.audit.table.action'),
        cell: (row) => (
          <StatusBadge tone="neutral" className="">
            {t(`admin.audit.actions.${row.action}`, { defaultValue: row.action })}
          </StatusBadge>
        ),
      },
      {
        id: 'tab',
        header: t('admin.audit.table.module'),
        cell: (row) => (
          <span className="text-sm text-primary-text/70">
            {t(`admin.audit.tabs.${resolveActivityLogDisplayTab(row.tab)}`, {
              defaultValue: resolveActivityLogDisplayTab(row.tab),
            })}
          </span>
        ),
      },
      {
        id: 'resource',
        header: t('admin.audit.table.resource'),
        cell: (row) => (
          <ActivityLogResourceLink
            label={row.resourceLabel}
            href={row.href}
            subtitle={t(`admin.audit.resourceTypes.${row.resourceType}`, {
              defaultValue: row.resourceType,
            })}
          />
        ),
      },
      {
        id: 'changes',
        header: t('admin.audit.table.changes'),
        cell: (row) =>
          row.changes.length ? (
            <ul className="flex min-w-[14rem] flex-col gap-1 text-xs text-primary-text/70">
              {row.changes.map((c) => (
                <li key={c.field}>
                  <span className="text-primary-text/50">{t(`admin.audit.fields.${c.field}`, { defaultValue: c.field })}: </span>
                  <bdi>{c.from}</bdi> <span aria-hidden className="inline-block rtl:-scale-x-100">→</span> <b className="font-semibold text-primary-text"><bdi>{c.to}</bdi></b>
                </li>
              ))}
            </ul>
          ) : (
            <span className="text-primary-text/30">—</span>
          ),
      },
      {
        id: 'summary',
        header: t('admin.audit.table.summary'),
        cell: (row) =>
          row.href ? (
            <Link
              to={row.href}
              className={cn(
                'block min-w-[18rem] max-w-[42rem] text-sm leading-6 text-primary-text/70 transition-colors hover:text-accent',
                focusRingClasses,
              )}
            >
              {row.summary}
            </Link>
          ) : (
            <p className="min-w-[18rem] max-w-[42rem] text-sm leading-6 text-primary-text/70">{row.summary}</p>
          ),
      },
    ],
    [locale, t],
  )

  return (
    <DataTable
      columns={columns}
      rows={logs}
      getRowId={(row) => row.id}
      loading={loading}
      emptyTitle={emptyTitle}
      emptyDescription={emptyDescription}
      emptyAction={emptyAction}
      aria-label={t('admin.audit.tableAria')}
      className="rounded-[1.6rem]"
      pagination={{
        page: currentPage,
        totalPages,
        onPageChange,
        summary: t('admin.audit.showing', {
          showing: showingCount,
          total: totalCount,
        }),
      }}
    />
  )
}
