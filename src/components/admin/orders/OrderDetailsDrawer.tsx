// src/components/admin/orders/OrderDetailsDrawer.tsx
import { CouponSourceBadge } from '../coupons/CouponSourceBadge'
import { FileText, Loader2, MessageCircle, Phone, XCircle } from 'lucide-react'
import { useCallback, useId, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../../context/ToastContext'
import { useOrderAssign } from '../../../hooks/useOrderAssign'
import { useOrderDetailsDrawer } from '../../../hooks/useOrderDetailsDrawer'
import { cn } from '../../../lib/cn'
import {
  canAdminCancelOrder,
  formatAdminOrderAddress,
  formatAdminOrderCarrierLabel,
  formatAdminOrderDate,
  formatAdminOrderMoney,
  resolveOrderDetailsPhase,
  orderStatusBadgeTone,
  whatsappLinkForPhone,
} from '../../../utils/adminOrdersFormat'
import type { AdminOrderDetail } from '../../../types/adminOrders'
import { printAdminOrderInvoice, type OrderInvoiceLabels } from '../../../utils/printAdminOrderInvoice'
import { AdminButton } from '../ui/AdminButton'
import { focusRingClasses } from '../../ui/interactionStyles'
import { Drawer } from '../ui/Drawer'
import { EmptyState } from '../ui/EmptyState'
import { GlassCard } from '../ui/GlassCard'
import { Select } from '../ui/Select'
import { Skeleton } from '../ui/Skeleton'
import { StatusBadge } from '../ui/StatusBadge'
import { AuditMeta } from '../ui/AuditMeta'
import { CancelOrderDialog } from './CancelOrderDialog'
import { OrderAssignPanel } from './OrderAssignPanel'
import { OrderProgressStepper } from './OrderProgressStepper'
import { OrderReturnsSection } from './OrderReturnsSection'
import { adminButtonClasses } from '../ui/adminButtonStyles'

interface OrderDetailsDrawerProps {
  open: boolean
  orderId: string | null
  onClose: () => void
  /** Notifies the Orders list to reload after an assign or status update. */
  onOrderChanged?: () => void
}

const MANUAL_STATUSES = [
  'processing',
  'shipped',
  'out_for_delivery',
  'failed_attempt',
  'delivered',
  'returned',
  'cancelled',
] as const

function buildOrderInvoiceLabels(
  t: (key: string) => string,
  order: AdminOrderDetail,
): OrderInvoiceLabels {
  const p = (key: string) => t(`admin.orders.details.invoicePrint.${key}`)
  const statusKey = `admin.orders.orderStatus.${order.orderStatus}`
  const orderStatus = t(statusKey)
  return {
    documentTitle: p('documentTitle'),
    brand: p('brand'),
    invoice: p('invoice'),
    order: p('order'),
    orderNumber: p('orderNumber'),
    date: p('date'),
    billTo: p('billTo'),
    shipTo: p('shipTo'),
    customer: p('customer'),
    name: p('name'),
    address: p('address'),
    phone: p('phone'),
    email: p('email'),
    items: p('items'),
    itemsCount: p('itemsCount'),
    product: p('product'),
    qty: p('qty'),
    unitPrice: p('unitPrice'),
    lineTotal: p('lineTotal'),
    subtotal: p('subtotal'),
    shipping: p('shipping'),
    free: p('free'),
    discount: p('discount'),
    couponDiscount: p('couponDiscount'),
    offersDiscount: p('offersDiscount'),
    pointsCredit: p('pointsCredit'),
    storeCredit: p('storeCredit'),
    totalSavings: p('totalSavings'),
    coupon: p('coupon'),
    total: p('total'),
    payment: p('payment'),
    paymentMethod: p('paymentMethod'),
    paymentStatus: p('paymentStatus'),
    orderStatus: p('orderStatus'),
    carrier: p('carrier'),
    carrierNotSelected: p('carrierNotSelected'),
    tracking: p('tracking'),
    orderDetails: p('orderDetails'),
    notProvided: p('notProvided'),
    contactUs: p('contactUs'),
    thankYou: p('thankYou'),
    thankYouSub: p('thankYouSub'),
    print: p('print'),
    download: p('download'),
    printFailed: p('printFailed'),
    languageEnglish: p('languageEnglish'),
    languageArabic: p('languageArabic'),
    paymentMethodValue: paymentMethodLabel(order, t),
    paymentStatusValue: paymentStatusText(order, t),
    orderStatusValue: orderStatus === statusKey ? order.orderStatusLabel : orderStatus,
  }
}

const fieldClass = cn(
  'w-full appearance-none rounded-xl border border-primary-text/10 bg-card px-[17px] py-[13px]',
  'text-sm text-primary-text placeholder:text-primary-text/40',
  'focus:outline-none focus:ring-2 focus:ring-accent/40',
  'disabled:cursor-not-allowed disabled:opacity-60',
)

const labelClass = 'block text-xs font-medium leading-4 text-primary-text/60'

/** "Cash on delivery" / "Card · Stripe", in the dashboard language. */
function paymentMethodLabel(order: AdminOrderDetail, t: (key: string) => string): string {
  if (order.paymentMethod === 'cod') return t('admin.orders.details.paymentMethods.cod')
  if (order.paymentMethod === 'card') {
    const provider = order.paymentProvider
      ? ` · ${order.paymentProvider.charAt(0).toUpperCase()}${order.paymentProvider.slice(1)}`
      : ''
    return `${t('admin.orders.details.paymentMethods.card')}${provider}`
  }
  return order.paymentSummary
}

/** Unpaid cash orders read "collect on delivery" rather than a bare "pending". */
function paymentStatusText(order: AdminOrderDetail, t: (key: string) => string): string {
  if (order.paymentMethod === 'cod' && order.paymentStatus !== 'paid' && order.paymentStatus !== 'refunded') {
    return t('admin.orders.details.collectOnDelivery')
  }
  const key = `admin.orders.paymentStatus.${order.paymentStatus}`
  const label = t(key)
  return label === key ? order.paymentStatusLabel : label
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <p className="text-sm leading-5 text-primary-text">
      <span className="text-primary-text/50">{label}: </span>
      {children}
    </p>
  )
}

