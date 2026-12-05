// src/components/returns/ReturnHistoryCard.tsx
import { Truck } from 'lucide-react'
import { memo } from 'react'
import { useTranslation } from 'react-i18next'
import type { ReturnRequest } from '../../api/returns'
import { cn } from '../../lib/cn'
import {
  formatReturnDate,
  formatReturnRefund,
  formatReturnRequestId,
  getReturnLogisticsLabel,
  getReturnOrderId,
  getReturnTrackingNumber,
  getReturnTrackingStatusLabel,
} from '../../utils/returnTracking'
import { ReturnMosaicCard } from './ReturnMosaicCard'
import { ReturnTimeline } from './ReturnTimeline'

interface ReturnHistoryCardProps {
  returnRequest: ReturnRequest
}

function shortOrderCode(orderId: string) {
  return `OX-${orderId.slice(-5).toUpperCase()}`
}

function ReturnHistoryCardComponent({ returnRequest }: ReturnHistoryCardProps) {
  const { t, i18n } = useTranslation()
  const logistics = getReturnLogisticsLabel(returnRequest)
  const trackingNumber = getReturnTrackingNumber(returnRequest)
  const trackingStatus =
    getReturnTrackingStatusLabel(returnRequest) ||
    (trackingNumber ? t('returnsHistory.pickupRequested') : null)
  const orderId = getReturnOrderId(returnRequest)

  const logisticsDisplay =
    logistics ??
    (returnRequest.refundStatus === 'pending'
      ? t('returnsHistory.status.pending')
      : t('returnsHistory.logisticsPending'))

  return (
    <article className="overflow-hidden rounded-3xl border border-border-subtle bg-card">
      <div className="p-4 sm:p-5">
        <header className="flex items-start gap-3 sm:gap-4">
          <ReturnMosaicCard items={returnRequest.items} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-serif text-base text-primary-text sm:text-lg" dir="ltr">
                  {formatReturnRequestId(returnRequest._id)}
                </p>
                <p className="mt-0.5 text-xs text-secondary-text">
                  {formatReturnDate(returnRequest.createdAt, i18n.language)}
                  {orderId ? (
                    <>
                      <span aria-hidden> · </span>
                      {t('returnsHistory.orderRef', { order: shortOrderCode(orderId) })}
                    </>
                  ) : null}
                </p>
              </div>
              <span
                className={cn(
                  'returns-history-badge',
                  `returns-history-badge--${returnRequest.refundStatus}`,
                )}
              >
                {t(`returnsHistory.status.${returnRequest.refundStatus}`)}
              </span>
            </div>
            <ul className="mt-2.5 flex flex-wrap gap-1.5">
              {returnRequest.items.map((item) => (
                <li
                  key={item.orderItemId}
                  className="max-w-full truncate rounded-full bg-input px-2.5 py-1 text-xs text-primary-text"
                >
                  {item.name}
                  {item.variant ? ` · ${item.variant}` : ''}{' '}
                  <span className="text-secondary-text">×{item.quantity}</span>
                </li>
              ))}
            </ul>
          </div>
        </header>

        <div className="mt-5 rounded-2xl bg-input/50 px-2 py-4 sm:px-4">
          <ReturnTimeline refundStatus={returnRequest.refundStatus} />
        </div>

        <dl className="mt-4 grid grid-cols-3 gap-3 text-sm">
          <div className="min-w-0">
            <dt className="text-xs text-secondary-text">{t('returnsHistory.reason')}</dt>
            <dd className="mt-0.5 truncate text-primary-text">{t(`returns.reasons.${returnRequest.reason}`)}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs text-secondary-text">{t('returnsHistory.logistics')}</dt>
            <dd className="mt-0.5 truncate text-primary-text">{logisticsDisplay}</dd>
          </div>
          <div className="min-w-0 text-end">
            <dt className="text-xs text-secondary-text">{t('returnsHistory.refund')}</dt>
            <dd className="mt-0.5 font-serif text-base text-accent tabular-nums">
              {formatReturnRefund(returnRequest.refundAmount)}
            </dd>
          </div>
        </dl>
      </div>

      {trackingNumber && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle bg-input/40 px-4 py-3 text-xs sm:px-5">
          <span className="inline-flex items-center gap-2 text-primary-text">
            <Truck size={15} strokeWidth={1.75} aria-hidden className="text-accent" />
            <span dir="auto">
              {t('returnsHistory.trackingLabel', {
                carrier: logistics ?? 'Bosta',
                number: trackingNumber,
              })}
            </span>
          </span>
          {trackingStatus && <span className="text-secondary-text">{trackingStatus}</span>}
        </div>
      )}
    </article>
  )
}

export const ReturnHistoryCard = memo(ReturnHistoryCardComponent)
