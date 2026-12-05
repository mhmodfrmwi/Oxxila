// src/components/admin/dashboard/charts/RevenueAreaChart.tsx
import { useId, useMemo, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../../../lib/cn'
import type { DashboardRevenuePoint } from '../../../../types/adminDashboard'
import {
  formatDashboardMoney,
  formatDashboardNumber,
} from '../../../../utils/adminDashboardFormat'

export type RevenueChartMetric = 'revenue' | 'orders'

interface RevenueAreaChartProps {
  points: readonly DashboardRevenuePoint[]
  metric: RevenueChartMetric
  className?: string
}

const W = 1000
const H = 240
const PAD_TOP = 14

/** Smooth area + line chart with hover / keyboard tooltip. Time follows reading direction. */
export function RevenueAreaChart({ points, metric, className }: RevenueAreaChartProps) {
  const { t, i18n } = useTranslation()
  const locale = i18n.language
  const rtl = i18n.dir() === 'rtl'
  const gradientId = useId()
  const [active, setActive] = useState<number | null>(null)

  const values = useMemo(() => points.map((p) => p[metric]), [points, metric])
  const max = Math.max(...values, 1)
  const niceMax = useMemo(() => {
    if (max <= 1) return 1
    const magnitude = 10 ** Math.floor(Math.log10(max))
    const nice = Math.ceil(max / magnitude) * magnitude
    // Keep the half-way gridline on a whole number (orders are integers).
    return nice % 2 === 0 ? nice : nice + magnitude
  }, [max])
  const peakIndex = values.reduce((best, v, i) => (v > values[best] ? i : best), 0)

  const coords = useMemo(() => {
    const step = values.length > 1 ? W / (values.length - 1) : 0
    return values.map((v, i) => [i * step, PAD_TOP + (1 - v / niceMax) * (H - PAD_TOP)] as const)
  }, [values, niceMax])

  const line = useMemo(() => {
    return coords
      .map(([x, y], i) => {
        if (i === 0) return `M${x},${y}`
        const [px, py] = coords[i - 1]
        const mx = (px + x) / 2
        return `C${mx},${py} ${mx},${y} ${x},${y}`
      })
      .join(' ')
  }, [coords])
  const area = `${line} L${W},${H} L0,${H} Z`

  const formatValue = (value: number, compact = false) =>
    metric === 'revenue'
      ? compact
        ? new Intl.NumberFormat(locale, {
            notation: 'compact',
            maximumFractionDigits: value >= 1000 || value < 10 ? 1 : 0,
          }).format(value)
        : formatDashboardMoney(value, locale)
      : formatDashboardNumber(value, locale)
  const formatDay = (raw: string) => {
    const parsed = new Date(raw)
    if (Number.isNaN(parsed.getTime())) return raw
    return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(parsed)
  }

  const pct = (i: number) => (values.length > 1 ? (i / (values.length - 1)) * 100 : 50)
  const yPct = (i: number) => (coords[i][1] / H) * 100

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    let fraction = (event.clientX - rect.left) / rect.width
    if (rtl) fraction = 1 - fraction
    const index = Math.round(Math.min(Math.max(fraction, 0), 1) * (values.length - 1))
    setActive(index)
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const forward = rtl ? 'ArrowLeft' : 'ArrowRight'
    const back = rtl ? 'ArrowRight' : 'ArrowLeft'
    if (event.key !== forward && event.key !== back && event.key !== 'Home' && event.key !== 'End') return
    event.preventDefault()
    setActive((current) => {
      const base = current ?? peakIndex
      if (event.key === 'Home') return 0
      if (event.key === 'End') return values.length - 1
      return Math.min(Math.max(base + (event.key === forward ? 1 : -1), 0), values.length - 1)
    })
  }

  const activePoint = active != null ? points[active] : null
  const gridValues = [niceMax, niceMax / 2, 0]
  const first = points[0]
  const middle = points[Math.floor(points.length / 2)]
  const last = points[points.length - 1]

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="relative h-60">
        {/* Gridlines; value labels only from sm so phones keep the full width. */}
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          {gridValues.map((value, index) => (
            <div
              key={index}
              className="absolute inset-x-0 flex -translate-y-1/2 items-center gap-2"
              style={{ top: `${((PAD_TOP + (1 - value / niceMax) * (H - PAD_TOP)) / H) * 100}%` }}
            >
              <span className="hidden w-9 shrink-0 text-end text-[0.6875rem] tabular-nums text-secondary-text/80 sm:block">
                {formatValue(value, true)}
              </span>
              <span className="h-px flex-1 border-t border-dashed border-primary-text/10" />
            </div>
          ))}
        </div>

        <div
          className="absolute inset-y-0 end-0 start-0 cursor-crosshair rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-accent/40 sm:start-11"
          tabIndex={0}
          role="img"
          aria-label={t(
            metric === 'revenue'
              ? 'admin.dashboard.revenue.chartAria'
              : 'admin.dashboard.revenue.ordersChartAria',
          )}
          aria-describedby={`${gradientId}-live`}
          onPointerMove={onPointerMove}
          onPointerLeave={() => setActive(null)}
          onFocus={() => setActive((current) => current ?? peakIndex)}
          onBlur={() => setActive(null)}
          onKeyDown={onKeyDown}
        >
          <svg
            viewBox={`0 0 ${W} ${H}`}
            preserveAspectRatio="none"
            className="absolute inset-0 size-full overflow-visible rtl:-scale-x-100"
            aria-hidden
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.32" />
                <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={area} fill={`url(#${gradientId})`} />
            <path
              d={line}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2.25"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          {/* Peak marker */}
          {values[peakIndex] > 0 && active == null ? (
            <span
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rtl:translate-x-1/2"
              style={{ insetInlineStart: `${pct(peakIndex)}%`, top: `${yPct(peakIndex)}%` }}
              aria-hidden
            >
              <span className="block size-2.5 rounded-full border-2 border-[var(--admin-popover-bg)] bg-accent shadow-[0_0_14px_2px_var(--admin-glow)]" />
              <span className="absolute bottom-full start-1/2 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-md bg-accent px-1.5 py-0.5 text-[0.6875rem] font-semibold tabular-nums text-on-emphasis rtl:translate-x-1/2">
                {formatValue(values[peakIndex], true)}
              </span>
            </span>
          ) : null}

          {/* Hover / focus guide + tooltip */}
          {activePoint && active != null ? (
            <>
              <span
                className="pointer-events-none absolute inset-y-0 w-px bg-accent/30"
                style={{ insetInlineStart: `${pct(active)}%` }}
                aria-hidden
              />
              <span
                className="pointer-events-none absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[var(--admin-popover-bg)] bg-accent rtl:translate-x-1/2"
                style={{ insetInlineStart: `${pct(active)}%`, top: `${yPct(active)}%` }}
                aria-hidden
              />
              <div
                className={cn(
                  'pointer-events-none absolute top-0 z-10 min-w-36 rounded-xl border border-border-subtle bg-[var(--admin-popover-bg)] px-3 py-2 text-xs shadow-xl',
                  pct(active) > 60 ? '-translate-x-full rtl:translate-x-full -ms-3' : 'ms-3',
                )}
                style={{ insetInlineStart: `${pct(active)}%` }}
                aria-hidden
              >
                <p className="mb-1 font-medium text-secondary-text">{formatDay(activePoint.date)}</p>
                <p className="flex justify-between gap-4 text-primary-text">
                  <span>{t('admin.dashboard.revenue.metrics.revenue')}</span>
                  <span className="font-semibold tabular-nums">{formatDashboardMoney(activePoint.revenue, locale)}</span>
                </p>
                <p className="flex justify-between gap-4 text-primary-text">
                  <span>{t('admin.dashboard.revenue.metrics.orders')}</span>
                  <span className="font-semibold tabular-nums">{formatDashboardNumber(activePoint.orders, locale)}</span>
                </p>
              </div>
            </>
          ) : null}
          <span id={`${gradientId}-live`} className="sr-only" aria-live="polite">
            {activePoint
              ? `${formatDay(activePoint.date)}: ${formatDashboardMoney(activePoint.revenue, locale)}, ${formatDashboardNumber(activePoint.orders, locale)} ${t('admin.dashboard.revenue.metrics.orders')}`
              : ''}
          </span>
        </div>
      </div>

      {first && last ? (
        <div className="flex justify-between text-[0.6875rem] tabular-nums text-secondary-text sm:ps-11" aria-hidden>
          <span>{formatDay(first.date)}</span>
          {middle && middle !== first && middle !== last ? <span>{formatDay(middle.date)}</span> : null}
          <span>{formatDay(last.date)}</span>
        </div>
      ) : null}
    </div>
  )
}
