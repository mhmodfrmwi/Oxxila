// src/hooks/useAdminDashboard.ts
import { useTranslation } from 'react-i18next'
import {
  getAdminDashboardOverview,
  getAdminDashboardRevenue,
} from '../api/admin/dashboard'
import { getAdminPaymentSummary } from '../api/admin/payments'
import { ApiError } from '../lib/api'
import { useCachedResource } from './useCachedResource'
import type {
  DashboardOverviewData,
  DashboardPaymentSummary,
  DashboardRevenueChartData,
  RevenueInterval,
} from '../types/adminDashboard'

const DEFAULT_PERIOD_DAYS = 30
const DEFAULT_LIST_LIMIT = 5

function resolvePaymentSummaryError(
  error: unknown,
  t: (key: string) => string,
): string {
  if (error instanceof ApiError) {
    const backendMessage = error.message?.trim()
    if (backendMessage) return backendMessage

    switch (error.statusCode) {
      case 400:
        return t('admin.dashboard.paymentSummary.errors.badRequest')
      case 401:
        return t('admin.dashboard.paymentSummary.errors.unauthorized')
      case 403:
        return t('admin.dashboard.paymentSummary.errors.forbidden')
      case 404:
        return t('admin.dashboard.paymentSummary.errors.notFound')
      case 409:
        return t('admin.dashboard.paymentSummary.errors.conflict')
      case 500:
        return t('admin.dashboard.paymentSummary.errors.server')
      default:
        return t('admin.dashboard.paymentSummary.errors.unknown')
    }
  }

  return t('admin.dashboard.paymentSummary.errors.unknown')
}

const apiErrorMessage = (fallback: string) => (error: unknown) =>
  error instanceof ApiError ? error.message : fallback

export function useAdminDashboardOverview(options?: {
  periodDays?: number
  limit?: number
  lowStockThreshold?: number
}) {
  const periodDays = options?.periodDays ?? DEFAULT_PERIOD_DAYS
  const limit = options?.limit ?? DEFAULT_LIST_LIMIT
  const lowStockThreshold = options?.lowStockThreshold
  const params = {
    period: periodDays,
    limit,
    ...(typeof lowStockThreshold === 'number' ? { lowStockThreshold } : {}),
  }
  return useCachedResource<DashboardOverviewData | null>(
    `admin-dashboard:overview:${JSON.stringify(params)}`,
    async () => (await getAdminDashboardOverview(params)).data ?? null,
    apiErrorMessage('Unable to load dashboard overview.'),
  )
}

export function useAdminDashboardRevenue(options?: {
  periodDays?: number
  interval?: RevenueInterval
}) {
  const periodDays = options?.periodDays ?? DEFAULT_PERIOD_DAYS
  const interval = options?.interval ?? 'daily'
  // The chart and the KPI sparklines ask for the same daily series: one shared request.
  return useCachedResource<DashboardRevenueChartData | null>(
    `admin-dashboard:revenue:${periodDays}:${interval}`,
    async () => (await getAdminDashboardRevenue({ period: periodDays, interval })).data ?? null,
    apiErrorMessage('Unable to load revenue chart.'),
  )
}

/** GET /payments/summary — same period + caching as revenue. */
export function useAdminDashboardPaymentSummary(options?: {
  periodDays?: number
  /** Skip the request (e.g. without settings.read). */
  enabled?: boolean
}) {
  const { t } = useTranslation()
  const periodDays = options?.periodDays ?? DEFAULT_PERIOD_DAYS
  const enabled = options?.enabled ?? true
  return useCachedResource<DashboardPaymentSummary | null>(
    enabled ? `admin-dashboard:payments:${periodDays}` : null,
    async () => (await getAdminPaymentSummary({ period: periodDays })).data ?? null,
    (error) => resolvePaymentSummaryError(error, t),
  )
}
