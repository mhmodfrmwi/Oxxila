// src/components/admin/dashboard/charts/RevenueBarChart.tsx
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../../../lib/cn'
import type { DashboardRevenuePoint } from '../../../../types/adminDashboard'
import {
  formatDashboardCompact,
  formatDashboardMoney,
  formatDashboardNumber,
  formatRevenuePeriod,
  sampleRevenuePoints,
} from '../../../../utils/adminDashboardFormat'
import type { RevenueChartMetric } from './RevenueAreaChart'

interface RevenueBarChartProps {
  points: readonly DashboardRevenuePoint[]
  metric?: RevenueChartMetric
  className?: string
  maxBars?: number
}

/** Up to this many bars get their own label under them (otherwise first / middle / last). */
const LABEL_EVERY_BAR = 8

/** Bar chart used when there are only a few points (an area line would look empty). */
export function RevenueBarChart({ points, metric = 'revenue', className, maxBars = 16 }: RevenueBarChartProps) {
  const { t, i18n } = useTranslation()
  const locale = i18n.language

  const displayPoints = useMemo(() => sampleRevenuePoints(points, maxBars), [points, maxBars])
  const valueOf = (point: DashboardRevenuePoint) => (metric === 'revenue' ? point.revenue : point.orders)
  const max = Math.max(...displayPoints.map(valueOf), 1)
  const peakIndex = displayPoints.reduce(
    (best, point, index) => (valueOf(point) > valueOf(displayPoints[best]!) ? index : best),
    0,
  )

  if (displayPoints.length === 0) {
    return (
      <div
        className={cn('flex h-64 items-center justify-center text-sm text-secondary-text', className)}
        role="img"
        aria-label={t('admin.dashboard.revenue.chartEmptyAria')}
      />
    )
  }

  const formatAxis = (value: number) =>
    metric === 'revenue' ? formatDashboardCompact(value, locale) : formatDashboardNumber(Math.round(value), locale)
  const formatFull = (value: number) =>
    metric === 'revenue' ? formatDashboardMoney(value, locale) : formatDashboardNumber(value, locale)
  const few = displayPoints.length <= LABEL_EVERY_BAR
  const gridValues = [max, max / 2, 0]
  const middleIndex = Math.floor(displayPoints.length / 2)

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {/* Top padding keeps the peak badge inside the chart. */}
      <div className="relative h-64 pt-8">
        <div className="pointer-events-none absolute inset-x-0 top-8 bottom-0 flex flex-col justify-between" aria-hidden>
          {gridValues.map((value, index) => (
            <div key={index} className="flex items-center gap-2">
              <span className="w-12 shrink-0 text-end text-[0.6875rem] tabular-nums text-secondary-text/80">
                {formatAxis(value)}
              </span>
              <span className="h-px flex-1 border-t border-dashed border-primary-text/10" />
            </div>
          ))}
        </div>

        <div
          className={cn(
            'absolute top-8 bottom-0 end-0 start-14 flex items-end',
            few ? 'justify-around' : 'justify-between gap-1 sm:gap-1.5',
          )}
          role="img"
          aria-label={t('admin.dashboard.revenue.chartAria')}
        >
          {displayPoints.map((point, index) => {
            const value = valueOf(point)
            const heightPercent = value > 0 ? Math.max((value / max) * 100, 4) : 0
            const isPeak = index === peakIndex && value > 0
            const label = `${formatRevenuePeriod(point.date, locale)}: ${formatFull(value)}`

            return (
              <div
                key={`${point.date}-${index}`}
                className={cn(
                  'group relative flex h-full flex-col items-center justify-end',
                  few ? 'w-full max-w-24 px-2' : 'min-w-[0.4rem] flex-1',
                )}
              >
                {isPeak ? (
                  <span
                    className="absolute z-10 whitespace-nowrap rounded-md bg-accent px-1.5 py-0.5 text-[0.6875rem] font-semibold text-on-emphasis tabular-nums"
                    style={{ bottom: `calc(${heightPercent}% + 6px)` }}
                    aria-hidden
                  >
                    {formatAxis(value)}
                  </span>
                ) : null}
                <button
                  type="button"
                  title={label}
                  aria-label={label}
                  className={cn(
                    'relative flex h-full w-full flex-col items-center justify-end overflow-hidden bg-primary-text/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50',
                    few ? 'max-w-14 rounded-xl' : 'max-w-4 rounded-full',
                  )}
                >
                  <span
                    className={cn(
                      'w-full transition-colors',
                      few ? 'rounded-xl' : 'rounded-full',
                      isPeak
                        ? 'bg-accent shadow-[0_0_20px_0_var(--admin-glow)]'
                        : 'bg-accent/35 group-hover:bg-accent/60 group-focus-visible:bg-accent/60',
                    )}
                    style={{ height: `${heightPercent}%` }}
                  />
                </button>
              </div>
            )
          })}
        </div>
      </div>

      <div
        className={cn(
          'flex ps-14 text-[0.6875rem] text-secondary-text tabular-nums',
          few ? 'justify-around' : 'justify-between',
        )}
        aria-hidden
      >
        {few
          ? displayPoints.map((point, index) => (
              <span key={`${point.date}-${index}`} className="w-full max-w-24 truncate text-center">
                {formatRevenuePeriod(point.date, locale)}
              </span>
            ))
          : [0, middleIndex, displayPoints.length - 1]
              .filter((index, position, list) => list.indexOf(index) === position)
              .map((index) => <span key={index}>{formatRevenuePeriod(displayPoints[index]!.date, locale)}</span>)}
      </div>
    </div>
  )
}
