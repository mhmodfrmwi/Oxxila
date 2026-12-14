// src/components/admin/orders/B2BOrderDrawer.tsx
import { Loader2, MapPin, Plus, Search, UserRound, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getAdminCustomers } from '../../../api/admin/customers'
import { getAdminProducts } from '../../../api/admin/products'
import { useToast } from '../../../context/ToastContext'
import {
  toB2BSelectedCustomer,
  useB2BOrderDrawer,
  type B2BOrderLineItem,
  type B2BSelectedCustomer,
} from '../../../hooks/useB2BOrderDrawer'
import type { ApiAdminCustomerAddress } from '../../../types/adminCustomers'
import { cn } from '../../../lib/cn'
import { adminMenuItemClass, adminMenuPanelClass } from '../ui/adminMenuStyles'
import type { ApiAdminOrder } from '../../../types/adminOrders'
import type { ApiProduct } from '../../../types/catalog'
import { focusRingClasses } from '../../ui/interactionStyles'
import { Drawer } from '../ui/Drawer'
import { Select } from '../ui/Select'
import { adminButtonClasses } from '../ui/adminButtonStyles'

interface B2BOrderDrawerProps {
  open: boolean
  onClose: () => void
  onCreated: (order: ApiAdminOrder) => void
}

const fieldClass = cn(
  'w-full rounded-xl border border-primary-text/10 bg-card px-[13.6px] py-[10.4px]',
  'text-sm text-primary-text placeholder:text-primary-text/40',
  'focus:outline-none focus:ring-2 focus:ring-accent/40',
  'disabled:cursor-not-allowed disabled:opacity-60',
)

const labelClass = 'block text-xs font-medium leading-4 text-primary-text/60'

function FieldError({ message }: { message?: string }) {
  const { t } = useTranslation()
  if (!message) return null
  return (
    <p className="mt-1 text-xs text-support-error">
      {t(`admin.orders.b2b.errors.${message}`, { defaultValue: message })}
    </p>
  )
}

function ProductSearchField({
  item,
  onSelect,
}: {
  item: B2BOrderLineItem
  onSelect: (product: { _id: string; name: string; stock?: number } | null) => void
}) {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<ApiProduct[]>([])
  const [searching, setSearching] = useState(false)
  const [open, setOpen] = useState(false)
  const requestId = useRef(0)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const keyword = query.trim()
    if (!keyword) {
      setResults([])
      setSearching(false)
      return
    }
    const id = ++requestId.current
    setSearching(true)
    const handle = window.setTimeout(() => {
      void (async () => {
        try {
          const response = await getAdminProducts({ keyword, limit: 8 })
          if (id !== requestId.current) return
          setResults(response.data ?? [])
        } catch {
          if (id !== requestId.current) return
          setResults([])
        } finally {
          if (id === requestId.current) setSearching(false)
        }
      })()
    }, 300)
    return () => window.clearTimeout(handle)
  }, [query])

  useEffect(() => {
    function onClickOutside(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  if (item.productId) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-xl border border-primary-text/10 bg-card px-[13.6px] py-[10.4px]">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-primary-text">{item.productName}</p>
          {typeof item.productStock === 'number' ? (
            <p className="text-xs text-primary-text/40">
              {t('admin.orders.b2b.stockHint', { stock: item.productStock })}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => onSelect(null)}
          className={cn(
            'shrink-0 rounded-full p-1 text-primary-text/50 hover:bg-primary-text/10 hover:text-primary-text',
            focusRingClasses,
          )}
          aria-label={t('actions.cancel')}
        >
          <X size={13} aria-hidden />
        </button>
      </div>
    )
  }

  return (
    <div className="relative" ref={rootRef}>
      <div className="relative">
        <Search
          size={14}
          className="pointer-events-none absolute z-10 start-3 top-1/2 -translate-y-1/2 text-primary-text/30"
          aria-hidden
        />
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value)
            setOpen(true)
          }}
          placeholder={t('admin.orders.b2b.productSearchPlaceholder')}
          className={cn(fieldClass, 'ps-9')}
        />
      </div>
      {open && query.trim() ? (
        <div
          className={cn(
            adminMenuPanelClass,
            'absolute inset-x-0 top-full z-10 mt-2 max-h-64 overflow-y-auto',
          )}
        >
          {searching ? (
            <div className="flex items-center justify-center py-5">
              <Loader2 size={16} className="animate-spin text-primary-text/40" aria-hidden />
            </div>
          ) : results.length === 0 ? (
            <p className="px-3.5 py-3 text-sm text-primary-text/40">
              {t('admin.orders.b2b.productNotFound')}
            </p>
          ) : (
            results.map((product) => (
              <button
                key={product._id}
                type="button"
                onClick={() => {
                  onSelect({ _id: product._id, name: product.name, stock: product.stock })
                  setQuery('')
                  setOpen(false)
                }}
                className={cn(adminMenuItemClass(), 'justify-between')}
              >
                <span className="truncate">{product.name}</span>
                {typeof product.stock === 'number' ? (
                  <span className="shrink-0 text-xs text-primary-text/40">
                    {t('admin.orders.b2b.stockHint', { stock: product.stock })}
                  </span>
                ) : null}
              </button>
            ))
          )}
        </div>
      ) : null}
    </div>
  )
}

