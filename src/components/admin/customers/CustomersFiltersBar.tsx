// src/components/admin/customers/CustomersFiltersBar.tsx
import { SlidersHorizontal, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type {
  AdminCustomersAdvancedFilters,
  AdminCustomersSort,
} from '../../../types/adminCustomers'
import { cn } from '../../../lib/cn'
import { focusRingClasses } from '../../ui/interactionStyles'
import { Select } from '../ui/Select'

const OPTIONS: { [K in keyof AdminCustomersAdvancedFilters]: AdminCustomersAdvancedFilters[K][] } = {
  orders: ['', 'any', 'repeat', 'none'],
  lastOrder: ['', 'today', '7d', '30d', '90d', 'over90d'],
  activity: ['', 'today', '7d', '30d', 'never'],
  registered: ['', 'today', '7d', '30d', '90d'],
  phone: ['', 'with', 'without'],
}
const FILTER_KEYS = Object.keys(OPTIONS) as (keyof AdminCustomersAdvancedFilters)[]

const SORTS: AdminCustomersSort[] = [
  '-createdAt',
  'createdAt',
  '-lastActiveAt',
  '-lastOrder',
  '-orders',
  '-ordersValue',
  '-totalPaid',
  'name',
]

interface CustomersFiltersBarProps {
  filters: AdminCustomersAdvancedFilters
  sort: AdminCustomersSort
  activeCount: number
  disabled?: boolean
  onFilterChange: <K extends keyof AdminCustomersAdvancedFilters>(
    key: K,
    value: AdminCustomersAdvancedFilters[K],
  ) => void
  onSortChange: (sort: AdminCustomersSort) => void
  onClear: () => void
}

/** Orders / last order / activity / signup / phone filters + sort for the customers list. */
export function CustomersFiltersBar({
  filters,
  sort,
  activeCount,
  disabled = false,
  onFilterChange,
  onSortChange,
  onClear,
}: CustomersFiltersBarProps) {
  const { t } = useTranslation()

  return (
    <section
      aria-label={t('admin.customers.filters.title')}
      className="flex flex-col gap-3 rounded-2xl border border-primary-text/10 bg-card/60 p-3"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="inline-flex items-center gap-2 text-sm font-semibold text-primary-text">
          <SlidersHorizontal size={14} aria-hidden />
          {t('admin.customers.filters.title')}
          {activeCount > 0 ? (
            <span className="rounded-full bg-accent/15 px-2 py-0.5 text-xs font-bold text-accent">
              {activeCount}
            </span>
          ) : null}
        </p>
        {activeCount > 0 ? (
          <button
            type="button"
            onClick={onClear}
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium text-primary-text/60 hover:bg-primary-text/5 hover:text-primary-text',
              focusRingClasses,
            )}
          >
            <X size={12} aria-hidden />
            {t('admin.customers.filters.clear')}
          </button>
        ) : null}
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        {FILTER_KEYS.map((key) => (
          <label key={key} className="flex min-w-0 flex-col gap-1">
            <span className="text-[0.6875rem] font-medium text-primary-text/50">
              {t(`admin.customers.filters.${key}.label`)}
            </span>
            <Select
              size="toolbar"
              value={filters[key]}
              disabled={disabled}
              aria-label={t(`admin.customers.filters.${key}.label`)}
              onValueChange={(value) =>
                onFilterChange(key, value as AdminCustomersAdvancedFilters[typeof key])
              }
              options={OPTIONS[key].map((value) => ({
                value,
                label: t(`admin.customers.filters.${key}.${value || 'unset'}`),
              }))}
            />
          </label>
        ))}
        <label className="flex min-w-0 flex-col gap-1">
          <span className="text-[0.6875rem] font-medium text-primary-text/50">
            {t('admin.customers.filters.sort.label')}
          </span>
          <Select
            size="toolbar"
            value={sort}
            disabled={disabled}
            aria-label={t('admin.customers.filters.sort.label')}
            onValueChange={(value) => onSortChange(value as AdminCustomersSort)}
            options={SORTS.map((value) => ({
              value,
              label: t(`admin.customers.filters.sort.${value}`),
            }))}
          />
        </label>
      </div>
    </section>
  )
}
