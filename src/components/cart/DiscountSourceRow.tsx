// src/components/cart/DiscountSourceRow.tsx
import { Gift, RotateCcw, Tag, Ticket, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

/** Where a saving on the bag comes from — each one has its own colour, icon and name. */
export type DiscountSource = 'coupon' | 'reward' | 'promotion' | 'credit'

const ICONS: Record<DiscountSource, LucideIcon> = { coupon: Ticket, reward: Gift, promotion: Tag, credit: RotateCcw }

interface DiscountSourceRowProps {
  source: DiscountSource
  /** Overrides the source icon (e.g. a truck for free shipping), keeping the source colour. */
  icon?: LucideIcon
  /** Main label, e.g. "Coupon" / "Points reward". */
  label: string
  /** What exactly: the code, the reward or the promotion name. */
  detail?: ReactNode
  /** Show the detail as a code chip (coupons). */
  detailIsCode?: boolean
  value: ReactNode
  /** Smaller variant for the side cart. */
  compact?: boolean
  className?: string
}

/**
 * One saving line in a cart/order summary: coloured icon tile + "where from" label + detail,
 * amount in the same colour. Coupon = green, points reward = purple, store offer = orange,
 * return credit = blue.
 */
export function DiscountSourceRow({
  source,
  icon,
  label,
  detail,
  detailIsCode,
  value,
  compact,
  className,
}: DiscountSourceRowProps) {
  const Icon = icon ?? ICONS[source]
  return (
    <div className={cn('discount-row', compact && 'discount-row--compact', className)} data-source={source}>
      <span className="discount-row-icon" aria-hidden>
        <Icon size={compact ? 13 : 15} strokeWidth={2} />
      </span>
      <span className="discount-row-text">
        <span className="discount-row-label">{label}</span>
        {detail ? (
          detailIsCode ? (
            <span className="discount-row-code" dir="ltr">
              {detail}
            </span>
          ) : (
            <span className="discount-row-detail">{detail}</span>
          )
        ) : null}
      </span>
      <span className="discount-row-value">{value}</span>
    </div>
  )
}

