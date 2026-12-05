// src/components/admin/products/ProductsCatalogStatusTabs.tsx
import { useTranslation } from 'react-i18next'
import { AdminTabs } from '../ui/AdminTabs'
import type { AdminProductsCatalogTab } from '../../../types/adminProducts'

const TABS: readonly AdminProductsCatalogTab[] = ['active', 'archived']

interface ProductsCatalogStatusTabsProps {
  active: AdminProductsCatalogTab
  activeCount: number
  onChange: (tab: AdminProductsCatalogTab) => void
  disabled?: boolean
}

export function ProductsCatalogStatusTabs({
  active,
  activeCount,
  onChange,
  disabled = false,
}: ProductsCatalogStatusTabsProps) {
  const { t } = useTranslation()

  return (
    <AdminTabs
      aria-label={t('admin.products.statusFilterAria')}
      value={active}
      onChange={onChange}
      disabled={disabled}
      items={TABS.map((tab) => ({
        value: tab,
        label: t(`admin.products.tabs.${tab}`),
        count: tab === active ? activeCount : null,
      }))}
    />
  )
}
