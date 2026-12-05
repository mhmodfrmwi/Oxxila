// src/components/account/ReturnsSettingsTab.tsx
import { ArrowLeft, Clock3, History, PackageCheck, RotateCcw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router-dom'
import { getEligibleReturnOrders, type EligibleReturnOrder } from '../../api/returns'
import { RETURNS_HISTORY_PATH } from '../../config/routes'
import { ApiError } from '../../lib/api'
import { cn } from '../../lib/cn'
import { formatCartPrice } from '../../utils/formatProductPrice'
import { formatOrderDate } from '../../utils/orderFormat'
import { PRODUCT_IMAGE_PLACEHOLDER, resolveProductImageUrl } from '../../utils/productImage'
import { FormMessage } from '../auth/FormMessage'
import { ReturnsPageContent } from '../returns/ReturnsPageContent'
import { Button } from '../ui/Button'
import { focusRingClasses } from '../ui/interactionStyles'

const RETURN_WINDOW_DAYS_FALLBACK = 14
const PREVIEW_IMAGES = 3

function orderCode(id: string) {
  return `OX-${id.slice(-5).toUpperCase()}`
}

function EligibleOrdersSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2" aria-hidden>
      {[0, 1, 2, 3].map((index) => (
        <div key={index} className="h-44 animate-pulse rounded-3xl bg-surface-muted" />
      ))}
    </div>
  )
}

/**
 * Settings → "Request a return".
 *  Step 1: delivered orders still inside the return window.
 *  Step 2 (`?order=<id>`): the full return form with that order pre-selected.
 */
