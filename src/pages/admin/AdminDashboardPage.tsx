// src/pages/admin/AdminDashboardPage.tsx
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Search } from 'lucide-react'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { DashboardKpiGrid } from '../../components/admin/dashboard/DashboardKpiGrid'
import {
  DashboardLowStockCard,
  LOW_STOCK_THRESHOLD_DEFAULT,
  LOW_STOCK_THRESHOLD_MAX,
  LOW_STOCK_THRESHOLD_MIN,
} from '../../components/admin/dashboard/DashboardLowStockCard'
import { DashboardAttentionStrip } from '../../components/admin/dashboard/DashboardAttentionStrip'
import { DashboardMarketingCards } from '../../components/admin/dashboard/DashboardMarketingRow'
import { DashboardPaymentSummaryCard } from '../../components/admin/dashboard/DashboardPaymentSummaryCard'
import { DashboardRecentOrdersCard } from '../../components/admin/dashboard/DashboardRecentOrdersCard'
import { DashboardRevenueCard } from '../../components/admin/dashboard/DashboardRevenueCard'
import { DashboardSegmentCard } from '../../components/admin/dashboard/DashboardSegmentCard'
import { DashboardTopProductsCard } from '../../components/admin/dashboard/DashboardTopProductsCard'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { focusRingClasses } from '../../components/ui/interactionStyles'
import { STORAGE_KEYS } from '../../config/storage'
import {
  useAdminDashboardOverview,
  useAdminDashboardPaymentSummary,
  useAdminDashboardRevenue,
} from '../../hooks/useAdminDashboard'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { cn } from '../../lib/cn'
import type { RevenueInterval } from '../../types/adminDashboard'
import type { ReportPeriodPreset } from '../../types/adminReports'
import { getDashboardLowStockAlerts } from '../../utils/adminDashboardFormat'

const PERIOD_OPTIONS: readonly ReportPeriodPreset[] = [1, 7, 30, 90]
const THRESHOLD_DEBOUNCE_MS = 300

function readSessionThreshold(): number {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEYS.dashboardLowStockThreshold)
    if (raw == null) return LOW_STOCK_THRESHOLD_DEFAULT
    const parsed = Number.parseInt(raw, 10)
    if (!Number.isFinite(parsed)) return LOW_STOCK_THRESHOLD_DEFAULT
    return Math.min(
      LOW_STOCK_THRESHOLD_MAX,
      Math.max(LOW_STOCK_THRESHOLD_MIN, parsed),
    )
  } catch {
    return LOW_STOCK_THRESHOLD_DEFAULT
  }
}

/**
 * Executive Overview — Phase 1 dashboard.
 * Data access lives in hooks/API modules; this page only composes UI.
 */
