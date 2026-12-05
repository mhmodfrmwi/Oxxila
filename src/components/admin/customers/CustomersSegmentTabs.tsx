// src/components/admin/customers/CustomersSegmentTabs.tsx
import { useTranslation } from 'react-i18next'
import { AdminTabs } from '../ui/AdminTabs'
import type { AdminCustomersSegmentTab } from '../../../types/adminCustomers'

const TABS: readonly AdminCustomersSegmentTab[] = ['all', 'inactive']

interface CustomersSegmentTabsProps {
  active: AdminCustomersSegmentTab
  activeCount: number
  onChange: (tab: AdminCustomersSegmentTab) => void
  disabled?: boolean
}

export function CustomersSegmentTabs({
  active,
  activeCount,
  onChange,
  disabled = false,
}: CustomersSegmentTabsProps) {
  const { t } = useTranslation()

  return (
    <AdminTabs
      aria-label={t('admin.customers.segmentFilterAria')}
      value={active}
      onChange={onChange}
      disabled={disabled}
      items={TABS.map((tab) => ({
        value: tab,
        label: t(`admin.customers.tabs.${tab}`),
        count: tab === active ? activeCount : null,
      }))}
    />
  )
}
