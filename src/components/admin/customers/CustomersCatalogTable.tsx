// src/components/admin/customers/CustomersCatalogTable.tsx
import { BadgeCheck, ChevronRight, KeyRound, Pencil, Trash2 } from 'lucide-react'
import { useMemo, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { AdminCustomerRow } from '../../../types/adminCustomers'
import {
  formatCustomerDate,
  formatCustomerMoney,
  formatUnavailableMetric,
} from '../../../utils/adminCustomersFormat'
import { cn } from '../../../lib/cn'
import { focusRingClasses } from '../../ui/interactionStyles'
import { DataTable, type DataTableColumn } from '../ui/DataTable'
import { StatusBadge } from '../ui/StatusBadge'

interface CustomersCatalogTableProps {
  customers: readonly AdminCustomerRow[]
  loading?: boolean
  emptyTitle: string
  emptyDescription?: string
  emptyAction?: ReactNode
  showingCount: number
  totalCount: number
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
  togglingCustomerId?: string | null
  deletingCustomerId?: string | null
  onOpenCustomer?: (customerId: string) => void
  onEditCustomer?: (customer: AdminCustomerRow) => void
  onDeleteCustomer?: (customer: AdminCustomerRow) => void
  onChangePassword?: (customer: AdminCustomerRow) => void
  onToggleActive?: (customerId: string, active: boolean) => void
}

function ActiveSwitch({
  checked,
  label,
  disabled,
  onToggle,
}: {
  checked: boolean
  label: string
  disabled?: boolean
  onToggle?: () => void
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled}
      className={cn(
        'relative inline-flex h-5 w-9 shrink-0 rounded-full border transition-colors',
        checked ? 'border-accent/40 bg-accent' : 'border-primary-text/15 bg-primary-text/15',
        'disabled:pointer-events-none disabled:opacity-50',
        focusRingClasses,
      )}
      role="switch"
      aria-checked={checked}
      aria-busy={disabled || undefined}
      aria-label={label}
      title={label}
    >
      <span
        className={cn(
          'absolute top-0.5 start-0.5 size-4 rounded-full bg-white shadow transition-transform',
          checked && 'translate-x-4 rtl:-translate-x-4',
        )}
        aria-hidden
      />
    </button>
  )
}

/** "5 دقايق" / "3 days ago" style, from an ISO date. */
function relativeTime(iso: string, locale: string): string {
  const diffSeconds = (new Date(iso).getTime() - Date.now()) / 1000
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  const abs = Math.abs(diffSeconds)
  if (abs < 60) return rtf.format(Math.round(diffSeconds), 'second')
  if (abs < 3600) return rtf.format(Math.round(diffSeconds / 60), 'minute')
  if (abs < 86400) return rtf.format(Math.round(diffSeconds / 3600), 'hour')
  if (abs < 86400 * 30) return rtf.format(Math.round(diffSeconds / 86400), 'day')
  return rtf.format(Math.round(diffSeconds / (86400 * 30)), 'month')
}