/** Search the website's registered customers by name, email or phone. */
function CustomerSearchField({
  selected,
  onSelect,
}: {
  selected: B2BSelectedCustomer | null
  onSelect: (customer: B2BSelectedCustomer | null) => void
}) {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<B2BSelectedCustomer[]>([])
  const [searching, setSearching] = useState(false)
  const [open, setOpen] = useState(false)
  const requestId = useRef(0)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const keyword = query.trim()
    if (!keyword) {
      setResults([])
      setSearching(false)
      return
    }
    const id = ++requestId.current
    setSearching(true)
    const handle = window.setTimeout(() => {
      void (async () => {
        try {
          const response = await getAdminCustomers({ keyword, limit: 8, role: 'user' })
          if (id !== requestId.current) return
          setResults((response.data ?? []).map(toB2BSelectedCustomer))
        } catch {
          if (id !== requestId.current) return
          setResults([])
        } finally {
          if (id === requestId.current) setSearching(false)
        }
      })()
    }, 300)
    return () => window.clearTimeout(handle)
  }, [query])

  useEffect(() => {
    function onClickOutside(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  if (selected) {
    return (
      <div className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-accent/30 bg-accent/5 px-[13.6px] py-[10.4px]">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">
            <UserRound size={16} aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-primary-text">{selected.name}</p>
            <p className="truncate text-xs text-primary-text/50" dir="ltr" style={{ textAlign: 'start' }}>
              {[selected.phone, selected.email].filter(Boolean).join(' · ')}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onSelect(null)}
          className={cn('shrink-0 text-xs font-semibold text-accent hover:opacity-80', focusRingClasses)}
        >
          {t('admin.orders.b2b.changeCustomer')}
        </button>
      </div>
    )
  }

  return (
    <div className="relative mt-2" ref={rootRef}>
      <div className="relative">
        <Search
          size={14}
          className="pointer-events-none absolute z-10 start-3 top-1/2 -translate-y-1/2 text-primary-text/30"
          aria-hidden
        />
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value)
            setOpen(true)
          }}
          placeholder={t('admin.orders.b2b.customerSearchPlaceholder')}
          aria-label={t('admin.orders.b2b.customerSearchPlaceholder')}
          className={cn(fieldClass, 'ps-9')}
          autoComplete="off"
        />
      </div>
      {open && query.trim() ? (
        <div className={cn(adminMenuPanelClass, 'absolute inset-x-0 top-full z-20 mt-2 max-h-64 overflow-y-auto')}>
          {searching ? (
            <div className="flex items-center justify-center py-5">
              <Loader2 size={16} className="animate-spin text-primary-text/40" aria-hidden />
            </div>
          ) : results.length === 0 ? (
            <p className="px-3.5 py-3 text-sm text-primary-text/40">{t('admin.orders.b2b.customerNotFound')}</p>
          ) : (
            results.map((customer) => (
              <button
                key={customer.id}
                type="button"
                onClick={() => {
                  onSelect(customer)
                  setQuery('')
                  setOpen(false)
                }}
                className={cn(adminMenuItemClass(), 'flex-col items-start gap-0.5')}
              >
                <span className="w-full truncate text-start font-medium">{customer.name}</span>
                <span className="w-full truncate text-xs text-primary-text/45" dir="ltr" style={{ textAlign: 'start' }}>
                  {[customer.phone, customer.email].filter(Boolean).join(' · ')}
                </span>
              </button>
            ))
          )}
        </div>
      ) : null}
    </div>
  )
}

function savedAddressLabel(address: ApiAdminCustomerAddress): string {
  return [address.label, address.governorate?.name, address.district?.name, address.addressLine]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(' · ')
}

