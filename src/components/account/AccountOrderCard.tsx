// src/components/account/AccountOrderCard.tsx
import { ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { RETURNS_HISTORY_PATH, returnRequestPath, trackOrderPath } from '../../config/routes'
import type { AccountOrderAnnotations } from '../../hooks/useAccountOrders'
import { cn } from '../../lib/cn'
import type { ApiOrder, ApiOrderItemPreview } from '../../types/order'
import { formatCartPrice } from '../../utils/formatProductPrice'
import {
  canCancelOrder,
  formatOrderDate,
  formatOrderReferenceId,
  getOrderItemCount,
  orderStatusBadgeTone,
  type OrderStatusBadgeTone,
} from '../../utils/orderFormat'
import { PRODUCT_IMAGE_PLACEHOLDER, resolveProductImageUrl } from '../../utils/productImage'
import { focusRingClasses } from '../ui/interactionStyles'

const orderBadgeToneClasses: Record<OrderStatusBadgeTone, string> = {
  success: 'bg-support-success/10 text-support-success',
  warning: 'bg-support-warning/15 text-support-warning',
  danger: 'bg-support-error/10 text-support-error',
  info: 'bg-support-info/15 text-support-info',
  neutral: 'bg-surface-muted text-secondary-text',
}

const actionBase = cn(
  'relative z-10 inline-flex min-h-10 items-center justify-center rounded-full px-5 text-sm transition-colors',
  focusRingClasses,
)
const primaryAction = cn(actionBase, 'bg-button-primary text-on-emphasis hover:bg-button-primary-hover')
const secondaryAction = cn(
  actionBase,
  'border border-border-subtle text-primary-text hover:border-button-primary hover:text-accent',
)

interface AccountOrderCardProps {
  order: ApiOrder
  annotations: AccountOrderAnnotations
  cancelling: boolean
  onCancel: (order: ApiOrder) => void
}

function previewName(item: ApiOrderItemPreview, isAr: boolean) {
  return (isAr ? item.nameAr : item.nameEn) || item.name
}

export function AccountOrderCard({ order, annotations, cancelling, onCancel }: AccountOrderCardProps) {
  const { t, i18n } = useTranslation()
  const isAr = i18n.language.startsWith('ar')
  const detailsPath = trackOrderPath(order._id)
  const itemCount = getOrderItemCount(order)
  const previews = order.itemPreviews ?? []
  const overflow = Math.max(0, itemCount - previews.length)
  const canCancel = canCancelOrder(order)
  const { returnRequest, isReturnEligible } = annotations

  const statusLabel = t(`checkout.track.status.${order.orderStatus}`, {
    defaultValue: order.orderStatusLabel || order.orderStatus,
  })

  const returnDeadline =
    isReturnEligible && !returnRequest && order.returnWindowEndsAt
      ? formatOrderDate(order.returnWindowEndsAt, i18n.language)
      : null

  return (
    <article className="group relative rounded-3xl border border-border-subtle bg-card p-4 transition-colors hover:border-button-primary/50 sm:p-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-serif text-base text-primary-text sm:text-lg">
            {/* Stretched link: the card opens order details; action buttons sit above it (z-10). */}
            <Link
              to={detailsPath}
              className={cn(
                'rounded-sm after:absolute after:inset-0 after:z-0 after:rounded-3xl after:content-[""]',
                focusRingClasses,
              )}
            >
              {t('profile.orders.orderNumber', { id: formatOrderReferenceId(order) })}
            </Link>
          </h2>
          <p className="mt-1 text-xs text-secondary-text sm:text-sm">
            {formatOrderDate(order.createdAt, i18n.language)}
            <span aria-hidden> · </span>
            {t('profile.orders.itemCount', { count: itemCount })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {returnRequest && (
            <span
              className={cn(
                'inline-flex items-center rounded-full px-3 py-1 text-xs',
                orderBadgeToneClasses.info,
              )}
            >
              {t('profile.orders.returnBadge')}
            </span>
          )}
          <span
            className={cn(
              'inline-flex items-center rounded-full px-3 py-1 text-xs',
              orderBadgeToneClasses[orderStatusBadgeTone(order.orderStatus)],
            )}
          >
            {statusLabel}
          </span>
        </div>
      </header>

      <div className="mt-4 flex items-center justify-between gap-4">
        <ul className="flex min-w-0 items-center" aria-label={t('profile.orders.items')}>
          {previews.map((item, index) => {
            const name = previewName(item, isAr)
            return (
              <li
                key={`${order._id}-${index}`}
                className="-ms-2 first:ms-0"
                style={{ zIndex: previews.length - index }}
              >
                <img
                  src={resolveProductImageUrl(item.image, 160) || PRODUCT_IMAGE_PLACEHOLDER}
                  alt={name}
                  title={name}
                  loading="lazy"
                  className="relative size-12 rounded-2xl border-2 border-card bg-input object-cover sm:size-14"
                />
              </li>
            )
          })}
          {overflow > 0 && (
            <li className="-ms-2 first:ms-0">
              <span className="relative flex size-12 items-center justify-center rounded-2xl border-2 border-card bg-input text-xs text-secondary-text sm:size-14">
                +{overflow}
              </span>
            </li>
          )}
        </ul>

        <div className="shrink-0 text-end">
          <p className="text-xs text-secondary-text">{t('profile.orders.total')}</p>
          <p className="font-serif text-lg text-primary-text">{formatCartPrice(order.totalPrice)}</p>
        </div>
      </div>

      <footer className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
        <p className="text-xs text-secondary-text">
          {returnDeadline ? t('profile.orders.returnUntil', { date: returnDeadline }) : null}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          {canCancel && (
            <button
              type="button"
              className={cn(secondaryAction, 'hover:border-support-error hover:text-support-error')}
              disabled={cancelling}
              onClick={() => onCancel(order)}
            >
              {cancelling ? t('profile.orders.cancelling') : t('checkout.track.cancelOrder')}
            </button>
          )}

          {returnRequest ? (
            <Link to={RETURNS_HISTORY_PATH} className={secondaryAction}>
              {t('profile.orders.viewReturn')}
            </Link>
          ) : isReturnEligible ? (
            <Link to={returnRequestPath(order._id)} className={secondaryAction}>
              {t('profile.orders.returnItems')}
            </Link>
          ) : null}

          <Link to={detailsPath} className={cn(primaryAction, 'gap-1')}>
            {canCancel ? t('checkout.confirmation.trackOrder') : t('profile.orders.viewDetails')}
            <ChevronRight size={16} aria-hidden className="rtl:-scale-x-100" />
          </Link>
        </div>
      </footer>
    </article>
  )
}
