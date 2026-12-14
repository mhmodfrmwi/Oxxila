// src/components/admin/customers/CustomersSegmentTabs.tsx
import { useTranslation } from 'react-i18next'
import { AdminTabs } from '../ui/AdminTabs'
import type { AdminCustomersSegmentTab } from '../../../types/adminCustomers'

const TABS: readonly AdminCustomersSegmentTab[] = [
  'all',
  'activeToday',
  'orderedToday',
  'new',
  'ordered',
  'repeat',
  'noOrders',
  'noPhone',
  'partners',
  'inactive',
]

interface CustomersSegmentTabsProps {
  active: AdminCustomersSegmentTab
  /** Total of the list on screen (the active tab, with search / filters applied). */
  activeCount: number
  /** Customers per tab (no search / filters), from /users/stats. */
  counts?: Partial<Record<AdminCustomersSegmentTab, number>>
  onChange: (tab: AdminCustomersSegmentTab) => void
  disabled?: boolean
}

export function CustomersSegmentTabs({
  active,
  activeCount,
  counts,
  onChange,
  disabled = false,
}: CustomersSegmentTabsProps) {
  const { t } = useTranslation()

  return (
    <div className="-mx-1 overflow-x-auto px-1 pb-1">
      <AdminTabs
        aria-label={t('admin.customers.segmentFilterAria')}
        value={active}
        onChange={onChange}
        disabled={disabled}
        className="min-w-max"
        items={TABS.map((tab) => ({
          value: tab,
          label: t(`admin.customers.tabs.${tab}`),
          count: tab === active ? activeCount : (counts?.[tab] ?? null),
        }))}
      />
    </div>
  )
}
