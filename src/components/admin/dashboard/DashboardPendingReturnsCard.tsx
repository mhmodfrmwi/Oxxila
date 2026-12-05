// src/components/admin/dashboard/DashboardPendingReturnsCard.tsx
import { RotateCcw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { ADMIN_RETURNS_PATH } from '../../../config/routes'
import { useAdminPendingReturns } from '../../../hooks/useAdminPendingReturns'
import { formatRelativeTime } from '../../../utils/adminDashboardFormat'
import {
  formatAdminReturnMoney,
  mapApiReturnToRow,
} from '../../../utils/adminReturnsFormat'
import { EmptyState } from '../ui/EmptyState'
import { GlassCard } from '../ui/GlassCard'
import { Skeleton } from '../ui/Skeleton'

const PREVIEW_LIMIT = 5

/** Overview card: return requests waiting for review. Hidden without `returns.read`. */
export function DashboardPendingReturnsCard() {
  const { t, i18n } = useTranslation()
  const locale = i18n.language
  const { count, items, loading, allowed } = useAdminPendingReturns(PREVIEW_LIMIT)

  if (!allowed) return null

  const rows = items.map(mapApiReturnToRow)

  return (
    <GlassCard strong className="flex min-w-0 flex-1 flex-col gap-6 rounded-[var(--admin-radius-2xl)]">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-accent/15 text-accent">
            <RotateCcw size={18} aria-hidden />
          </span>
          <div>
            <h2 className="text-[14.4px] leading-7 font-bold text-primary-text">
              {t('admin.dashboard.pendingReturns.title')}
            </h2>
            <p className="text-xs text-secondary-text">
              {loading
                ? '…'
                : t('admin.dashboard.pendingReturns.count', { count })}
            </p>
          </div>
        </div>
        <Link
          to={ADMIN_RETURNS_PATH}
          className="text-xs text-accent hover:text-accent-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
        >
          {t('admin.dashboard.viewAll')}
        </Link>
      </div>

      {loading ? (
        <div className="space-y-4" aria-hidden>
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-3 w-32" />
              </div>
              <Skeleton className="h-4 w-14" />
            </div>
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          title={t('admin.dashboard.pendingReturns.emptyTitle')}
          description={t('admin.dashboard.pendingReturns.emptyDescription')}
        />
      ) : (
        <ul className="space-y-4">
          {rows.map((row) => (
            <li key={row.id}>
              <Link
                to={`${ADMIN_RETURNS_PATH}?open=${encodeURIComponent(row.id)}`}
                className="flex items-center justify-between gap-3 rounded-xl border-b border-border-subtle/50 pb-4 transition-colors last:border-b-0 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-primary-text">
                    {row.shortId}
                    {row.orderShortLabel ? (
                      <span className="ms-2 text-xs font-normal text-secondary-text">
                        {row.orderShortLabel}
                      </span>
                    ) : null}
                  </p>
                  <p className="truncate text-xs text-secondary-text">
                    <span className="text-primary-text/80">{row.userName}</span>
                    <span aria-hidden> · </span>
                    <time dateTime={row.createdAt}>{formatRelativeTime(row.createdAt, locale)}</time>
                  </p>
                </div>
                <p className="shrink-0 text-end text-sm font-semibold tabular-nums text-accent">
                  {formatAdminReturnMoney(row.refundAmount, locale)}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </GlassCard>
  )
}
