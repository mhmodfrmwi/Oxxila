// src/components/cart/CartDrawer.tsx
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Gift, Layers, Minus, Percent, Plus, ShoppingBag, Trash2, Truck, X } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { getRelatedProducts } from '../../api/catalog'
import { CART_PATH, PAYMENT_PATH, PRODUCTS_PATH, SHOP_PATH } from '../../config/routes'
import { useCart } from '../../context/CartContext'
import { useActivePromotions } from '../../hooks/useActivePromotions'
import { cn } from '../../lib/cn'
import type { ApiCartItem } from '../../types/cart'
import type { ApiProduct } from '../../types/catalog'
import { catalogDisplayName } from '../../utils/catalogDisplayName'
import { formatCartPrice } from '../../utils/formatProductPrice'
import { PRODUCT_IMAGE_PLACEHOLDER, resolveProductImageUrl } from '../../utils/productImage'
import { focusRingClasses } from '../ui/interactionStyles'
import { PromoCountdown } from '../promotions/PromoCountdown'
import { CartRewardBanner } from '../loyalty/CartRewardBanner'
import { CartNoticesBanner } from './CartNoticesBanner'
import { LOW_STOCK_THRESHOLD } from './stockLevels'
import { DiscountSourceRow } from './DiscountSourceRow'

const SUGGESTION_LIMIT = 3

function DrawerLine({
  item,
  busy,
  free = false,
  onQuantity,
  onRemove,
  onNavigate,
}: {
  item: ApiCartItem
  busy: boolean
  /** One unit of this line is a claimed points reward. */
  free?: boolean
  onQuantity: (quantity: number) => void
  onRemove: () => void
  onNavigate: () => void
}) {
  const { t, i18n } = useTranslation()
  const name = catalogDisplayName(item.product, i18n.language, 'product')
  const href = item.product.slug ? `${PRODUCTS_PATH}/${item.product.slug}` : null
  const maxQuantity = Math.max(1, item.product.stock)
  const compareAt =
    item.product.priceAfterDiscount != null && item.product.price > item.price ? item.product.price : null

  return (
    <li
      className={cn(
        'relative flex gap-3 rounded-2xl bg-input/60 p-3',
        free && 'ring-2 ring-[#a78bfa]/70',
        busy && 'opacity-60',
      )}
    >
      {free && (
        <span className="absolute -top-2 start-3 rounded-full bg-gradient-to-r from-[#7b65fb] to-[#c084fc] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow">
          {t('loyalty.cart.freeBadge')}
        </span>
      )}
      <img
        src={resolveProductImageUrl(item.product.images?.[0], 200) || PRODUCT_IMAGE_PLACEHOLDER}
        alt=""
        className="size-20 shrink-0 rounded-xl bg-card object-cover"
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          {href ? (
            <Link
              to={href}
              onClick={onNavigate}
              className={cn('line-clamp-2 font-serif text-sm text-primary-text hover:text-accent', focusRingClasses)}
            >
              {name}
            </Link>
          ) : (
            <p className="line-clamp-2 font-serif text-sm text-primary-text">{name}</p>
          )}
          <span className="shrink-0 text-end text-sm text-primary-text">
            {free ? (
              <>
                <span className="block font-semibold text-accent">
                  {formatCartPrice(item.price * (item.quantity - 1), i18n.language)}
                </span>
                <span className="block text-xs text-secondary-text line-through">
                  {formatCartPrice(item.price * item.quantity, i18n.language)}
                </span>
                <span className="block text-[11px] text-accent">{t('loyalty.cart.oneFree')}</span>
              </>
            ) : (
              formatCartPrice(item.price * item.quantity, i18n.language)
            )}
            {!free && compareAt ? (
              <span className="block text-xs text-secondary-text line-through">
                {formatCartPrice(compareAt * item.quantity, i18n.language)}
              </span>
            ) : null}
          </span>
        </div>
        {item.product.stock > 0 && item.product.stock <= LOW_STOCK_THRESHOLD ? (
            <span className="mt-1 inline-flex w-fit whitespace-nowrap rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
              {t('cart.stock.lowBadge', { count: item.product.stock })}
            </span>
          ) : null}
        <div className="mt-auto flex items-center justify-between pt-2">
          <div className="inline-flex items-center rounded-full border border-border-subtle bg-card">
            <button
              type="button"
              className={cn('flex size-8 items-center justify-center rounded-full disabled:opacity-40', focusRingClasses)}
              onClick={() => onQuantity(item.quantity - 1)}
              disabled={busy || item.quantity <= 1}
              aria-label={t('cart.drawer.decrease', { name })}
            >
              <Minus size={14} aria-hidden />
            </button>
            <span className="min-w-6 text-center text-sm tabular-nums" aria-live="polite">
              {item.quantity}
            </span>
            <button
              type="button"
              className={cn('flex size-8 items-center justify-center rounded-full disabled:opacity-40', focusRingClasses)}
              onClick={() => onQuantity(item.quantity + 1)}
              disabled={busy || item.quantity >= maxQuantity}
              aria-label={t('cart.drawer.increase', { name })}
            >
              <Plus size={14} aria-hidden />
            </button>
          </div>
          <button
            type="button"
            onClick={onRemove}
            disabled={busy}
            aria-label={t('cart.drawer.remove', { name })}
            className={cn(
              'flex size-8 items-center justify-center rounded-full text-secondary-text transition-colors hover:bg-support-error/10 hover:text-support-error',
              focusRingClasses,
            )}
          >
            <Trash2 size={15} aria-hidden />
          </button>
        </div>
      </div>
    </li>
  )
}

