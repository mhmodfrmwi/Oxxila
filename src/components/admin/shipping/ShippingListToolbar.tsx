// src/components/admin/shipping/ShippingListToolbar.tsx
import { Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../../lib/cn'
import { focusRingClasses } from '../../ui/interactionStyles'

interface ShippingListToolbarProps {
  keyword: string
  onKeywordChange: (value: string) => void
  disabled?: boolean
}

export function ShippingListToolbar({
  keyword,
  onKeywordChange,
  disabled = false,
}: ShippingListToolbarProps) {
  const { t } = useTranslation()

  return (
    <label className="relative block w-full sm:w-[var(--admin-search-width)]">
      <span className="sr-only">{t('admin.shipping.searchLabel')}</span>
      {/* Figma Shipping header: search icon 16×16 */}
      <Search
        size={13}
        className="pointer-events-none absolute z-10 start-4 top-1/2 -translate-y-1/2 text-primary-text/45"
        aria-hidden
      />
      <input
        type="search"
        value={keyword}
        disabled={disabled}
        onChange={(event) => onKeywordChange(event.target.value)}
        placeholder={t('admin.shipping.searchPlaceholder')}
        className={cn(
          'h-[var(--admin-search-height)] w-full rounded-full border border-primary-text/10 bg-card pe-5 ps-11',
          'text-sm text-primary-text placeholder:text-primary-text/50',
          'shadow-[inset_0_2px_4px_1px_rgba(0,0,0,0.05)]',
          'transition-colors hover:bg-primary-text/[0.07]',
          focusRingClasses,
          disabled && 'cursor-not-allowed opacity-60',
        )}
        autoComplete="off"
      />
    </label>
  )
}
