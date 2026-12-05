// src/pages/RewardsPage.tsx
import { useTranslation } from 'react-i18next'
import { AccountLayout } from '../components/account/AccountLayout'
import { RewardsPageContent } from '../components/loyalty/RewardsPageContent'

export function RewardsPage() {
  const { t } = useTranslation()
  return (
    <AccountLayout breadcrumbLabel={t('loyalty.page.title')}>
      <RewardsPageContent />
    </AccountLayout>
  )
}
