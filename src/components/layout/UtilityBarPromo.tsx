// src/components/layout/UtilityBarPromo.tsx
import { AnimatePresence, motion } from 'framer-motion'
import { useCallback, useEffect, useState } from 'react'
import deliveryReturnIcon from '../../assets/header/delivery-return-01.svg'
import moneyReceiveIcon from '../../assets/header/money-receive-circle.svg'
import packageDeliveredIcon from '../../assets/header/package-delivered.svg'
import truckIcon from '../../assets/header/truck.svg'
import { useCarouselAutoplay } from '../../hooks/useCarouselAutoplay'
import { cn } from '../../lib/cn'
import { MaskIcon } from '../ui/MaskIcon'

export interface UtilityPromo {
  title: string
  subtitle: string
}

/** Figma "ads" slides, in order; promos cycle through them by index. */
const PROMO_ICONS = [
  { src: truckIcon, width: 28.1667, height: 22.8333 },
  { src: moneyReceiveIcon, width: 28.1667, height: 28.1667 },
  { src: deliveryReturnIcon, width: 28.1671, height: 28.1667 },
  { src: packageDeliveredIcon, width: 26.8335, height: 28.1667, flipped: true },
] as const

interface UtilityBarPromoProps {
  promos: UtilityPromo[]
  rotateIntervalMs: number
  className?: string
}

/** The rotating promo slide at the start of the top bar. */
export function UtilityBarPromo({ promos, rotateIntervalMs, className }: UtilityBarPromoProps) {
  const [activeIndex, setActiveIndex] = useState(0)

  const advance = useCallback(() => {
    setActiveIndex((current) => (current + 1) % Math.max(1, promos.length))
  }, [promos.length])

  useEffect(() => {
    setActiveIndex(0)
  }, [promos.length])

  const { onMouseEnter, onMouseLeave } = useCarouselAutoplay({
    enabled: promos.length > 1,
    intervalMs: rotateIntervalMs,
    onAdvance: advance,
  })

  const activePromo = promos[activeIndex] ?? promos[0]
  if (!activePromo) return null
  const promoIcon = PROMO_ICONS[activeIndex % PROMO_ICONS.length]

  return (
    <div
      className={cn('site-header__promo relative flex min-w-0 items-center overflow-hidden', className)}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      aria-live="polite"
      aria-atomic="true"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={`${activeIndex}-${activePromo.title}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
          className="flex min-w-0 items-center gap-small"
        >
          <MaskIcon
            src={promoIcon.src}
            width={promoIcon.width}
            height={promoIcon.height}
            frame={32}
            className={cn('text-icon-secondary', 'flipped' in promoIcon && '-scale-y-100')}
          />
          <div className="min-w-0 text-start">
            <p className="site-header__text-base truncate text-primary-text">{activePromo.title}</p>
            <p className="site-header__text-xs truncate text-secondary-text">{activePromo.subtitle}</p>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
