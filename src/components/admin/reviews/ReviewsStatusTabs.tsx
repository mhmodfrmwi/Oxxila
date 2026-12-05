// src/components/admin/reviews/ReviewsStatusTabs.tsx
import { useTranslation } from 'react-i18next'
import { AdminTabs } from '../ui/AdminTabs'
import type { AdminReviewsApiTab } from '../../../types/adminReviews'

const TABS: readonly AdminReviewsApiTab[] = [
  'all',
  'visible',
  'hidden',
  'flagged',
] as const

interface ReviewsStatusTabsProps {
  active: AdminReviewsApiTab
  onChange: (tab: AdminReviewsApiTab) => void
  disabled?: boolean
}

export function ReviewsStatusTabs({
  active,
  onChange,
  disabled = false,
}: ReviewsStatusTabsProps) {
  const { t } = useTranslation()

  return (
    <AdminTabs
      aria-label={t('admin.reviews.statusFilterAria')}
      value={active}
      onChange={onChange}
      disabled={disabled}
      items={TABS.map((tab) => ({
        value: tab,
        label: t(`admin.reviews.tabs.${tab}`),
      }))}
    />
  )
}
