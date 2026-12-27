import { useEffect, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { ShoppingBag, Truck } from 'lucide-react'
import { useDeliverySettings } from '../../hooks/useDeliveryNote'
import { cn } from '../../lib/cn'
import { formatProductPriceDetail } from '../../utils/formatProductPrice'
import { Button } from '../ui/Button'

/** Phones: price, delivery time, "add to cart" and "buy now" stay on screen while the page's own buttons are out of view. */
export function StickyBuyBar({
  actionsRef,
  price,
  originalPrice,
  outOfStock,
  busy,
  onAdd,
  onBuy,
}: {
  actionsRef: RefObject<HTMLElement | null>
  price: number
  originalPrice?: number | null
  outOfStock: boolean
  busy: boolean
  onAdd: () => void
  onBuy: () => void
}) {
  const { t } = useTranslation()
  const delivery = useDeliverySettings()
  const [hidden, setHidden] = useState(true)

  useEffect(() => {
    const actions = actionsRef.current
    if (!actions) return
    const observer = new IntersectionObserver(([entry]) => setHidden(entry.isIntersecting))
    observer.observe(actions)
    return () => observer.disconnect()
  }, [actionsRef])

  return createPortal(
    <div className={cn('sticky-buy-bar', hidden && 'sticky-buy-bar-hidden')} inert={hidden}>
      <div className="min-w-0">
        <p className="flex items-baseline gap-2">
          <span className="text-lg font-semibold tabular-nums text-primary-text">{formatProductPriceDetail(price)}</span>
          {originalPrice != null && (
            <span className="text-xs tabular-nums text-secondary-text line-through">{formatProductPriceDetail(originalPrice)}</span>
          )}
        </p>
        <p className="mt-0.5 flex items-center gap-1 text-xs leading-4 text-secondary-text">
          <Truck size={13} aria-hidden className="shrink-0" />
          {t('productDetail.deliveryDays', { min: delivery?.minDays ?? 2, max: delivery?.maxDays ?? 5 })}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {outOfStock ? null : (
          <Button variant="outline" pill className="sticky-buy-bar-buy min-h-12 !border px-4" onClick={onBuy} disabled={busy}>
            {t('productDetail.buyNow')}
          </Button>
        )}
        <Button variant="primary" pill className="min-h-12 px-5" onClick={onAdd} disabled={busy || outOfStock} aria-busy={busy || undefined}>
          {outOfStock ? null : <ShoppingBag size={18} strokeWidth={1.5} aria-hidden />}
          {outOfStock ? t('productDetail.outOfStock') : t('actions.addToCart')}
        </Button>
      </div>
    </div>,
    document.body,
  )
}