function OrderDetailsSkeleton() {
  return (
    <div className="flex flex-col gap-8" aria-busy="true" aria-live="polite">
      <GlassCard className="space-y-4 rounded-3xl border border-primary-text/10 bg-card p-[25px]" padding="none">
        <div className="flex items-center gap-4">
          <Skeleton className="size-12 rounded-2xl" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
        <Skeleton className="h-24 w-full rounded-xl" />
      </GlassCard>
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-11 w-full rounded-xl" />
      <Skeleton className="h-20 w-full rounded-2xl" />
    </div>
  )
}

export function OrderDetailsDrawer({
  open,
  orderId,
  onClose,
  onOrderChanged,
}: OrderDetailsDrawerProps) {
  const { t, i18n } = useTranslation()
  const locale = i18n.language
  const toast = useToast()
  const trackingFormId = useId()
  const { order, loading, error, reload } = useOrderDetailsDrawer({ open, orderId })
  const [cancelOpen, setCancelOpen] = useState(false)

  const handleOrderUpdated = useCallback(() => {
    reload()
  }, [reload])

  const assign = useOrderAssign({
    open,
    orderId,
    onOrderUpdated: handleOrderUpdated,
  })

  const handleAssign = async () => {
    const ok = await assign.submitAssign()
    if (ok) {
      toast.success(t('admin.orders.details.assign.success'))
      onOrderChanged?.()
    }
  }

  const handleManualStatus = async () => {
    const ok = await assign.submitManualStatus()
    if (ok) {
      toast.success(t('admin.orders.details.manualStatus.success'))
      onOrderChanged?.()
    }
  }

  const handleCancelled = useCallback(() => {
    setCancelOpen(false)
    reload()
    onOrderChanged?.()
  }, [onOrderChanged, reload])

  const handlePrintInvoice = useCallback(() => {
    if (!order) return
    const opened = printAdminOrderInvoice(
      order,
      {
        en: buildOrderInvoiceLabels(i18n.getFixedT('en'), order),
        ar: buildOrderInvoiceLabels(i18n.getFixedT('ar'), order),
      },
      locale,
    )
    if (!opened) {
      toast.error(t('admin.orders.details.invoicePrint.printFailed'))
    }
  }, [i18n, locale, order, t, toast])

  const phase = order ? resolveOrderDetailsPhase(order) : null
  const canCancel = order ? canAdminCancelOrder(order.orderStatus) : false
  const statusLabel = order
    ? t(`admin.orders.orderStatus.${order.orderStatus}`, {
        defaultValue: order.orderStatusLabel,
      })
    : ''

  const title = order
    ? t('admin.orders.details.title', { id: order.orderNumber })
    : t('admin.orders.details.titleFallback')

  const primaryBusy =
    phase === 'assign' ? assign.submitting : assign.manualSubmitting

  const footer =
    order && !loading && !error ? (
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-primary-text/40">
            {t('admin.orders.details.totalAmount')}
          </span>
          <span className="text-lg font-bold leading-7 text-accent">
            {formatAdminOrderMoney(order.totalPrice, locale)}
          </span>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={handlePrintInvoice}
            title={t('admin.orders.details.invoicePrint.hint')}
            className={cn(
              'inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border border-primary-text/10 bg-card px-4 py-3 text-sm font-medium text-primary-text',
              'transition-colors hover:bg-primary-text/10',
              focusRingClasses,
            )}
          >
            <FileText size={13} aria-hidden />
            {t('admin.orders.details.invoice')}
          </button>
          <button
            type="button"
            disabled={!canCancel || primaryBusy}
            title={canCancel ? undefined : t('admin.orders.cancel.unavailable')}
            onClick={() => setCancelOpen(true)}
            className={cn(
              'inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border border-[rgba(255,100,103,0.25)] bg-[rgba(255,100,103,0.1)] px-4 py-3 text-sm font-medium text-support-error',
              'transition-colors hover:bg-[rgba(255,100,103,0.18)]',
              'disabled:cursor-not-allowed disabled:opacity-50',
              focusRingClasses,
            )}
          >
            <XCircle size={13} aria-hidden />
            {t('admin.orders.cancel.action')}
          </button>
        </div>
        {phase === 'assign' ? (
          <button
            type="button"
            disabled={assign.submitting || assign.loading || Boolean(assign.loadError)}
            onClick={() => void handleAssign()}
            className={cn(adminButtonClasses({ variant: 'primary', size: 'lg', fullWidth: true }))}
          >
            {assign.submitting ? (
              <>
                <Loader2 size={13} className="animate-spin" aria-hidden />
                {t('admin.orders.details.assign.submitting')}
              </>
            ) : (
              t('admin.orders.details.assign.submit')
            )}
          </button>
        ) : null}
        {phase === 'tracking' ? (
          <button
            type="button"
            disabled={assign.manualSubmitting}
            onClick={() => void handleManualStatus()}
            className={cn(adminButtonClasses({ variant: 'primary', size: 'lg', fullWidth: true }))}
          >
            {assign.manualSubmitting ? (
              <>
                <Loader2 size={13} className="animate-spin" aria-hidden />
                {t('admin.orders.details.manualStatus.submitting')}
              </>
            ) : (
              t('admin.orders.details.manualStatus.submit')
            )}
          </button>
        ) : null}
      </div>
    ) : undefined

  return (
    <>
      <Drawer
        open={open}
        title={title}
        description={t('admin.orders.details.subtitle')}
        onClose={onClose}
        width="order"
        footer={footer}
      >
        {loading && !order ? <OrderDetailsSkeleton /> : null}

        {!loading && error ? (
          <EmptyState
            bare
            title={t('admin.orders.details.loadErrorTitle')}
            description={error}
            action={
              <AdminButton type="button" variant="secondary" onClick={reload}>
                {t('admin.orders.retry')}
              </AdminButton>
            }
          />
        ) : null}

        {!loading && !error && !order ? (
          <EmptyState
            bare
            title={t('admin.orders.details.emptyTitle')}
            description={t('admin.orders.details.emptyDescription')}
          />
        ) : null}

        {order && !error ? (
          <div className={cn('flex flex-col gap-8', loading && 'opacity-60')}>
            <GlassCard
              className="flex flex-col gap-4 rounded-3xl border border-primary-text/10 bg-card p-[25px]"
              padding="none"
            >
              <div className="flex items-center gap-4">
                {order.customerAvatar ? (
                  <img
                    src={order.customerAvatar}
                    alt=""
                    className="size-12 shrink-0 rounded-2xl object-cover"
                  />
                ) : (
                  <span
                    className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[rgba(163,148,255,0.2)] text-sm font-bold text-accent"
                    aria-hidden
                  >
                    {order.customerInitials}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-bold leading-6 text-primary-text">
                    {order.customerName}
                  </p>
                  <p className="truncate text-xs leading-4 text-primary-text/40">
                    {typeof order.userOrdersCount === 'number'
                      ? t('admin.orders.details.ordersCount', {
                          count: order.userOrdersCount,
                        })
                      : t('admin.orders.details.customer')}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-3 border-t border-primary-text/10 pt-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm leading-6 text-primary-text">
                    <span className="text-[0.6875rem] font-semibold text-primary-text/40">
                      {t('admin.orders.details.orderLabel')}
                    </span>{' '}
                    <span className="font-semibold">{order.orderNumber}</span>
                    {order.pr ? (
                      <StatusBadge tone="info" className="ms-2" title={order.pr.label}>
                        {t('admin.orders.pr.badge')}
                      </StatusBadge>
                    ) : null}
                  </p>
                  <StatusBadge tone={orderStatusBadgeTone(order.orderStatus)}>
                    {statusLabel}
                  </StatusBadge>
                </div>
                <DetailRow label={t('admin.orders.details.date')}>
                  <time dateTime={order.createdAt}>
                    {formatAdminOrderDate(order.createdAt, locale)}
                  </time>
                </DetailRow>
                <DetailRow label={t('admin.orders.details.customer')}>
                  {order.customerName}
                </DetailRow>
                <DetailRow label={t('admin.orders.details.phone')}>
                  {order.customerPhone ? (
                    <span className="inline-flex flex-wrap items-center gap-2">
                      <a
                        href={`tel:${order.customerPhone}`}
                        dir="ltr"
                        className="font-semibold text-primary-text underline-offset-2 hover:underline"
                      >
                        {order.customerPhone}
                      </a>
                      <a
                        href={`tel:${order.customerPhone}`}
                        className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-2 py-0.5 text-xs font-medium text-accent hover:bg-accent/20"
                      >
                        <Phone size={12} aria-hidden />
                        {t('admin.orders.details.call')}
                      </a>
                      {whatsappLinkForPhone(order.customerPhone) ? (
                        <a
                          href={whatsappLinkForPhone(order.customerPhone) ?? undefined}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-full bg-support-success/10 px-2 py-0.5 text-xs font-medium text-support-success hover:bg-support-success/20"
                        >
                          <MessageCircle size={12} aria-hidden />
                          {t('admin.orders.details.whatsapp')}
                        </a>
                      ) : null}
                    </span>
                  ) : (
                    <span className="text-primary-text/45 italic">{t('admin.orders.details.phoneMissing')}</span>
                  )}
                </DetailRow>
                {order.customerEmail ? (
                  <DetailRow label={t('admin.orders.details.email')}>
                    <span dir="ltr">{order.customerEmail}</span>
                  </DetailRow>
                ) : null}
                <DetailRow label={t('admin.orders.details.address')}>
                  {formatAdminOrderAddress(order)}
                </DetailRow>
                <DetailRow label={t('admin.orders.details.carrier')}>
                  <span
                    className={
                      order.hasAssignedCarrier && order.carrierName
                        ? undefined
                        : 'text-primary-text/45 italic'
                    }
                  >
                    {formatAdminOrderCarrierLabel(
                      order,
                      t('admin.orders.details.carrierNotSelected'),
                    )}
                  </span>
                </DetailRow>
                {order.trackingNumber ? (
                  <DetailRow label={t('admin.orders.details.tracking')}>
                    {order.trackingNumber}
                  </DetailRow>
                ) : null}
                <DetailRow label={t('admin.orders.details.payment')}>
                  {paymentMethodLabel(order, t)}
                  <span className="text-primary-text/50"> · {paymentStatusText(order, t)}</span>
                </DetailRow>
                {order.couponCode ? (
                  <DetailRow label={t('admin.orders.details.coupon')}>
                    <span className="inline-flex flex-wrap items-center gap-2">
                      <span dir="ltr" className="font-mono font-semibold">{order.couponCode}</span>
                      <CouponSourceBadge source={order.couponSource} />
                      {order.discountAmount > 0 ? (
                        <span className="text-primary-text/50">
                          −{formatAdminOrderMoney(order.discountAmount, locale)}
                        </span>
                      ) : null}
                    </span>
                  </DetailRow>
                ) : null}
                <DetailRow label={t('admin.orders.details.total')}>
                  {formatAdminOrderMoney(order.totalPrice, locale)}
                  <span className="text-primary-text/50">
                    {' '}
                    ·{' '}
                    {t('admin.orders.details.itemsCount', {
                      count: order.items.length,
                    })}
                  </span>
                </DetailRow>
              </div>
            </GlassCard>

            <AuditMeta audit={order.audit} />

            <OrderReturnsSection orderId={order.id} items={order.items} returnable={['delivered', 'partially_returned'].includes(order.orderStatus)} />

            <OrderProgressStepper
              trackingSteps={order.trackingSteps}
              orderStatus={order.orderStatus}
            />

            {phase === 'assign' ? (
              <OrderAssignPanel assign={assign} orderStatusLabel={statusLabel} />
            ) : null}

            {phase === 'apiAssigned' ? (
              <div className="flex flex-col gap-4">
                <div>
                  <label className={labelClass} htmlFor={`${trackingFormId}-carrier-ro`}>
                    {t('admin.orders.details.assign.carrier')}
                  </label>
                  <input
                    id={`${trackingFormId}-carrier-ro`}
                    type="text"
                    disabled
                    value={order.carrierName ?? order.shippingMethodName}
                    className={cn(fieldClass, 'mt-2')}
                  />
                </div>
                <p className="rounded-xl border border-primary-text/10 bg-card px-4 py-3 text-xs text-primary-text/50">
                  {t('admin.orders.details.manualStatus.bostaNote')}
                </p>
              </div>
            ) : null}

            {phase === 'tracking' ? (
              <div className="flex flex-col gap-4">
                {assign.manualError ? (
                  <p
                    className="rounded-xl border border-support-error/30 bg-support-error/10 px-4 py-3 text-sm text-support-error"
                    role="alert"
                  >
                    {assign.manualError}
                  </p>
                ) : null}
                <div>
                  <label className={labelClass} htmlFor={`${trackingFormId}-status`}>
                    {t('admin.orders.details.orderStatus')}
                  </label>
                  <Select
                    id={`${trackingFormId}-status`}
                    value={assign.manualStatus}
                    disabled={assign.manualSubmitting}
                    onValueChange={(next) =>
                      assign.setManualStatus(
                        next as (typeof MANUAL_STATUSES)[number],
                      )
                    }
                    triggerClassName="mt-2"
                    options={MANUAL_STATUSES.map((status) => ({
                      value: status,
                      label: t(`admin.orders.orderStatus.${status}`),
                    }))}
                  />
                </div>
              </div>
            ) : null}

            <section className="flex w-full flex-col gap-4" aria-labelledby="order-items-heading">
              <h3 id="order-items-heading" className="text-sm font-bold leading-5 text-primary-text">
                {t('admin.orders.details.items')}
              </h3>

              {order.items.length === 0 ? (
                <EmptyState
                  bare
                  className="py-6"
                  title={t('admin.orders.details.itemsEmpty')}
                />
              ) : (
                <ul className="flex flex-col gap-3">
                  {order.items.map((item, index) => (
                    <li
                      key={`${item.product}-${index}`}
                      className="flex items-center gap-4 rounded-2xl border border-primary-text/10 bg-card p-[17px]"
                    >
                      <div className="size-12 shrink-0 overflow-hidden rounded-xl bg-primary-text/10 p-1">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt=""
                            className="size-full rounded-lg object-cover"
                          />
                        ) : (
                          <div className="size-full rounded-lg bg-card" aria-hidden />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold leading-4 text-primary-text">
                          {item.name}
                        </p>
                        <p className="text-[0.6875rem] leading-4 text-primary-text/40">
                          {t('admin.orders.details.itemMeta', {
                            qty: item.quantity,
                            price: formatAdminOrderMoney(item.price, locale),
                          })}
                        </p>
                        {item.bundle?.length ? (
                          <p className="mt-1 text-[0.6875rem] leading-4 text-secondary-text">
                            {t('admin.orders.details.bundleHolds', {
                              items: item.bundle
                                .map((part) => `${(locale.startsWith('ar') ? part.nameAr : part.nameEn) || part.nameEn || part.nameAr} ×${part.quantity * item.quantity}`)
                                .join(locale.startsWith('ar') ? '، ' : ', '),
                            })}
                          </p>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        ) : null}
      </Drawer>

      <CancelOrderDialog
        key={order?.id ?? 'cancel-order'}
        open={cancelOpen}
        orderId={order?.id ?? null}
        orderNumber={order?.orderNumber ?? null}
        onClose={() => setCancelOpen(false)}
        onCancelled={handleCancelled}
      />
    </>
  )
}
