// src/components/admin/orders/OrdersListToolbar.tsx
import { Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../../lib/cn'
import { focusRingClasses } from '../../ui/interactionStyles'

interface OrdersListToolbarProps {
  keyword: string
  dateFrom: string
  dateTo: string
  pr: 'all' | 'only' | 'exclude'
  onPrChange: (value: 'all' | 'only' | 'exclude') => void
  onKeywordChange: (value: string) => void
  onDateFromChange: (value: string) => void
  onDateToChange: (value: string) => void
  disabled?: boolean
}

export function OrdersListToolbar({
  keyword,
  dateFrom,
  dateTo,
  pr,
  onPrChange,
  onKeywordChange,
  onDateFromChange,
  onDateToChange,
  disabled = false,
}: OrdersListToolbarProps) {
  const { t } = useTranslation()

  const fieldClass = cn(
    'rounded-full border border-primary-text/10 bg-card text-sm text-primary-text',
    'placeholder:text-primary-text/50 shadow-[inset_0_2px_4px_1px_rgba(0,0,0,0.05)]',
    'transition-colors hover:bg-primary-text/[0.07]',
    focusRingClasses,
    disabled && 'cursor-not-allowed opacity-60',
  )

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
      <label className="relative block w-full sm:w-[var(--admin-search-width)]">
        <span className="sr-only">{t('admin.orders.searchLabel')}</span>
        <Search
          size={19}
          className="pointer-events-none absolute z-10 start-4 top-1/2 -translate-y-1/2 text-primary-text/45"
          aria-hidden
        />
        <input
          type="search"
          value={keyword}
          disabled={disabled}
          onChange={(event) => onKeywordChange(event.target.value)}
          placeholder={t('admin.orders.searchPlaceholder')}
          className={cn(
            fieldClass,
            'h-[var(--admin-search-height-compact)] w-full pe-5 ps-12',
          )}
          autoComplete="off"
        />
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <select
          value={pr}
          disabled={disabled}
          onChange={(event) => onPrChange(event.target.value as 'all' | 'only' | 'exclude')}
          className={cn(fieldClass, 'h-[var(--admin-search-height-compact)] px-3')}
          aria-label={t('admin.orders.pr.filterLabel')}
        >
          <option value="all">{t('admin.orders.pr.all')}</option>
          <option value="only">{t('admin.orders.pr.only')}</option>
          <option value="exclude">{t('admin.orders.pr.exclude')}</option>
        </select>
        <label className="flex items-center gap-2">
          <span className="text-[0.6875rem] font-medium tracking-[0.08em] text-primary-text/40">
            {t('admin.orders.dateFrom')}
          </span>
          <input
            type="date"
            value={dateFrom}
            disabled={disabled}
            onChange={(event) => onDateFromChange(event.target.value)}
            className={cn(fieldClass, 'px-3 py-2')}
            aria-label={t('admin.orders.dateFrom')}
          />
        </label>
        <label className="flex items-center gap-2">
          <span className="text-[0.6875rem] font-medium tracking-[0.08em] text-primary-text/40">
            {t('admin.orders.dateTo')}
          </span>
          <input
            type="date"
            value={dateTo}
            disabled={disabled}
            min={dateFrom || undefined}
            onChange={(event) => onDateToChange(event.target.value)}
            className={cn(fieldClass, 'px-3 py-2')}
            aria-label={t('admin.orders.dateTo')}
          />
        </label>
      </div>
    </div>
  )
}