export function AdminDashboardPage() {
  const { t, i18n } = useTranslation()
  const { can } = useAdminPermissions()
  const [periodDays, setPeriodDays] = useState<ReportPeriodPreset>(1)
  const [interval, setInterval] = useState<RevenueInterval>('daily')
  const [searchQuery, setSearchQuery] = useState('')
  const [thresholdInput, setThresholdInput] = useState(readSessionThreshold)
  const [lowStockThreshold, setLowStockThreshold] = useState(thresholdInput)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setLowStockThreshold(thresholdInput)
      try {
        sessionStorage.setItem(
          STORAGE_KEYS.dashboardLowStockThreshold,
          String(thresholdInput),
        )
      } catch {
        // Session storage may be unavailable — keep in-memory state only.
      }
    }, THRESHOLD_DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [thresholdInput])

  const overview = useAdminDashboardOverview({ periodDays, lowStockThreshold })
  const revenue = useAdminDashboardRevenue({ periodDays, interval })
  // Daily series for the KPI sparklines, independent of the chart's interval toggle.
  const sparkSeries = useAdminDashboardRevenue({ periodDays, interval: 'daily' })
  const canSeePayments = can('settings', 'read')
  const canSeeReports = can('reports', 'read')
  const payments = useAdminDashboardPaymentSummary({ periodDays, enabled: canSeePayments })

  const firstName = overview.data?.greeting.firstName
  const title = t('admin.dashboard.title')
  const subtitle = t('admin.dashboard.subtitle', {
    name: firstName || t('admin.dashboard.fallbackName'),
  })

  const query = searchQuery.trim().toLowerCase()

  const filteredTopProducts = useMemo(() => {
    const products = overview.data?.topProducts ?? []
    if (!query) return products
    return products.filter((product) => product.name.toLowerCase().includes(query))
  }, [overview.data?.topProducts, query])

  const filteredLowStock = useMemo(() => {
    // API returns `{ threshold, alertCount, items }` — not a bare array.
    // Alerts come from backend `isAlert` / `isCritical` flags only.
    const items = getDashboardLowStockAlerts(overview.data?.lowStock)
    if (!query) return items
    return items.filter((item) => item.name.toLowerCase().includes(query))
  }, [overview.data?.lowStock, query])

  const responseThreshold =
    typeof overview.data?.lowStock?.threshold === 'number'
      ? overview.data.lowStock.threshold
      : null

  const filteredRecentOrders = useMemo(() => {
    const orders = overview.data?.recentOrders ?? []
    if (!query) return orders
    return orders.filter(
      (order) =>
        order.customerName.toLowerCase().includes(query) ||
        order.id.toLowerCase().includes(query) ||
        order.status.toLowerCase().includes(query),
    )
  }, [overview.data?.recentOrders, query])

  const overviewFailed = Boolean(overview.error) && !overview.loading && !overview.data

  return (
    <>
      <AdminPageHeader
        title={title}
        subtitle={subtitle}
        actions={
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
          <div
            className="inline-flex shrink-0 self-start rounded-full border border-border-subtle bg-card p-0.5 sm:self-auto"
            role="group"
            aria-label={t('admin.dashboard.period.label')}
          >
            {PERIOD_OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setPeriodDays(option)}
                aria-pressed={periodDays === option}
                className={cn(
                  'rounded-full px-3.5 py-1.5 text-xs font-semibold tabular-nums transition-colors',
                  focusRingClasses,
                  periodDays === option
                    ? 'bg-accent text-on-emphasis'
                    : 'text-secondary-text hover:text-primary-text',
                )}
              >
                {option === 1
                  ? t('admin.dashboard.period.today')
                  : t('admin.dashboard.period.days', {
                      count: option,
                      formatted: new Intl.NumberFormat(i18n.language).format(option),
                    })}
              </button>
            ))}
          </div>
          <label className="relative block w-full sm:w-[var(--admin-search-width)]">
            <span className="sr-only">{t('admin.dashboard.searchLabel')}</span>
            <Search
              size={19}
              className="pointer-events-none absolute z-10 start-4 top-1/2 -translate-y-1/2 text-secondary-text"
              aria-hidden
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={t('admin.dashboard.searchPlaceholder')}
              autoComplete="off"
              className={cn(
                'admin-glass h-[var(--admin-search-height)] w-full rounded-full pe-4 ps-12 text-sm text-primary-text',
                'placeholder:text-placeholder-text',
                focusRingClasses,
              )}
            />
          </label>
          </div>
        }
      />

      {overviewFailed ? (
        <EmptyState
          title={t('admin.dashboard.loadErrorTitle')}
          description={overview.error ?? t('admin.dashboard.loadErrorDescription')}
          action={
            <AdminButton type="button" variant="secondary" onClick={() => void overview.reload()}>
              {t('admin.dashboard.retry')}
            </AdminButton>
          }
        />
      ) : (
        <>
          <DashboardKpiGrid
            kpis={overview.data?.kpis ?? null}
            loading={overview.loading}
            series={sparkSeries.data?.points ?? []}
          />

          {/* Revenue fills the row; segments keep a rail (Figma 1056 / 512). */}
          <div className="grid w-full gap-[var(--admin-content-gap-tight)] lg:grid-cols-[minmax(0,1fr)_minmax(16rem,25.6rem)]">
            <DashboardRevenueCard
              chart={revenue.data}
              loading={revenue.loading}
              error={revenue.error}
              interval={interval}
              onIntervalChange={setInterval}
              onRetry={() => void revenue.reload()}
              periodDays={periodDays}
            />
            <DashboardSegmentCard
              segments={overview.data?.customerSegments ?? null}
              loading={overview.loading}
            />
          </div>

          <DashboardAttentionStrip
            loading={overview.loading}
            lowStockAlerts={overview.data?.lowStock?.alertCount ?? null}
            activeCarts={overview.data?.kpis.abandonedCart.activeCarts ?? null}
          />

          {/* Three equal cards on wide screens; two-up (last spans) on tablets. */}
          <div className="grid w-full gap-[var(--admin-content-gap-tight)] md:grid-cols-2 md:[&>*:last-child]:col-span-2 xl:grid-cols-3 xl:[&>*:last-child]:col-span-1">
            <DashboardTopProductsCard
              products={filteredTopProducts}
              loading={overview.loading}
            />
            <DashboardRecentOrdersCard
              orders={filteredRecentOrders}
              loading={overview.loading}
            />
            <DashboardLowStockCard
              items={filteredLowStock}
              threshold={responseThreshold}
              thresholdValue={thresholdInput}
              onThresholdChange={setThresholdInput}
              loading={overview.loading}
              error={overview.error && !overview.data ? overview.error : null}
              onRetry={() => void overview.reload()}
            />
          </div>

          {/* Money + marketing snapshots — each card needs its own read permission. */}
          {canSeePayments || canSeeReports ? (
            <div
              className={cn(
                'grid w-full gap-[var(--admin-content-gap-tight)] md:grid-cols-2',
                canSeePayments && canSeeReports &&
                  'md:[&>*:first-child]:col-span-2 xl:grid-cols-3 xl:[&>*:first-child]:col-span-1',
              )}
            >
              {canSeePayments ? (
                <DashboardPaymentSummaryCard
                  summary={payments.data}
                  loading={payments.loading}
                  error={payments.error}
                  onRetry={() => void payments.reload()}
                  periodDays={periodDays}
                />
              ) : null}
              {canSeeReports ? <DashboardMarketingCards period={periodDays} /> : null}
            </div>
          ) : null}
        </>
      )}
    </>
  )
}