/**
 * Side cart — slides in from the inline-end edge after every add-to-cart and from the header bag.
 * Shows lines, live promotion progress (buy X get Y / free shipping), "You may also like",
 * totals and the View cart / Checkout actions.
 */
export function CartDrawer() {
  const { t, i18n } = useTranslation()
  const locale = i18n.language
  const isArabic = locale.startsWith('ar')
  const isAr = locale.startsWith('ar')
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const {
    cart,
    itemCount,
    loading,
    loadError,
    drawerOpen,
    closeCartDrawer,
    lastAddedProductId,
    updatingItemId,
    updateCartItem,
    removeCartItem,
    addToCart,
    getProductQuantity,
  } = useCart()
  const { buyXGetY: liveBxgy, freeShipping: liveShipping } = useActivePromotions()
  const reduceMotion = useReducedMotion()
  const titleId = useId()
  const panelRef = useRef<HTMLElement>(null)
  const [related, setRelated] = useState<ApiProduct[]>([])
  const [addingId, setAddingId] = useState<string | null>(null)

  const items = useMemo(() => cart?.items ?? [], [cart])
  const inCartIds = useMemo(() => new Set(items.map((item) => item.product._id)), [items])
  // Added a moment ago and still being priced: its place in the list is kept.
  const pendingLine =
    !loadError && lastAddedProductId != null && !inCartIds.has(lastAddedProductId) && getProductQuantity(lastAddedProductId) > 0
  const hasLines = items.length > 0
  const seedProductId = lastAddedProductId ?? items[items.length - 1]?.product._id ?? null

  // Admin pages never show the storefront drawer.
  const hidden = pathname.startsWith('/admin')

  // Close when the route changes (e.g. after "View cart" or a product link).
  useEffect(() => {
    closeCartDrawer()
  }, [pathname, closeCartDrawer])

  useEffect(() => {
    if (!drawerOpen || !seedProductId) return
    let cancelled = false
    getRelatedProducts(seedProductId, 8)
      .then((response) => {
        if (!cancelled) setRelated(response.data ?? [])
      })
      .catch(() => {
        if (!cancelled) setRelated([])
      })
    return () => {
      cancelled = true
    }
  }, [drawerOpen, seedProductId])

  // Esc to close, Tab trapped inside, body scroll locked while open.
  useEffect(() => {
    if (!drawerOpen) return
    const previousFocus = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const timer = window.setTimeout(() => panelRef.current?.focus(), 30)

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeCartDrawer()
        return
      }
      if (event.key !== 'Tab' || !panelRef.current) return
      const focusables = panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )
      if (focusables.length === 0) return
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      previousFocus?.focus?.()
    }
  }, [drawerOpen, closeCartDrawer])

  const suggestions = related
    .filter((product) => !inCartIds.has(product._id) && product._id !== lastAddedProductId && (product.stock ?? 0) > 0)
    .slice(0, SUGGESTION_LIMIT)

  const subtotal = cart?.subtotal ?? 0
  const couponDiscount = cart?.discountAmount ?? 0
  const promotionDiscount = cart?.promotionDiscount ?? 0
  const total = Math.max(0, subtotal - couponDiscount - promotionDiscount)
  // Server summary when available (accurate per-cart numbers); fall back to the live promo list.
  const bxgy = cart?.promotion?.buyXGetY ?? null
  const shipping = cart?.promotion?.freeShipping ?? null
  const bxgyPromo = bxgy ?? liveBxgy
  const shippingPromo = shipping ?? liveShipping
  // New promotion types (% off, buy X next at a discount) — only the ones touching this cart.
  const extraPromos = (cart?.promotion?.applied ?? []).filter(
    (p) =>
      p.type !== 'buyXGetY' &&
      (p.discount > 0 || (p.remaining ?? 0) > 0 || (p.type === 'bundleDiscount' && p.scope === 'all')),
  )
  const promoNames = (cart?.promotion?.applied ?? [])
    .filter((p) => p.discount > 0)
    .map((p) => (isAr ? p.nameAr : p.nameEn) || p.nameEn)
    .join(' · ')
  const shippingProgress =
    shipping && shipping.minSubtotal > 0
      ? Math.min(100, ((shipping.minSubtotal - shipping.remaining) / shipping.minSubtotal) * 100)
      : 0

  async function handleAddSuggestion(productId: string) {
    if (addingId) return
    setAddingId(productId)
    try {
      await addToCart(productId, 1)
    } catch {
      /* CartContext shows the error toast */
    } finally {
      setAddingId(null)
    }
  }

  const enterX = isAr ? '-100%' : '100%'

  return (
    <AnimatePresence>
      {drawerOpen && !hidden ? (
        <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-labelledby={titleId}>
          <motion.button
            type="button"
            tabIndex={-1}
            aria-label={t('cart.drawer.close')}
            className="absolute inset-0 bg-black/45 backdrop-blur-[1px]"
            onClick={closeCartDrawer}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.aside
            ref={panelRef}
            tabIndex={-1}
            className="absolute inset-y-0 end-0 flex w-[min(100%,26.5rem)] flex-col bg-card shadow-2xl outline-none sm:inset-y-2 sm:end-2 sm:rounded-3xl"
            initial={reduceMotion ? { opacity: 0 } : { x: enterX }}
            animate={reduceMotion ? { opacity: 1 } : { x: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { x: enterX }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
          >
            <header className="flex items-center justify-between gap-3 px-5 pb-3 pt-5">
              <h2 id={titleId} className="font-display text-2xl text-primary-text">
                {t('cart.drawer.title')}{' '}
                <span className="text-base text-secondary-text tabular-nums">({itemCount})</span>
              </h2>
              <button
                type="button"
                onClick={closeCartDrawer}
                aria-label={t('cart.drawer.close')}
                className={cn(
                  'flex size-10 items-center justify-center rounded-full border border-border-subtle text-primary-text transition-colors hover:bg-input',
                  focusRingClasses,
                )}
              >
                <X size={18} aria-hidden />
              </button>
            </header>

            <CartNoticesBanner className="mx-5 mb-3" />

            {cart?.reward && items.length > 0 && (
              <CartRewardBanner reward={cart.reward} className="mx-5 mb-3" />
            )}

            {/* Promotion progress */}
            {items.length > 0 && (bxgyPromo || shippingPromo || extraPromos.length > 0) ? (
              <div className="mx-5 mb-3 space-y-3 rounded-2xl border border-accent/25 bg-accent/5 p-3">
                {bxgyPromo ? (
                  <div className="flex items-start gap-2 text-sm">
                    <Gift size={17} className="mt-0.5 shrink-0 text-accent" aria-hidden />
                    <div className="min-w-0 flex-1">
                      <p className="text-primary-text">
                        {bxgy && bxgy.freeUnits > 0
                          ? t('cart.drawer.bxgyApplied', {
                              count: bxgy.freeUnits,
                              amount: formatCartPrice(bxgy.discount, locale),
                            })
                          : t('cart.drawer.bxgyHint', {
                              count: bxgy?.unitsToNextFree ?? bxgyPromo.buyQuantity ?? 1,
                              free: bxgyPromo.freeQuantity,
                            })}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-secondary-text">
                        {isAr ? bxgyPromo.nameAr : bxgyPromo.nameEn} ·{' '}
                        <PromoCountdown endDate={bxgyPromo.endDate} variant="inline" />
                      </p>
                    </div>
                  </div>
                ) : null}
                {extraPromos.map((p) => {
                  const Icon = p.type === 'percentOff' ? Percent : Layers
                  const line =
                    p.discount > 0
                      ? t('cart.drawer.promoSaved', { percent: p.discountPercent, amount: formatCartPrice(p.discount, locale) })
                      : p.type === 'percentOff'
                        ? t('cart.drawer.promoAddMore', { amount: formatCartPrice(p.remaining ?? 0, locale), percent: p.discountPercent })
                        : t('cart.drawer.bundleHint', { count: p.unitsToNext ?? p.buyQuantity ?? 1, percent: p.discountPercent })
                  return (
                    <div key={p._id} className="flex items-start gap-2 text-sm">
                      <Icon size={17} className="mt-0.5 shrink-0 text-accent" aria-hidden />
                      <div className="min-w-0 flex-1">
                        <p className="text-primary-text">{line}</p>
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-secondary-text">
                          {isAr ? p.nameAr : p.nameEn} · <PromoCountdown endDate={p.endDate} variant="inline" />
                        </p>
                      </div>
                    </div>
                  )
                })}
                {shipping ? (
                  <div className="text-sm">
                    <p className="flex items-center gap-2 text-primary-text">
                      <Truck size={17} className="shrink-0 text-accent" aria-hidden />
                      {shipping.qualifies
                        ? t('cart.drawer.freeShippingUnlocked')
                        : t('cart.drawer.freeShippingAway', {
                            amount: formatCartPrice(shipping.remaining, locale),
                          })}
                    </p>
                    <div
                      className="mt-2 h-1.5 overflow-hidden rounded-full bg-border-subtle"
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(shippingProgress)}
                      aria-label={t('cart.drawer.freeShippingProgress')}
                    >
                      <div
                        className="h-full rounded-full bg-button-primary transition-[width] duration-500 rtl:ms-auto"
                        style={{ width: `${shippingProgress}%` }}
                      />
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* The first priced line brings the offers and totals with it, so the list starts anew around them. */}
            <div key={hasLines ? 'lines' : 'empty'} className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">
              {!hasLines && !pendingLine ? (
                <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                  <span className="flex size-14 items-center justify-center rounded-full bg-accent/10 text-accent">
                    <ShoppingBag size={24} aria-hidden />
                  </span>
                  <p className="mt-4 font-serif text-lg text-primary-text">
                    {loading ? t('cart.drawer.loading') : t('cart.drawer.empty')}
                  </p>
                  {!loading && (
                    <Link
                      to={SHOP_PATH}
                      onClick={closeCartDrawer}
                      className={cn(
                        'mt-5 inline-flex min-h-11 items-center rounded-full bg-button-primary px-6 text-sm text-on-emphasis hover:bg-button-primary-hover',
                        focusRingClasses,
                      )}
                    >
                      {t('cart.drawer.shopNow')}
                    </Link>
                  )}
                </div>
              ) : (
                <ul className="flex flex-col gap-3" aria-label={t('cart.drawer.itemsAria')}>
                  {items.map((item) => (
                    <DrawerLine
                      key={item._id}
                      item={item}
                      busy={updatingItemId === item._id}
                      free={Boolean(cart?.reward?.productId && cart.reward.productId === item.product._id)}
                      onNavigate={closeCartDrawer}
                      onQuantity={(quantity) => void updateCartItem(item._id, quantity).catch(() => {})}
                      onRemove={() => void removeCartItem(item._id).catch(() => {})}
                    />
                  ))}
                  {pendingLine ? <li className="h-[104px] animate-pulse rounded-2xl bg-input/60" aria-hidden /> : null}
                </ul>
              )}

              {(hasLines || !loading) && suggestions.length > 0 && (
                <section className="mt-6" aria-labelledby={`${titleId}-related`}>
                  <h3 id={`${titleId}-related`} className="mb-3 font-serif text-base text-primary-text">
                    {t('cart.drawer.youMayAlsoLike')}
                  </h3>
                  <ul className="flex flex-col gap-2">
                    {suggestions.map((product) => {
                      const name = catalogDisplayName(product, locale, 'product')
                      const price = product.priceAfterDiscount ?? product.price
                      return (
                        <li key={product._id} className="flex items-center gap-3 rounded-2xl border border-border-subtle p-2.5">
                          <img
                            src={resolveProductImageUrl(product.images?.[0], 160) || PRODUCT_IMAGE_PLACEHOLDER}
                            alt=""
                            className="size-14 shrink-0 rounded-xl bg-input object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <Link
                              to={`${PRODUCTS_PATH}/${product.slug}`}
                              onClick={closeCartDrawer}
                              className={cn('line-clamp-1 text-sm text-primary-text hover:text-accent', focusRingClasses)}
                            >
                              {name}
                            </Link>
                            <p className="text-xs text-secondary-text">{formatCartPrice(price, locale)}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleAddSuggestion(product._id)}
                            disabled={addingId === product._id}
                            className={cn(
                              'inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary-text px-3.5 py-2 text-xs text-background transition-opacity hover:opacity-85 disabled:opacity-50',
                              focusRingClasses,
                            )}
                          >
                            <Plus size={13} aria-hidden />
                            {t('cart.drawer.add')}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              )}
            </div>

            {items.length > 0 && (
              <footer className="border-t border-border-subtle px-5 pb-5 pt-4">
                <dl className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-secondary-text">
                    <dt>{t('cart.drawer.subtotal')}</dt>
                    <dd className="tabular-nums">{formatCartPrice(subtotal, locale)}</dd>
                  </div>
                  {promotionDiscount > 0 && (
                    <DiscountSourceRow
                      compact
                      source="promotion"
                      label={t('cart.sources.promotion')}
                      detail={promoNames || undefined}
                      value={`−${formatCartPrice(promotionDiscount, locale)}`}
                    />
                  )}
                  {couponDiscount > 0 &&
                    (cart?.reward ? (
                      <DiscountSourceRow
                        compact
                        source="reward"
                        label={t('cart.sources.reward')}
                        detail={(isArabic ? cart.reward.nameAr : cart.reward.nameEn) || cart.reward.nameEn}
                        value={`−${formatCartPrice(couponDiscount, locale)}`}
                      />
                    ) : (
                      <DiscountSourceRow
                        compact
                        source="coupon"
                        label={t('cart.sources.coupon')}
                        detail={cart?.couponCode}
                        detailIsCode
                        value={`−${formatCartPrice(couponDiscount, locale)}`}
                      />
                    ))}
                  <div className="flex items-baseline justify-between pt-1">
                    <dt className="font-display text-lg text-primary-text">{t('cart.drawer.total')}</dt>
                    <dd className="font-display text-2xl tabular-nums text-primary-text">
                      {formatCartPrice(total, locale)}
                    </dd>
                  </div>
                </dl>
                <p className="mt-1 text-xs text-secondary-text">{t('cart.drawer.shippingNote')}</p>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <Link
                    to={CART_PATH}
                    onClick={closeCartDrawer}
                    className={cn(
                      'inline-flex min-h-12 items-center justify-center rounded-full border border-primary-text/80 text-sm text-primary-text transition-colors hover:bg-input',
                      focusRingClasses,
                    )}
                  >
                    {t('cart.drawer.viewCart')}
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      closeCartDrawer()
                      navigate(PAYMENT_PATH)
                    }}
                    className={cn(
                      'inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-button-primary text-sm text-on-emphasis transition-colors hover:bg-button-primary-hover',
                      focusRingClasses,
                    )}
                  >
                    <ShoppingBag size={16} aria-hidden />
                    {t('cart.drawer.checkout')}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={closeCartDrawer}
                  className={cn('mt-3 w-full text-center text-sm text-secondary-text underline-offset-4 hover:underline', focusRingClasses)}
                >
                  {t('cart.drawer.continueShopping')}
                </button>
              </footer>
            )}
          </motion.aside>
        </div>
      ) : null}
    </AnimatePresence>
  )
}
