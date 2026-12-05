// src/components/account/AccountOrdersContent.tsx
import { PackageSearch } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import type { MyOrdersGroup } from '../../api/orders'
import { SHOP_PATH } from '../../config/routes'
import { useAccountOrders } from '../../hooks/useAccountOrders'
import { cn } from '../../lib/cn'
import type { ApiOrder } from '../../types/order'
import { formatOrderReferenceId } from '../../utils/orderFormat'
import { FormMessage } from '../auth/FormMessage'
import { Button } from '../ui/Button'
import { Heading } from '../ui/Heading'
import { focusRingClasses } from '../ui/interactionStyles'
import { AccountOrderCard } from './AccountOrderCard'
import { CancelMyOrderDialog } from './CancelMyOrderDialog'

const FILTERS: ReadonlyArray<{ id: MyOrdersGroup | null; labelKey: string }> = [
  { id: null, labelKey: 'profile.orders.filters.all' },
  { id: 'active', labelKey: 'profile.orders.filters.active' },
  { id: 'delivered', labelKey: 'profile.orders.filters.delivered' },
  { id: 'cancelled', labelKey: 'profile.orders.filters.cancelled' },
  { id: 'returns', labelKey: 'profile.orders.filters.returns' },
]

function AccountOrdersSkeleton() {
  return (
    <div className="space-y-4" aria-hidden>
      {[0, 1, 2].map((index) => (
        <div key={index} className="h-52 animate-pulse rounded-3xl bg-surface-muted sm:h-48" />
      ))}
    </div>
  )
}

export function AccountOrdersContent() {
  const { t } = useTranslation()
  const {
    orders,
    loading,
    error,
    page,
    totalPages,
    canGoPrev,
    canGoNext,
    setPage,
    group,
    setGroup,
    reload,
    cancellingId,
    cancelOrder,
    annotationsByOrderId,
  } = useAccountOrders()

  const [cancelTarget, setCancelTarget] = useState<ApiOrder | null>(null)

  return (
    <div>
      <header className="mb-6">
        <Heading variant="page">{t('profile.orders.title')}</Heading>
        <p className="mt-2 text-sm text-secondary-text sm:text-base">{t('profile.orders.subtitle')}</p>
      </header>

      <div
        className="-mx-1 mb-6 flex gap-2 overflow-x-auto px-1 pb-1"
        role="group"
        aria-label={t('profile.orders.filters.aria')}
      >
        {FILTERS.map((filter) => {
          const selected = filter.id === group
          return (
            <button
              key={filter.id ?? 'all'}
              type="button"
              aria-pressed={selected}
              onClick={() => setGroup(filter.id)}
              className={cn(
                'shrink-0 rounded-full border px-4 py-2 text-sm transition-colors',
                focusRingClasses,
                selected
                  ? 'border-button-primary bg-button-primary text-on-emphasis'
                  : 'border-border-subtle text-secondary-text hover:border-button-primary hover:text-primary-text',
              )}
            >
              {t(filter.labelKey)}
            </button>
          )
        })}
      </div>

      {loading ? (
        <AccountOrdersSkeleton />
      ) : error ? (
        <div className="space-y-4" role="alert">
          <FormMessage message={error} />
          <Button type="button" variant="outline" onClick={() => reload()}>
            {t('profile.retry')}
          </Button>
        </div>
      ) : orders.length === 0 ? (
        <div className="flex min-h-[16rem] flex-col items-center justify-center rounded-3xl border border-dashed border-border-subtle px-6 py-10 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-accent/10 text-accent">
            <PackageSearch size={26} strokeWidth={1.5} aria-hidden />
          </span>
          <h2 className="mt-4 font-serif text-lg text-primary-text">
            {group ? t('profile.orders.emptyFilteredTitle') : t('profile.orders.emptyTitle')}
          </h2>
          <p className="mt-2 max-w-md text-sm text-secondary-text">
            {group ? t('profile.orders.emptyFiltered') : t('profile.orders.empty')}
          </p>
          {group ? (
            <Button type="button" variant="outline" pill className="mt-6" onClick={() => setGroup(null)}>
              {t('profile.orders.filters.showAll')}
            </Button>
          ) : (
            <Link to={SHOP_PATH} className="mt-6">
              <Button variant="primary" pill>
                {t('actions.continueShopping')}
              </Button>
            </Link>
          )}
        </div>
      ) : (
        <>
          <ul className="space-y-4" aria-label={t('profile.orders.listAria')}>
            {orders.map((order) => (
              <li key={order._id}>
                <AccountOrderCard
                  order={order}
                  annotations={
                    annotationsByOrderId.get(order._id) ?? {
                      returnRequest: null,
                      isReturnEligible: false,
                    }
                  }
                  cancelling={cancellingId === order._id}
                  onCancel={setCancelTarget}
                />
              </li>
            ))}
          </ul>

          {totalPages > 1 && (
            <nav
              className="mt-6 flex flex-wrap items-center justify-between gap-3"
              aria-label={t('profile.orders.paginationAria')}
            >
              <p className="text-sm text-secondary-text">
                {t('profile.orders.pageOf', { page, total: totalPages })}
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  pill
                  disabled={!canGoPrev}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
                  {t('profile.orders.prev')}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  pill
                  disabled={!canGoNext}
                  onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                >
                  {t('profile.orders.next')}
                </Button>
              </div>
            </nav>
          )}
        </>
      )}

      <CancelMyOrderDialog
        open={cancelTarget !== null}
        orderLabel={cancelTarget ? formatOrderReferenceId(cancelTarget) : null}
        submitting={cancellingId !== null}
        onClose={() => {
          if (cancellingId) return
          setCancelTarget(null)
        }}
        onConfirm={async (reason) => {
          if (!cancelTarget) return
          await cancelOrder(cancelTarget._id, reason)
          setCancelTarget(null)
        }}
      />
    </div>
  )
}
