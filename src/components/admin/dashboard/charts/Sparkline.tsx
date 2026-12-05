// src/components/admin/dashboard/charts/Sparkline.tsx
import { useId } from 'react'
import { cn } from '../../../../lib/cn'

interface SparklineProps {
  values: readonly number[]
  className?: string
  /** Use the success / error colour instead of accent. */
  tone?: 'accent' | 'positive' | 'negative'
}

const W = 100
const H = 32

const STROKES = {
  accent: 'var(--accent)',
  positive: 'var(--support-success)',
  negative: 'var(--support-error)',
} as const

/** Tiny trend line — time flows with the reading direction (mirrored in RTL). */
export function Sparkline({ values, className, tone = 'accent' }: SparklineProps) {
  const gradientId = useId()
  if (values.length < 2 || values.every((v) => v === 0)) return null
  const max = Math.max(...values)
  const min = Math.min(...values)
  const span = max - min || 1
  const step = W / (values.length - 1)
  const coords = values.map((v, i) => [i * step, H - 2 - ((v - min) / span) * (H - 6)] as const)
  const line = coords.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`).join(' ')
  const area = `${line} L${W},${H} L0,${H} Z`
  const stroke = STROKES[tone]

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      className={cn('h-8 w-full overflow-visible rtl:-scale-x-100', className)}
      aria-hidden
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.28" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradientId})`} />
      <path
        d={line}
        fill="none"
        stroke={stroke}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}
