// src/components/admin/shipping/CarrierTypeTabs.tsx
import { useTranslation } from 'react-i18next'
import { AdminTabs } from '../ui/AdminTabs'
import type { AdminCarrierTypeFilter } from '../../../utils/adminShippingFormat'

const TABS: readonly AdminCarrierTypeFilter[] = [
  'all',
  'api',
  'known',
  'internal',
] as const

interface CarrierTypeTabsProps {
  active: AdminCarrierTypeFilter
  onChange: (tab: AdminCarrierTypeFilter) => void
  disabled?: boolean
}

export function CarrierTypeTabs({
  active,
  onChange,
  disabled = false,
}: CarrierTypeTabsProps) {
  const { t } = useTranslation()

  return (
    <AdminTabs
      aria-label={t('admin.shipping.carriers.typeFilterAria')}
      value={active}
      onChange={onChange}
      disabled={disabled}
      items={TABS.map((tab) => ({
        value: tab,
        label: t(`admin.shipping.carriers.typeTabs.${tab}`),
      }))}
    />
  )
}
