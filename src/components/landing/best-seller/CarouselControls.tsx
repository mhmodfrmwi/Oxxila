// src/components/landing/best-seller/CarouselControls.tsx
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../../lib/cn'

interface CarouselControlsProps {
  count: number
  activeIndex: number
  onSelect: (index: number) => void
  onPrev: () => void
  onNext: () => void
  className?: string
}

const arrowClasses = cn(
  'flex size-11 shrink-0 items-center justify-center rounded-full border border-border-subtle bg-card text-primary-text shadow-[0_6px_16px_-10px_rgb(93_90_136/0.6)]',
  'transition-[background-color,color,transform,border-color] duration-200 hover:border-button-primary hover:bg-button-primary hover:text-on-emphasis active:scale-95',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-button-primary focus-visible:ring-offset-2 focus-visible:ring-offset-card',
  'motion-reduce:transition-none',
)

/**
 * Arrows + dots. Laid out in the document direction, so in Arabic "previous" sits on the
 * right and the first dot is the rightmost — matching the mirrored card fan.
 */
export function CarouselControls({
  count,
  activeIndex,
  onSelect,
  onPrev,
  onNext,
  className,
}: CarouselControlsProps) {
  const { t, i18n } = useTranslation()
  const isRtl = i18n.dir() === 'rtl'
  const PrevIcon = isRtl ? ChevronRight : ChevronLeft
  const NextIcon = isRtl ? ChevronLeft : ChevronRight

  return (
    <div className={cn('flex items-center justify-center gap-4 sm:gap-6', className)}>
      <button type="button" onClick={onPrev} aria-label={t('home.bestSellers.prev')} className={arrowClasses}>
        <PrevIcon size={20} strokeWidth={1.8} aria-hidden />
      </button>

      <div className="flex items-center" role="tablist" aria-label={t('home.bestSellers.carouselAria')}>
        {Array.from({ length: count }).map((_, index) => {
          const isActive = index === activeIndex
          return (
            <button
              key={index}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={t('home.bestSellers.goToProduct', { number: index + 1 })}
              onClick={() => onSelect(index)}
              className="group flex h-8 items-center justify-center rounded-full px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-button-primary"
            >
              <span
                className={cn(
                  'block h-2.5 rounded-full transition-[width,background-color] duration-300 ease-out motion-reduce:transition-none',
                  isActive
                    ? 'w-8 bg-button-primary'
                    : 'w-2.5 bg-button-secondary/70 group-hover:bg-button-primary/60',
                )}
              />
            </button>
          )
        })}
      </div>

      <button type="button" onClick={onNext} aria-label={t('home.bestSellers.next')} className={arrowClasses}>
        <NextIcon size={20} strokeWidth={1.8} aria-hidden />
      </button>
    </div>
  )
}