export function B2BOrderDrawer({ open, onClose, onCreated }: B2BOrderDrawerProps) {
  const { t } = useTranslation()
  const toast = useToast()
  const formId = useId()

  const drawer = useB2BOrderDrawer({
    open,
    onCreated: (order) => {
      toast.success(t('admin.orders.b2b.success'))
      onCreated(order)
      onClose()
    },
  })

  const handleClose = () => {
    if (drawer.submitting) return
    onClose()
  }

  const footer = (
    <button
      type="submit"
      form={formId}
      disabled={drawer.submitting}
      className={cn(adminButtonClasses({ variant: 'primary', size: 'lg', fullWidth: true }))}
    >
      {drawer.submitting ? (
        <>
          <Loader2 size={13} className="animate-spin" aria-hidden />
          {t('admin.orders.b2b.submitting')}
        </>
      ) : (
        t('admin.orders.b2b.submit')
      )}
    </button>
  )

  return (
    <Drawer
      open={open}
      title={t('admin.orders.b2b.title')}
      description={t('admin.orders.b2b.subtitle')}
      onClose={handleClose}
      width="xl"
      footer={footer}
    >
      <form
        id={formId}
        className="flex flex-col gap-6"
        onSubmit={(event) => {
          event.preventDefault()
          void drawer.submit()
        }}
      >
        {drawer.submitError ? (
          <p
            className="rounded-xl border border-support-error/30 bg-support-error/10 px-4 py-3 text-sm text-support-error"
            role="alert"
          >
            {drawer.submitError}
          </p>
        ) : null}

        {/* Customer — a customer registered on the website, or a free-text name */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className={labelClass}>{t('admin.orders.b2b.customer')}</p>
            <div
              role="radiogroup"
              aria-label={t('admin.orders.b2b.customer')}
              className="inline-flex rounded-xl border border-primary-text/10 bg-primary-text/5 p-0.5"
            >
              {(['existing', 'new'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  role="radio"
                  aria-checked={drawer.customerMode === mode}
                  onClick={() => drawer.setCustomerMode(mode)}
                  className={cn(
                    'rounded-[10px] px-3 py-1.5 text-xs font-medium transition-colors',
                    drawer.customerMode === mode
                      ? 'bg-card text-primary-text shadow-sm'
                      : 'text-primary-text/50 hover:text-primary-text',
                    focusRingClasses,
                  )}
                >
                  {t(mode === 'existing' ? 'admin.orders.b2b.customerModeExisting' : 'admin.orders.b2b.customerModeNew')}
                </button>
              ))}
            </div>
          </div>

          {drawer.customerMode === 'existing' ? (
            <>
              <CustomerSearchField selected={drawer.selectedCustomer} onSelect={drawer.selectCustomer} />
              {drawer.selectedCustomer ? (
                <p className="mt-1.5 text-xs text-primary-text/45">{t('admin.orders.b2b.linkedHint')}</p>
              ) : null}
            </>
          ) : (
            <input
              id={`${formId}-customer`}
              type="text"
              value={drawer.customerName}
              onChange={(event) => drawer.setCustomerName(event.target.value)}
              placeholder={t('admin.orders.b2b.customerNamePlaceholder')}
              aria-label={t('admin.orders.b2b.customer')}
              className={cn(fieldClass, 'mt-2')}
              autoComplete="off"
            />
          )}
          <FieldError message={drawer.errors.customer} />
        </div>

        {/* Line items */}
        <div>
          <div className="flex items-center justify-between">
            <p className={labelClass}>{t('admin.orders.b2b.items')}</p>
            <button
              type="button"
              onClick={drawer.addItem}
              className={cn(
                'inline-flex items-center gap-1 text-xs font-semibold text-accent hover:opacity-80',
                focusRingClasses,
              )}
            >
              <Plus size={13} aria-hidden />
              {t('admin.orders.b2b.addItem')}
            </button>
          </div>
          <div className="mt-2 flex flex-col gap-3">
            {drawer.items.map((item, index) => (
              <div
                key={item.id}
                className="flex items-start gap-2 rounded-xl border border-primary-text/10 bg-primary-text/[0.03] p-3"
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <ProductSearchField
                    item={item}
                    onSelect={(product) => drawer.updateItemProduct(item.id, product)}
                  />
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <label className="text-[0.6875rem] text-primary-text/30">
                        {t('admin.orders.b2b.quantity')}
                      </label>
                      <input
                        type="number"
                        min={1}
                        step={1}
                        value={item.quantity}
                        onChange={(event) =>
                          drawer.updateItemQuantity(item.id, event.target.value)
                        }
                        className={cn(fieldClass, 'mt-1')}
                      />
                    </div>
                    <div className="flex-1">
                      <label className="text-[0.6875rem] text-primary-text/30">
                        {t('admin.orders.b2b.unitPriceOptional')}
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={item.unitPrice}
                        onChange={(event) =>
                          drawer.updateItemUnitPrice(item.id, event.target.value)
                        }
                        className={cn(fieldClass, 'mt-1')}
                      />
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => drawer.removeItem(item.id)}
                  disabled={drawer.items.length <= 1}
                  aria-label={t('admin.orders.b2b.removeItemAria', { index: index + 1 })}
                  className={cn(
                    'shrink-0 rounded-full p-1.5 text-primary-text/40 hover:bg-primary-text/10 hover:text-primary-text',
                    'disabled:cursor-not-allowed disabled:opacity-30',
                    focusRingClasses,
                  )}
                >
                  <X size={14} aria-hidden />
                </button>
              </div>
            ))}
          </div>
          <FieldError message={drawer.errors.items} />
        </div>

        {/* Address */}
        <div>
          <p className={labelClass}>{t('admin.orders.b2b.address')}</p>
          {drawer.customerMode === 'existing' && drawer.selectedCustomer?.addresses.length ? (
            <div className="mt-2 flex flex-col gap-1.5">
              <p className="text-[0.6875rem] text-primary-text/30">{t('admin.orders.b2b.savedAddress')}</p>
              {drawer.selectedCustomer.addresses.map((address, index) => (
                <button
                  key={address._id ?? index}
                  type="button"
                  onClick={() => drawer.applySavedAddress(address)}
                  className={cn(
                    'flex w-full items-start gap-2 rounded-xl border px-3 py-2 text-start text-xs transition-colors',
                    drawer.governorateId === address.governorate?.id &&
                      drawer.addressLine === (address.addressLine ?? '')
                      ? 'border-accent/40 bg-accent/10 text-primary-text'
                      : 'border-primary-text/10 bg-card text-primary-text/70 hover:border-accent/30',
                    focusRingClasses,
                  )}
                >
                  <MapPin size={13} aria-hidden className="mt-0.5 shrink-0 text-accent" />
                  <span className="min-w-0">{savedAddressLabel(address)}</span>
                </button>
              ))}
            </div>
          ) : null}
          <div className="mt-3 flex flex-col gap-3">

            <div className="flex gap-3">
              <div className="flex-1">
                <label className="text-[0.6875rem] text-primary-text/30">
                  {t('admin.orders.b2b.governorate')}
                </label>
                <Select
                  value={drawer.governorateId}
                  onValueChange={(next) => drawer.setGovernorateId(next)}
                  triggerClassName="mt-1"
                  placeholder={t('admin.orders.b2b.governoratePlaceholder')}
                  options={[
                    { value: '', label: t('admin.orders.b2b.governoratePlaceholder') },
                    ...drawer.governorates.map((gov) => ({
                      value: gov._id,
                      label: gov.name,
                    })),
                  ]}
                />
              </div>
              {drawer.hasDistricts ? (
                <div className="flex-1">
                  <label className="text-[0.6875rem] text-primary-text/30">
                    {t('admin.orders.b2b.district')}
                  </label>
                  <Select
                    value={drawer.districtId}
                    disabled={!drawer.governorateId || drawer.zonesLoading}
                    onValueChange={(next) => drawer.setDistrictId(next)}
                    triggerClassName="mt-1"
                    placeholder={t('admin.orders.b2b.districtPlaceholder')}
                    options={[
                      { value: '', label: t('admin.orders.b2b.districtPlaceholder') },
                      ...drawer.districts.map((district) => ({
                        value: district._id,
                        label: district.name,
                      })),
                    ]}
                  />
                </div>
              ) : null}
            </div>
            <div>
              <label className="text-[0.6875rem] text-primary-text/30">
                {t('admin.orders.b2b.addressLine')}
              </label>
              <textarea
                value={drawer.addressLine}
                onChange={(event) => drawer.setAddressLine(event.target.value)}
                rows={2}
                className={cn(fieldClass, 'mt-1 resize-none')}
              />
            </div>
          </div>
          <FieldError message={drawer.errors.address} />
        </div>

        {/* Coupon / free shipping / mark paid */}
        <div>
          <label className={labelClass} htmlFor={`${formId}-coupon`}>
            {t('admin.orders.b2b.couponCode')}
          </label>
          <input
            id={`${formId}-coupon`}
            type="text"
            value={drawer.couponCode}
            onChange={(event) => drawer.setCouponCode(event.target.value.toUpperCase())}
            className={cn(fieldClass, 'mt-2')}
          />
        </div>

        <div className="flex flex-col gap-3">
          <label className="flex items-center justify-between gap-3 rounded-xl border border-primary-text/10 bg-card px-4 py-3">
            <span className="text-sm text-primary-text">{t('admin.orders.b2b.freeShipping')}</span>
            <input
              type="checkbox"
              checked={drawer.freeShipping}
              onChange={(event) => drawer.setFreeShipping(event.target.checked)}
              className="size-4 accent-accent"
            />
          </label>
          <label className="flex items-center justify-between gap-3 rounded-xl border border-primary-text/10 bg-card px-4 py-3">
            <span className="text-sm text-primary-text">{t('admin.orders.b2b.markPaid')}</span>
            <input
              type="checkbox"
              checked={drawer.markPaid}
              onChange={(event) => drawer.setMarkPaid(event.target.checked)}
              className="size-4 accent-accent"
            />
          </label>
        </div>
      </form>
    </Drawer>
  )
}
