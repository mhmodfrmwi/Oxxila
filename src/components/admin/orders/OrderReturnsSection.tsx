// src/components/admin/orders/OrderReturnsSection.tsx
import { ArrowUpRight, RotateCcw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { getAdminReturns } from '../../../api/admin/returns'
import { ADMIN_RETURNS_PATH } from '../../../config/routes'
import { useAdminPermissions } from '../../../hooks/useAdminPermissions'
import { isAbortError } from '../../../lib/isAbortError'
import { cn } from '../../../lib/cn'
import type { ApiAdminOrderItem } from '../../../types/adminOrders'
import type { ApiAdminReturn } from '../../../types/adminReturns'
import {
  formatAdminReturnDate,
  formatAdminReturnMoney,
  formatReturnShortId,
  returnStatusBadgeTone,
} from '../../../utils/adminReturnsFormat'
import { focusRingClasses } from '../../ui/interactionStyles'
import { AdminButton } from '../ui/AdminButton'
import { Skeleton } from '../ui/Skeleton'
import { StatusBadge } from '../ui/StatusBadge'
import { RecordReturnDialog } from './RecordReturnDialog'

interface OrderReturnsSectionProps {
  orderId: string
  items: readonly ApiAdminOrderItem[]
  /** Delivered, in full or after a partial return: goods can come back. */
  returnable: boolean
}

/**
 * Order drawer: return requests filed against this order (`GET /returns?order=`).
 * Renders nothing without `returns.read`, or when there are no returns and none can be recorded.
 */
export function OrderReturnsSection({ orderId, items, returnable }: OrderReturnsSectionProps) {
  const { t, i18n } = useTranslation()
  const locale = i18n.language
  const { can } = useAdminPermissions()
  const allowed = can('returns', 'read')
  const canRecord = returnable && can('returns', 'create')
  const [recording, setRecording] = useState(false)
  const [version, setVersion] = useState(0)
  const [returns, setReturns] = useState<ApiAdminReturn[]>([])
  const [loading, setLoading] = useState(allowed)

  useEffect(() => {
    if (!allowed) return
    const controller = new AbortController()
    setLoading(true)

    getAdminReturns({ order: orderId, sort: '-createdAt', limit: 10 }, { signal: controller.signal })
      .then((response) => setReturns(response.data ?? []))
      .catch((error) => {
        if (!isAbortError(error)) setReturns([])
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [allowed, orderId, version])

  if (!allowed) return null
  if (loading) return <Skeleton className="h-28 w-full rounded-3xl" />
  const record = canRecord ? (
    <AdminButton type="button" variant="secondary" className="self-start" onClick={() => setRecording(true)}>
      <RotateCcw size={14} aria-hidden />
      {t('admin.orders.details.returns.record.button')}
    </AdminButton>
  ) : null
  const dialog = recording ? <RecordReturnDialog orderId={orderId} items={items} onClose={() => setRecording(false)} onDone={() => setVersion((v) => v + 1)} /> : null
  if (returns.length === 0) return record ? <>{record}{dialog}</> : null

  return (
    <section
      className="flex flex-col gap-4 rounded-3xl border border-[rgb(163_148_255_/_0.25)] bg-[rgb(163_148_255_/_0.06)] p-5"
      aria-labelledby={`order-returns-${orderId}`}
    >
      <h3
        id={`order-returns-${orderId}`}
        className="flex items-center gap-2 text-sm font-bold text-primary-text"
      >
        <RotateCcw size={15} className="text-accent" aria-hidden />
        {t('admin.orders.details.returns.title', { count: returns.length })}
      </h3>

      <ul className="flex flex-col gap-3">
        {returns.map((entry) => (
          <li
            key={entry._id}
            className="flex flex-col gap-3 rounded-2xl border border-primary-text/10 bg-card p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-primary-text">
                <span className="font-semibold">{formatReturnShortId(entry._id)}</span>
                <span className="text-primary-text/50">
                  {' '}
                  · {formatAdminReturnDate(entry.createdAt, locale)}
                </span>
              </p>
              <StatusBadge tone={returnStatusBadgeTone(entry.refundStatus)}>
                {t(`admin.returns.status.${entry.refundStatus}`, {
                  defaultValue: entry.refundStatus,
                })}
              </StatusBadge>
            </div>

            <p className="text-sm text-primary-text/80">
              <span className="text-primary-text/50">{t('admin.orders.details.returns.reason')}: </span>
              {t(`admin.returns.reason.${entry.reason}`, { defaultValue: entry.reason })}
            </p>

            <ul className="flex flex-col gap-1 text-sm text-primary-text/80">
              {entry.items.map((item) => (
                <li key={item.orderItemId} className="flex justify-between gap-3">
                  <span className="min-w-0 truncate">{item.name}</span>
                  <span className="shrink-0 tabular-nums text-primary-text/50">×{item.quantity}</span>
                </li>
              ))}
            </ul>

            <div className="flex items-center justify-between gap-3 border-t border-primary-text/10 pt-3">
              <span className="text-sm font-semibold tabular-nums text-accent">
                {formatAdminReturnMoney(entry.refundAmount, locale)}
              </span>
              <Link
                to={`${ADMIN_RETURNS_PATH}?open=${encodeURIComponent(entry._id)}`}
                className={cn(
                  'inline-flex items-center gap-1 rounded-lg text-xs font-medium text-accent hover:text-accent-soft',
                  focusRingClasses,
                )}
              >
                {t('admin.orders.details.returns.open')}
                <ArrowUpRight size={13} aria-hidden className="rtl:-scale-x-100" />
              </Link>
            </div>
          </li>
        ))}
      </ul>
      {record}
      {dialog}
    </section>
  )
}