/** Primary phone, plus a "+N" chip that lists every other number the customer has used. */
function PhonesCell({ phones, emptyLabel, moreLabel }: { phones: string[]; emptyLabel: string; moreLabel: string }) {
  if (phones.length === 0) {
    return <span className="text-xs italic text-support-error/80">{emptyLabel}</span>
  }
  const [primary, ...others] = phones
  return (
    <div className="flex min-w-[7.5rem] flex-col gap-1">
      <a
        href={`tel:${primary}`}
        dir="ltr"
        className={cn('w-fit text-sm font-semibold text-primary-text hover:text-accent', focusRingClasses)}
      >
        {primary}
      </a>
      {others.length > 0 ? (
        <details className="group w-fit text-xs">
          <summary
            className={cn(
              'cursor-pointer list-none rounded-full bg-accent/10 px-2 py-0.5 font-medium text-accent marker:hidden hover:bg-accent/20',
              focusRingClasses,
            )}
            title={others.join(' / ')}
          >
            {moreLabel}
          </summary>
          <ul className="mt-1 flex flex-col gap-0.5">
            {others.map((phone) => (
              <li key={phone}>
                <a href={`tel:${phone}`} dir="ltr" className="text-primary-text/70 hover:text-accent">
                  {phone}
                </a>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  )
}

function CustomerNameCell({
  name,
  email,
  avatar,
  initials,
  isPartner = false,
  partnerLabel,
}: {
  name: string
  email: string
  avatar: string | null
  initials: string
  isPartner?: boolean
  partnerLabel?: string
}) {
  return (
    <div className="flex min-w-[9.6rem] items-center gap-4">
      {avatar ? (
        <img
          src={avatar}
          alt=""
          className="size-10 shrink-0 rounded-full object-cover"
        />
      ) : (
        <span
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-[rgba(163,148,255,0.2)] text-[0.6875rem] font-bold text-accent"
          aria-hidden
        >
          {initials}
        </span>
      )}
      <div className="min-w-0">
        <p className="flex items-center gap-1 truncate text-sm font-semibold leading-5 text-primary-text" title={name}>
          {name}
          {isPartner ? (
            <BadgeCheck size={14} className="shrink-0 text-accent" aria-label={partnerLabel} />
          ) : null}
        </p>
        <p className="truncate text-[0.6875rem] leading-3 text-primary-text/40" title={email}>
          {email}
        </p>
      </div>
    </div>
  )
}

export function CustomersCatalogTable({
  customers,
  loading = false,
  emptyTitle,
  emptyDescription,
  emptyAction,
  showingCount,
  totalCount,
  currentPage,
  totalPages,
  onPageChange,
  togglingCustomerId = null,
  deletingCustomerId = null,
  onOpenCustomer,
  onEditCustomer,
  onDeleteCustomer,
  onChangePassword,
  onToggleActive,
}: CustomersCatalogTableProps) {
  const { t, i18n } = useTranslation()
  const locale = i18n.language
  const unavailable = formatUnavailableMetric()

  const columns = useMemo<DataTableColumn<AdminCustomerRow>[]>(
    () => [
      {
        id: 'customer',
        header: t('admin.customers.columns.customerName'),
        cell: (row) => (
          <CustomerNameCell
            name={row.name}
            email={row.email}
            avatar={row.avatar}
            initials={row.initials}
            isPartner={row.isPartner}
            partnerLabel={t('admin.customers.partnerBadge')}
          />
        ),
      },
      {
        id: 'phones',
        header: t('admin.customers.columns.phones'),
        cell: (row) => (
          <PhonesCell
            phones={row.phones}
            emptyLabel={t('admin.customers.noPhone')}
            moreLabel={t('admin.customers.morePhones', { count: row.phones.length - 1 })}
          />
        ),
      },
      {
        id: 'orders',
        header: t('admin.customers.columns.orders'),
        cell: (row) => (
          <span className="text-sm text-primary-text/70">
            {row.ordersCount == null
              ? unavailable
              : String(row.ordersCount)}
          </span>
        ),
      },
      {
        id: 'ordersValue',
        header: t('admin.customers.columns.ordersValue'),
        cell: (row) => (
          <div className="flex flex-col">
            <span className="text-sm font-medium text-primary-text">
              {row.ordersValue == null
                ? unavailable
                : formatCustomerMoney(row.ordersValue, locale)}
            </span>
            <span className="text-[0.6875rem] text-primary-text/45">
              {t('admin.customers.paidLabel')}{' '}
              {row.totalSpend == null ? unavailable : formatCustomerMoney(row.totalSpend, locale)}
            </span>
          </div>
        ),
      },
      {
        id: 'lastOrder',
        header: t('admin.customers.columns.lastVisit'),
        cell: (row) =>
          row.lastOrderAt ? (
            <time dateTime={row.lastOrderAt} className="text-sm text-primary-text/60">
              {formatCustomerDate(row.lastOrderAt, locale)}
            </time>
          ) : (
            <span className="text-sm text-primary-text/40">{unavailable}</span>
          ),
      },
      {
        id: 'lastActive',
        header: t('admin.customers.columns.lastActive'),
        cell: (row) =>
          row.lastActiveAt ? (
            <time
              dateTime={row.lastActiveAt}
              title={new Date(row.lastActiveAt).toLocaleString(locale)}
              className="inline-flex items-center gap-1.5 text-sm text-primary-text/60"
            >
              {Date.now() - new Date(row.lastActiveAt).getTime() < 15 * 60 * 1000 ? (
                <span className="size-2 rounded-full bg-support-success" aria-hidden />
              ) : null}
              {relativeTime(row.lastActiveAt, locale)}
            </time>
          ) : (
            <span className="text-sm text-primary-text/40">{unavailable}</span>
          ),
      },
      {
        id: 'status',
        header: t('admin.customers.columns.status'),
        cell: (row) => {
          const busy = togglingCustomerId === row.id
          return (
            <div className="flex items-center gap-2">
              <ActiveSwitch
                checked={row.active}
                disabled={busy || loading}
                label={
                  row.active
                    ? t('admin.customers.activate.offAria', { name: row.name })
                    : t('admin.customers.activate.onAria', { name: row.name })
                }
                onToggle={() => onToggleActive?.(row.id, !row.active)}
              />
              <StatusBadge tone={row.active ? 'success' : 'neutral'}>
                {row.active
                  ? t('admin.customers.active')
                  : t('admin.customers.inactive')}
              </StatusBadge>
            </div>
          )
        },
      },
      {
        id: 'actions',
        header: t('admin.customers.columns.actions'),
        headerClassName: 'text-end',
        className: 'text-end',
        cell: (row) => (
          <div className="inline-flex items-center justify-end gap-1">
            <button
              type="button"
              onClick={() => onEditCustomer?.(row)}
              className={cn(
                'inline-flex size-8 items-center justify-center rounded-lg text-primary-text/50',
                'transition-colors hover:bg-primary-text/10 hover:text-primary-text',
                focusRingClasses,
              )}
              aria-label={t('admin.customers.editAria', { name: row.name })}
            >
              <Pencil size={13} aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => onChangePassword?.(row)}
              className={cn(
                'inline-flex size-8 items-center justify-center rounded-lg text-primary-text/50',
                'transition-colors hover:bg-primary-text/10 hover:text-primary-text',
                focusRingClasses,
              )}
              aria-label={t('admin.customers.passwordAria', { name: row.name })}
            >
              <KeyRound size={13} aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => onDeleteCustomer?.(row)}
              disabled={deletingCustomerId === row.id}
              className={cn(
                'inline-flex size-8 items-center justify-center rounded-lg text-primary-text/50',
                'transition-colors hover:bg-support-error/10 hover:text-support-error',
                'disabled:pointer-events-none disabled:opacity-40',
                focusRingClasses,
              )}
              aria-label={t('admin.customers.deleteAria', { name: row.name })}
            >
              <Trash2 size={13} aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => onOpenCustomer?.(row.id)}
              className={cn(
                'inline-flex size-8 items-center justify-center rounded-full',
                'border border-primary-text/10 bg-card text-primary-text/70',
                'transition-colors hover:bg-primary-text/10 hover:text-primary-text',
                focusRingClasses,
              )}
              aria-label={t('admin.customers.actionAria', { name: row.name })}
            >
              <ChevronRight size={13} aria-hidden />
            </button>
          </div>
        ),
      },
    ],
    [
      deletingCustomerId,
      loading,
      locale,
      onChangePassword,
      onDeleteCustomer,
      onEditCustomer,
      onOpenCustomer,
      onToggleActive,
      t,
      togglingCustomerId,
      unavailable,
    ],
  )

  return (
    <DataTable
      columns={columns}
      rows={customers}
      getRowId={(row) => row.id}
      loading={loading}
      emptyTitle={emptyTitle}
      emptyDescription={emptyDescription}
      emptyAction={emptyAction}
      aria-label={t('admin.customers.tableAria')}
      className="rounded-[1.6rem]"
      pagination={{
        page: currentPage,
        totalPages,
        onPageChange,
        summary: t('admin.customers.showing', {
          showing: showingCount,
          total: totalCount,
        }),
      }}
    />
  )
}
