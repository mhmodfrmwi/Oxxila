// src/components/admin/dashboard/DashboardTopProductsCard.tsx
import { Package } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ADMIN_PRODUCTS_PATH } from '../../../config/routes'
import type { DashboardTopProduct } from '../../../types/adminDashboard'
import {
  formatDashboardMoney,
  formatDashboardNumber,
} from '../../../utils/adminDashboardFormat'
import { resolveProductImageUrl } from '../../../utils/productImage'
import { EmptyState } from '../ui/EmptyState'
import { GlassCard } from '../ui/GlassCard'
import { Skeleton } from '../ui/Skeleton'
import { DashboardCardHeader } from './DashboardCardHeader'

interface DashboardTopProductsCardProps {
  products: readonly DashboardTopProduct[]
  loading?: boolean
}

export function DashboardTopProductsCard({
  products,
  loading = false,
}: DashboardTopProductsCardProps) {
  const { t, i18n } = useTranslation()
  const locale = i18n.language
  const maxUnits = Math.max(...products.map((product) => product.unitsSold), 1)

  return (
    <GlassCard
      strong
      className="flex min-w-0 flex-1 flex-col gap-5 rounded-[var(--admin-radius-2xl)]"
    >
      <DashboardCardHeader
        icon={Package}
        title={t('admin.dashboard.topProducts.title')}
        link={{ to: ADMIN_PRODUCTS_PATH, label: t('admin.dashboard.viewAll') }}
      />

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="flex items-center gap-4">
              <Skeleton className="size-14 rounded-2xl" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
              <Skeleton className="h-5 w-12" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          compact
          icon={<Package size={16} />}
          title={t('admin.dashboard.topProducts.emptyTitle')}
          description={t('admin.dashboard.topProducts.emptyDescription')}
        />
      ) : (
        <ol className="space-y-3.5">
          {products.map((product, index) => (
            <li key={product.id} className="flex items-center gap-3">
              <span className="w-4 shrink-0 text-center text-xs font-semibold tabular-nums text-secondary-text">
                {index + 1}
              </span>
              <div className="admin-glass flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl p-1">
                <img
                  src={resolveProductImageUrl(product.image)}
                  alt=""
                  className="size-full object-cover"
                  loading="lazy"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-primary-text">
                  {product.name}
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-primary-text/8">
                    <span
                      className="block h-full rounded-full bg-accent"
                      style={{ width: `${Math.max((product.unitsSold / maxUnits) * 100, 4)}%` }}
                    />
                  </span>
                  <span className="shrink-0 text-[0.68rem] text-secondary-text tabular-nums">
                    {t('admin.dashboard.topProducts.unitsSold', {
                      count: product.unitsSold,
                      formatted: formatDashboardNumber(product.unitsSold, locale),
                    })}
                  </span>
                </div>
              </div>
              <p className="shrink-0 text-sm font-bold tabular-nums text-primary-text">
                {formatDashboardMoney(product.price, locale)}
              </p>
            </li>
          ))}
        </ol>
      )}
    </GlassCard>
  )
}
