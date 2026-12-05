// src/components/admin/returns/ReturnsStatusTabs.tsx
import { useTranslation } from 'react-i18next'
import { AdminTabs } from '../ui/AdminTabs'
import type { AdminReturnsStatusTab } from '../../../types/adminReturns'

const TABS: readonly AdminReturnsStatusTab[] = [
  'all',
  'pending',
  'approved',
  'picked_up',
  'received',
  'refunded',
  'rejected',
] as const

interface ReturnsStatusTabsProps {
  active: AdminReturnsStatusTab
  /** Count badge shown on the active tab (filtered total). */
  activeCount: number
  onChange: (tab: AdminReturnsStatusTab) => void
  disabled?: boolean
}

export function ReturnsStatusTabs({
  active,
  activeCount,
  onChange,
  disabled = false,
}: ReturnsStatusTabsProps) {
  const { t } = useTranslation()

  return (
    <AdminTabs
      aria-label={t('admin.returns.statusFilterAria')}
      value={active}
      onChange={onChange}
      disabled={disabled}
      items={TABS.map((tab) => ({
        value: tab,
        label: t(`admin.returns.tabs.${tab}`),
        count: tab === active ? activeCount : null,
      }))}
    />
  )
}
