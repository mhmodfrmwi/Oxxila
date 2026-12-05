// src/components/admin/orders/OrdersStatusTabs.tsx
import { useTranslation } from 'react-i18next'
import { AdminTabs } from '../ui/AdminTabs'
import type { AdminOrdersStatusTab } from '../../../types/adminOrders'

const TABS: readonly AdminOrdersStatusTab[] = [
  'all',
  'pending',
  'processing',
  'shipped',
  'out_for_delivery',
  'failed_attempt',
  'delivered',
  'partially_returned',
  'returned',
  'cancelled',
] as const

interface OrdersStatusTabsProps {
  active: AdminOrdersStatusTab
  /** Count badge shown on the active tab (filtered total). */
  activeCount: number
  onChange: (tab: AdminOrdersStatusTab) => void
  disabled?: boolean
}

export function OrdersStatusTabs({
  active,
  activeCount,
  onChange,
  disabled = false,
}: OrdersStatusTabsProps) {
  const { t } = useTranslation()

  return (
    <AdminTabs
      aria-label={t('admin.orders.statusFilterAria')}
      value={active}
      onChange={onChange}
      disabled={disabled}
      items={TABS.map((tab) => ({
        value: tab,
        label: t(`admin.orders.tabs.${tab}`),
        count: tab === active ? activeCount : null,
      }))}
    />
  )
}
