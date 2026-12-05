// src/components/layout/WishlistPopover.tsx
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Heart, X } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import { WISHLIST_PATH } from '../../config/routes'
import { useWishlist } from '../../context/WishlistContext'
import { cn } from '../../lib/cn'
import { formatCartPrice } from '../../utils/formatProductPrice'
import { mapWishlistItemsToRecommended } from '../../utils/wishlistMappers'
import { focusRingClasses } from '../ui/interactionStyles'

const PREVIEW_LIMIT = 4
const HOVER_OPEN_MS = 120
const HOVER_CLOSE_MS = 220

/**
 * Header heart: hover (desktop) or click opens a small preview of the latest saved products,
 * with quick remove and "See all". Phones keep the plain link (the header has no room for it).
 */
export function WishlistPopover() {
  const { t, i18n } = useTranslation()
  const { pathname } = useLocation()
  const { items, itemCount, loading, pendingProductId, removeItem } = useWishlist()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const hoverTimer = useRef<number | undefined>(undefined)
  const panelId = useId()

  // Newest first — the API appends, so reverse a copy.
  const preview = useMemo(
    () => mapWishlistItemsToRecommended([...items].reverse()).slice(0, PREVIEW_LIMIT),
    [items],
  )

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!open) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setOpen(false)
      rootRef.current?.querySelector<HTMLElement>('[data-wishlist-trigger]')?.focus()
    }
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousedown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousedown', onPointerDown)
    }
  }, [open])

  useEffect(() => () => window.clearTimeout(hoverTimer.current), [])

  function scheduleOpen(next: boolean) {
    window.clearTimeout(hoverTimer.current)
    hoverTimer.current = window.setTimeout(() => setOpen(next), next ? HOVER_OPEN_MS : HOVER_CLOSE_MS)
  }

  const badge =
    itemCount > 0 ? (
      <span className="absolute -end-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-button-primary px-1 text-[11px] font-bold leading-none text-on-emphasis ring-2 ring-background">
        {itemCount > 99 ? '99+' : itemCount}
      </span>
    ) : null

  return (
    <div
      ref={rootRef}
      className="relative hidden sm:block"
      onMouseEnter={(event) => {
        if (event.nativeEvent instanceof PointerEvent && event.nativeEvent.pointerType === 'touch') return
        scheduleOpen(true)
      }}
      onMouseLeave={() => scheduleOpen(false)}
    >
      <button
        type="button"
        data-wishlist-trigger
        onClick={() => {
          window.clearTimeout(hoverTimer.current)
          setOpen((value) => !value)
        }}
        aria-expanded={open}
        aria-controls={panelId}
        aria-haspopup="dialog"
        aria-label={t('wishlist.popover.trigger', { count: itemCount })}
        className={cn(
          'relative flex size-11 shrink-0 items-center justify-center rounded-full text-icon-primary transition-colors hover:bg-input',
          open && 'bg-input',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
        )}
      >
        {/* Saved items: brand-coloured filled heart (was solid black); empty: clean outline. */}
        <Heart
          size={24}
          strokeWidth={1.75}
          aria-hidden
          fill={itemCount > 0 ? 'currentColor' : 'none'}
          className={itemCount > 0 ? 'text-button-primary' : undefined}
        />
        {badge}
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            id={panelId}
            role="dialog"
            aria-label={t('wishlist.popover.title')}
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute end-0 top-[calc(100%+0.5rem)] z-50 w-80 origin-top-right overflow-hidden rounded-3xl border border-border-subtle bg-card shadow-xl rtl:origin-top-left"
          >
            <div className="flex items-center justify-between border-b border-border-subtle px-4 py-3">
              <p className="font-serif text-base text-primary-text">
                {t('wishlist.popover.title')}{' '}
                <span className="text-sm text-secondary-text tabular-nums">({itemCount})</span>
              </p>
            </div>

            {loading && items.length === 0 ? (
              <div className="space-y-3 p-4" aria-hidden>
                {[0, 1].map((index) => (
                  <div key={index} className="flex items-center gap-3">
                    <div className="size-14 animate-pulse rounded-xl bg-surface-muted" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 w-3/4 animate-pulse rounded bg-surface-muted" />
                      <div className="h-3 w-1/3 animate-pulse rounded bg-surface-muted" />
                    </div>
                  </div>
                ))}
              </div>
            ) : preview.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-8 text-center">
                <span className="flex size-12 items-center justify-center rounded-full bg-accent/10 text-accent">
                  <Heart size={20} aria-hidden />
                </span>
                <p className="mt-3 text-sm text-primary-text">{t('wishlist.emptyTitle')}</p>
                <p className="mt-1 text-xs text-secondary-text">{t('wishlist.popover.emptyHint')}</p>
              </div>
            ) : (
              <ul className="max-h-[22rem] divide-y divide-border-subtle overflow-y-auto">
                {preview.map((product) => (
                  <li key={product.id} className="group relative flex items-center gap-3 px-4 py-3 hover:bg-input/60">
                    <img
                      src={product.image}
                      alt=""
                      className="size-14 shrink-0 rounded-xl bg-input object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <Link
                        to={product.href}
                        className={cn(
                          'line-clamp-2 text-sm leading-5 text-primary-text after:absolute after:inset-0 after:content-[""] group-hover:text-accent',
                          focusRingClasses,
                        )}
                      >
                        {product.title}
                      </Link>
                      <p className="mt-0.5 text-xs text-secondary-text tabular-nums">
                        {formatCartPrice(product.price, i18n.language)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void removeItem(product.id)}
                      disabled={pendingProductId === product.id}
                      aria-label={t('wishlist.removeNamed', { name: product.title })}
                      className={cn(
                        'relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full text-secondary-text transition-colors hover:bg-support-error/10 hover:text-support-error disabled:opacity-40',
                        focusRingClasses,
                      )}
                    >
                      <X size={15} aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="border-t border-border-subtle p-3">
              <Link
                to={WISHLIST_PATH}
                className={cn(
                  'flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-button-primary text-sm text-on-emphasis transition-colors hover:bg-button-primary-hover',
                  focusRingClasses,
                )}
              >
                {itemCount > PREVIEW_LIMIT
                  ? t('wishlist.popover.seeAllCount', { count: itemCount })
                  : t('wishlist.popover.seeAll')}
                <ArrowRight size={16} aria-hidden className="rtl:-scale-x-100" />
              </Link>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}
