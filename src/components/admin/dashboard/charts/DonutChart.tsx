// src/components/admin/dashboard/charts/DonutChart.tsx
import { cn } from '../../../../lib/cn'

export interface DonutSegment {
  id: string
  label: string
  value: number
  color: string
}

interface DonutChartProps {
  segments: readonly DonutSegment[]
  /** Big text in the middle (e.g. a total). */
  centerValue: string
  centerLabel: string
  className?: string
}

const SIZE = 160
const STROKE = 18
const RADIUS = (SIZE - STROKE) / 2
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
const GAP = 3

/** Multi-segment ring. Segments under ~1% still get a sliver so they stay visible. */
export function DonutChart({ segments, centerValue, centerLabel, className }: DonutChartProps) {
  const total = segments.reduce((sum, segment) => sum + Math.max(segment.value, 0), 0)
  const visible = segments.filter((segment) => segment.value > 0)
  const gap = visible.length > 1 ? GAP : 0

  const lengths = visible.map((segment) => Math.max((segment.value / total) * CIRCUMFERENCE - gap, 2))
  const arcs = visible.map((segment, index) => ({
    ...segment,
    length: lengths[index],
    offset: lengths.slice(0, index).reduce((sum, length) => sum + length + gap, 0),
  }))

  const description = segments
    .map((segment) => `${segment.label} ${total ? Math.round((segment.value / total) * 100) : 0}%`)
    .join(', ')

  return (
    <div className={cn('relative mx-auto size-40 shrink-0', className)} role="img" aria-label={`${centerLabel}: ${centerValue}. ${description}`}>
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} className="size-full -rotate-90" aria-hidden>
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke="color-mix(in srgb, var(--primary-text) 8%, transparent)"
          strokeWidth={STROKE}
        />
        {arcs.map((arc) => (
          <circle
            key={arc.id}
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke={arc.color}
            strokeWidth={STROKE}
            strokeDasharray={`${arc.length} ${CIRCUMFERENCE - arc.length}`}
            strokeDashoffset={-arc.offset}
          />
        ))}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
        <p className="max-w-full truncate text-lg font-semibold text-primary-text tabular-nums">{centerValue}</p>
        <p className="text-xs text-secondary-text">{centerLabel}</p>
      </div>
    </div>
  )
}
