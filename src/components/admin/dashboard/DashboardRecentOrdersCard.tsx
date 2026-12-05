// src/components/admin/dashboard/DashboardRecentOrdersCard.tsx
import { ShoppingBag } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ADMIN_ORDERS_PATH } from '../../../config/routes'
import type { DashboardRecentOrder } from '../../../types/adminDashboard'
import {
  formatDashboardMoney,
  formatOrderId,
  formatRelativeTime,
  orderStatusTone,
} from '../../../utils/adminDashboardFormat'
import { EmptyState } from '../ui/EmptyState'
import { GlassCard } from '../ui/GlassCard'
import { Skeleton } from '../ui/Skeleton'
import { StatusBadge } from '../ui/StatusBadge'
import { DashboardCardHeader } from './DashboardCardHeader'

interface DashboardRecentOrdersCardProps {
  orders: readonly DashboardRecentOrder[]
  loading?: boolean
}

export function DashboardRecentOrdersCard({
  orders,
  loading = false,
}: DashboardRecentOrdersCardProps) {
  const { t, i18n } = useTranslation()
  const locale = i18n.language

  return (
    <GlassCard
      strong
      className="flex min-w-0 flex-1 flex-col gap-5 rounded-[var(--admin-radius-2xl)]"
    >
      <DashboardCardHeader
        icon={ShoppingBag}
        title={t('admin.dashboard.recentOrders.title')}
        link={{ to: ADMIN_ORDERS_PATH, label: t('admin.dashboard.viewAll') }}
      />

      {loading ? (
        <div className="space-y-4" aria-hidden>
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-3 w-32" />
              </div>
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="h-4 w-14" />
            </div>
          ))}
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          compact
          icon={<ShoppingBag size={16} />}
          title={t('admin.dashboard.recentOrders.emptyTitle')}
          description={t('admin.dashboard.recentOrders.emptyDescription')}
        />
      ) : (
        <ul className="space-y-3">
          {orders.map((order) => (
            <li
              key={order.id}
              className="flex items-center gap-3 border-b border-border-subtle/50 pb-3 last:border-b-0 last:pb-0"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-primary-text">
                  {formatOrderId(order.id)}
                </p>
                <p className="truncate text-xs text-secondary-text">
                  <span className="text-primary-text/80">{order.customerName}</span>
                  <span aria-hidden> · </span>
                  <time dateTime={order.createdAt}>
                    {formatRelativeTime(order.createdAt, locale)}
                  </time>
                </p>
              </div>
              <StatusBadge tone={orderStatusTone(order.status)} className="shrink-0">
                {t(`admin.dashboard.recentOrders.status.${order.status}`, {
                  defaultValue: order.status,
                })}
              </StatusBadge>
              <p className="min-w-[3.6rem] shrink-0 text-end text-sm font-semibold tabular-nums text-primary-text">
                {formatDashboardMoney(order.totalAmount, locale)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </GlassCard>
  )
}
