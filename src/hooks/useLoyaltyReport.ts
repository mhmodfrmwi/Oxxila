// src/hooks/useLoyaltyReport.ts
import { useEffect, useMemo, useState } from 'react'
import { ApiError } from '../lib/api'
import { isAbortError } from '../lib/isAbortError'
import type { ReportPeriodPreset } from '../types/adminReports'
import type { ReportRangeParams } from '../types/loyalty'

/**
 * Date-range state (today/7/30/90 presets or custom from/to) + fetch for the coupons / points reports.
 * Mirrors the product-sales report filters so all report pages behave the same.
 */
export function useLoyaltyReport<T>(
  fetcher: (params: ReportRangeParams, options: { signal: AbortSignal }) => Promise<{ data?: T }>,
  extra: Omit<ReportRangeParams, 'period' | 'startDate' | 'endDate'> = {},
) {
  const [period, setPeriodState] = useState<ReportPeriodPreset | null>(1)
  const [dateFrom, setDateFromState] = useState('')
  const [dateTo, setDateToState] = useState('')
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)
  const extraKey = JSON.stringify(extra)

  const params = useMemo<ReportRangeParams>(() => {
    const custom = Boolean(dateFrom || dateTo)
    return {
      ...(JSON.parse(extraKey) as ReportRangeParams),
      ...(custom
        ? { ...(dateFrom ? { startDate: dateFrom } : {}), ...(dateTo ? { endDate: dateTo } : {}) }
        : { period: period ?? 1 }),
    }
  }, [dateFrom, dateTo, extraKey, period])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    fetcher(params, { signal: controller.signal })
      .then((response) => {
        setData(response.data ?? null)
        setError(null)
      })
      .catch((err) => {
        if (isAbortError(err)) return
        setError(err instanceof ApiError ? err.message : 'Unable to load the report.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
    // fetcher is a module-level API function (stable).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, reloadToken])

  return {
    data,
    loading,
    error,
    params,
    period,
    dateFrom,
    dateTo,
    setPeriod: (value: ReportPeriodPreset) => {
      setPeriodState(value)
      setDateFromState('')
      setDateToState('')
    },
    setDateFrom: (value: string) => {
      setDateFromState(value)
      setPeriodState(null)
    },
    setDateTo: (value: string) => {
      setDateToState(value)
      setPeriodState(null)
    },
    reload: () => setReloadToken((token) => token + 1),
  }
}