export function ReturnsSettingsTab() {
  const { t, i18n } = useTranslation()
  const locale = i18n.language
  const [searchParams, setSearchParams] = useSearchParams()
  const selectedOrderId = searchParams.get('order')
  const [orders, setOrders] = useState<EligibleReturnOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)
  // Captured with each load so "days left" stays pure during render.
  const [loadedAt, setLoadedAt] = useState(0)

  useEffect(() => {
    if (selectedOrderId) return
    let cancelled = false
    setLoading(true)
    getEligibleReturnOrders({ limit: 50 })
      .then((response) => {
        if (cancelled) return
        setOrders(response.data ?? [])
        setLoadedAt(Date.now())
        setError(null)
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : t('returns.loadFailed'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [selectedOrderId, reloadToken, t])

  function setOrder(orderId: string | null) {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      if (orderId) next.set('order', orderId)
      else next.delete('order')
      return next
    })
  }

  if (selectedOrderId) {
    return (
      <div>
        <button
          type="button"
          onClick={() => setOrder(null)}
          className={cn(
            'mb-5 inline-flex items-center gap-2 rounded-full text-sm text-secondary-text hover:text-primary-text',
            focusRingClasses,
          )}
        >
          <ArrowLeft size={16} aria-hidden className="rtl:-scale-x-100" />
          {t('settings.returns.backToOrders')}
        </button>
        <ReturnsPageContent embedded />
      </div>
    )
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-accent/5 px-4 py-3 text-sm text-secondary-text">
        <span className="inline-flex items-center gap-2">
          <Clock3 size={16} className="text-accent" aria-hidden />
          {t('settings.returns.windowNote', {
            days: orders[0]?.returnWindowDays ?? RETURN_WINDOW_DAYS_FALLBACK,
          })}
        </span>
        <Link
          to={RETURNS_HISTORY_PATH}
          className={cn('inline-flex items-center gap-1.5 text-accent hover:underline', focusRingClasses)}
        >
          <History size={15} aria-hidden />
          {t('settings.returns.history')}
        </Link>
      </div>

      {loading ? (
        <EligibleOrdersSkeleton />
      ) : error ? (
        <div className="space-y-4" role="alert">
          <FormMessage message={error} />
          <Button type="button" variant="outline" onClick={() => setReloadToken((token) => token + 1)}>
            {t('profile.retry')}
          </Button>
        </div>
      ) : orders.length === 0 ? (
        <div className="flex min-h-[14rem] flex-col items-center justify-center rounded-3xl border border-dashed border-border-subtle px-6 py-10 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-accent/10 text-accent">
            <PackageCheck size={26} strokeWidth={1.5} aria-hidden />
          </span>
          <h3 className="mt-4 font-serif text-lg text-primary-text">{t('returns.emptyTitle')}</h3>
          <p className="mt-2 max-w-md text-sm text-secondary-text">{t('returns.emptyMessage')}</p>
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2" aria-label={t('settings.returns.ordersAria')}>
          {orders.map((order) => {
            const returnable = order.items.filter((item) => item.returnableQuantity > 0)
            const units = returnable.reduce((sum, item) => sum + item.returnableQuantity, 0)
            const daysLeft = order.returnWindowEndsAt
              ? Math.max(0, Math.ceil((new Date(order.returnWindowEndsAt).getTime() - loadedAt) / 86_400_000))
              : Math.max(0, (order.returnWindowDays ?? RETURN_WINDOW_DAYS_FALLBACK) - (order.daysSinceDelivery ?? 0))
            const urgent = daysLeft <= 3
            const disabled = returnable.length === 0
            return (
              <li key={order._id}>
                <article
                  className={cn(
                    'flex h-full flex-col rounded-3xl border border-border-subtle bg-card p-4 transition-colors sm:p-5',
                    !disabled && 'hover:border-button-primary/50',
                    disabled && 'opacity-60',
                  )}
                >
                  <header className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-serif text-base text-primary-text">
                        {t('profile.orders.orderNumber', { id: orderCode(order._id) })}
                      </p>
                      <p className="mt-0.5 text-xs text-secondary-text">
                        {t('settings.returns.deliveredOn', {
                          date: formatOrderDate(order.deliveredAt, locale),
                        })}
                      </p>
                    </div>
                    <span
                      className={cn(
                        'shrink-0 rounded-full px-2.5 py-1 text-xs',
                        urgent ? 'bg-support-warning/15 text-support-warning' : 'bg-support-success/10 text-support-success',
                      )}
                    >
                      {t('settings.returns.daysLeft', { count: daysLeft })}
                    </span>
                  </header>

                  <div className="mt-4 flex items-center gap-3">
                    <div className="flex">
                      {order.items.slice(0, PREVIEW_IMAGES).map((item, index) => (
                        <img
                          key={item.orderItemId}
                          src={resolveProductImageUrl(item.image, 160) || PRODUCT_IMAGE_PLACEHOLDER}
                          alt={item.name}
                          title={item.name}
                          className="-ms-2 size-12 rounded-xl border-2 border-card bg-input object-cover first:ms-0"
                          style={{ zIndex: PREVIEW_IMAGES - index }}
                        />
                      ))}
                      {order.items.length > PREVIEW_IMAGES && (
                        <span className="-ms-2 flex size-12 items-center justify-center rounded-xl border-2 border-card bg-input text-xs text-secondary-text">
                          +{order.items.length - PREVIEW_IMAGES}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 text-xs text-secondary-text">
                      <p className="line-clamp-1 text-sm text-primary-text">{order.items[0]?.name}</p>
                      <p>
                        {disabled
                          ? t('settings.returns.nothingLeft')
                          : t('settings.returns.returnableUnits', { count: units })}
                        <span aria-hidden> · </span>
                        {formatCartPrice(order.totalPrice, locale)}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => setOrder(order._id)}
                    className={cn(
                      'mt-4 inline-flex min-h-10 items-center justify-center gap-2 self-stretch rounded-full text-sm transition-colors sm:self-end sm:px-5',
                      focusRingClasses,
                      disabled
                        ? 'cursor-not-allowed bg-surface-muted text-secondary-text'
                        : 'bg-button-primary text-on-emphasis hover:bg-button-primary-hover',
                    )}
                  >
                    <RotateCcw size={15} aria-hidden />
                    {t('settings.returns.start')}
                  </button>
                </article>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
