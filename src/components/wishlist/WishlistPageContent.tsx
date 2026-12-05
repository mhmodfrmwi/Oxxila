// src/components/wishlist/WishlistPageContent.tsx
import { Heart, ShoppingBag, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { SHOP_PATH } from '../../config/routes'
import { useCart } from '../../context/CartContext'
import { useWishlist } from '../../context/WishlistContext'
import { cn } from '../../lib/cn'
import { formatCartPrice } from '../../utils/formatProductPrice'
import { mapWishlistItemsToRecommended } from '../../utils/wishlistMappers'
import { FormMessage } from '../auth/FormMessage'
import type { RecommendedProduct } from '../shop/recommended/recommendedProductsData'
import { Button } from '../ui/Button'
import { Heading } from '../ui/Heading'
import { focusRingClasses } from '../ui/interactionStyles'
import { ClearWishlistDialog } from './ClearWishlistDialog'

/** Account shell has a narrower content column than the standalone guest page. */
const gridClass = (embedded: boolean) =>
  cn(
    'grid grid-cols-2 gap-3 md:grid-cols-3',
    embedded ? 'xl:grid-cols-4' : 'lg:grid-cols-4 xl:grid-cols-5',
  )

function WishlistSkeleton({ embedded }: { embedded: boolean }) {
  return (
    <ul className={gridClass(embedded)} aria-hidden>
      {Array.from({ length: 6 }, (_, index) => (
        <li key={index} className="overflow-hidden rounded-2xl border border-border-subtle">
          <div className="aspect-[4/5] animate-pulse bg-surface-muted" />
          <div className="space-y-2 p-3">
            <div className="h-4 w-3/4 animate-pulse rounded bg-surface-muted" />
            <div className="h-4 w-1/3 animate-pulse rounded bg-surface-muted" />
            <div className="h-9 animate-pulse rounded-full bg-surface-muted" />
          </div>
        </li>
      ))}
    </ul>
  )
}

function WishlistEmptyState() {
  const { t } = useTranslation()

  return (
    <div
      className="flex min-h-[18rem] flex-col items-center justify-center rounded-3xl border border-dashed border-border-subtle px-6 py-12 text-center"
      role="status"
    >
      <span className="flex size-14 items-center justify-center rounded-full bg-accent/10 text-accent">
        <Heart size={26} strokeWidth={1.5} aria-hidden />
      </span>
      <h2 className="mt-4 font-serif text-lg text-primary-text">{t('wishlist.emptyTitle')}</h2>
      <p className="mt-2 max-w-sm text-sm text-secondary-text">{t('wishlist.emptyMessage')}</p>
      <Link to={SHOP_PATH} className="mt-6">
        <Button variant="primary" pill>
          {t('wishlist.shopCta')}
        </Button>
      </Link>
    </div>
  )
}

interface WishlistCardProps {
  product: RecommendedProduct
  removing: boolean
  adding: boolean
  inCart: boolean
  onRemove: () => void
  onAddToCart: () => void
}

function WishlistCard({ product, removing, adding, inCart, onRemove, onAddToCart }: WishlistCardProps) {
  const { t, i18n } = useTranslation()
  const outOfStock = typeof product.stock === 'number' && product.stock <= 0
  const lowStock = !outOfStock && typeof product.stock === 'number' && product.stock <= 5
  const hasDiscount = typeof product.originalPrice === 'number' && product.originalPrice > product.price
  const discountPercent = hasDiscount
    ? Math.round(((product.originalPrice! - product.price) / product.originalPrice!) * 100)
    : 0

  return (
    <article
      className={cn(
        'group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border-subtle bg-card transition-[border-color,box-shadow] hover:border-button-primary/40 hover:shadow-md',
        removing && 'pointer-events-none opacity-50',
      )}
    >
      <div className="relative overflow-hidden bg-input">
        <img
          src={product.image}
          alt={product.imageAlt}
          loading="lazy"
          className={cn(
            'aspect-[4/5] w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]',
            outOfStock && 'opacity-60 grayscale',
          )}
        />
        <div className="absolute inset-x-2 top-2 flex items-start justify-between gap-2">
          {hasDiscount ? (
            <span className="rounded-full bg-support-error px-2 py-0.5 text-[11px] font-semibold text-white tabular-nums">
              −{discountPercent}%
            </span>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onRemove}
            disabled={removing}
            aria-label={t('wishlist.removeNamed', { name: product.title })}
            title={t('wishlist.removeFromWishlist')}
            className={cn(
              'relative z-10 flex size-8 items-center justify-center rounded-full bg-card/95 text-button-primary shadow-sm transition-transform hover:scale-110',
              focusRingClasses,
            )}
          >
            <Heart size={15} strokeWidth={1.8} fill="currentColor" aria-hidden />
          </button>
        </div>
        {(outOfStock || lowStock) && (
          <span
            className={cn(
              'absolute bottom-2 start-2 rounded-full px-2 py-0.5 text-[11px]',
              outOfStock ? 'bg-card/95 text-secondary-text' : 'bg-support-warning/90 text-black',
            )}
          >
            {outOfStock ? t('wishlist.outOfStock') : t('wishlist.lowStock', { count: product.stock })}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-3">
        {product.brand ? (
          <p className="truncate text-[10px] uppercase tracking-[0.08em] text-secondary-text">{product.brand}</p>
        ) : null}
        <h2 className="mt-0.5 line-clamp-2 min-h-[2.5rem] font-serif text-sm leading-5 text-primary-text">
          {/* Stretched link: the whole card opens the product; buttons sit above it (z-10). */}
          <Link
            to={product.href}
            className={cn(
              'rounded-sm after:absolute after:inset-0 after:rounded-2xl after:content-[""]',
              focusRingClasses,
            )}
          >
            {product.title}
          </Link>
        </h2>
        <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
          <span className="font-serif text-base text-primary-text tabular-nums">
            {formatCartPrice(product.price, i18n.language)}
          </span>
          {hasDiscount && (
            <span className="text-xs text-secondary-text line-through tabular-nums">
              {formatCartPrice(product.originalPrice!, i18n.language)}
            </span>
          )}
        </p>

        <button
          type="button"
          onClick={onAddToCart}
          disabled={outOfStock || adding}
          className={cn(
            'relative z-10 mt-3 inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-full text-xs transition-colors sm:text-sm',
            focusRingClasses,
            outOfStock
              ? 'cursor-not-allowed bg-surface-muted text-secondary-text'
              : inCart
                ? 'border border-button-primary text-button-primary hover:bg-button-primary/10'
                : 'bg-button-primary text-on-emphasis hover:bg-button-primary-hover',
            adding && 'opacity-70',
          )}
        >
          <ShoppingBag size={15} strokeWidth={1.7} aria-hidden />
          {outOfStock
            ? t('wishlist.outOfStock')
            : adding
              ? t('wishlist.adding')
              : inCart
                ? t('wishlist.addAnother')
                : t('wishlist.addToCart')}
        </button>
      </div>
    </article>
  )
}

interface WishlistPageContentProps {
  /** Rendered inside the account shell (signed in) — skips the standalone heading spacing. */
  embedded?: boolean
}

export function WishlistPageContent({ embedded = false }: WishlistPageContentProps) {
  const { t } = useTranslation()
  const {
    items,
    itemCount,
    loading,
    error,
    pendingProductId,
    clearingWishlist,
    clearWishlist,
    removeItem,
  } = useWishlist()
  const { addToCart, getProductQuantity } = useCart()
  const [clearDialogOpen, setClearDialogOpen] = useState(false)
  const [clearError, setClearError] = useState<string | null>(null)
  const [addingId, setAddingId] = useState<string | null>(null)

  const products = useMemo(() => mapWishlistItemsToRecommended(items), [items])
  const hasItems = products.length > 0
  const ready = !loading && !error

  async function handleAddToCart(productId: string) {
    if (addingId) return
    setAddingId(productId)
    try {
      await addToCart(productId, 1)
    } catch {
      // CartContext already surfaces a toast for failures.
    } finally {
      setAddingId(null)
    }
  }

  return (
    <div className={cn(!embedded && 'container-content py-8 sm:py-10')}>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
        <div>
          <Heading variant="page">{t('wishlist.title')}</Heading>
          <p className="mt-2 text-sm text-secondary-text sm:text-base">
            {ready && hasItems ? t('wishlist.itemCount', { count: itemCount }) : t('wishlist.subtitle')}
          </p>
        </div>
        {ready && hasItems ? (
          <Button
            type="button"
            variant="ghost"
            pill
            disabled={clearingWishlist}
            onClick={() => {
              setClearError(null)
              setClearDialogOpen(true)
            }}
            className="gap-1.5 text-sm text-support-error hover:bg-support-error/10 hover:text-support-error"
          >
            <Trash2 size={15} aria-hidden />
            {t('wishlist.clear.action')}
          </Button>
        ) : null}
      </header>

      {loading ? (
        <WishlistSkeleton embedded={embedded} />
      ) : error ? (
        <FormMessage message={error} />
      ) : !hasItems ? (
        <WishlistEmptyState />
      ) : (
        <ul className={gridClass(embedded)}>
          {products.map((product) => (
            <li key={product.id}>
              <WishlistCard
                product={product}
                removing={pendingProductId === product.id}
                adding={addingId === product.id}
                inCart={getProductQuantity(product.id) > 0}
                onRemove={() => void removeItem(product.id)}
                onAddToCart={() => void handleAddToCart(product.id)}
              />
            </li>
          ))}
        </ul>
      )}

      <ClearWishlistDialog
        open={clearDialogOpen && hasItems}
        itemCount={itemCount}
        submitting={clearingWishlist}
        error={clearError}
        onError={setClearError}
        onClose={() => setClearDialogOpen(false)}
        onConfirm={async () => {
          await clearWishlist()
          setClearDialogOpen(false)
        }}
      />
    </div>
  )
}
