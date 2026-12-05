// src/pages/ReturnsHistoryPage.tsx
import { useTranslation } from 'react-i18next'
import { AccountLayout } from '../components/account/AccountLayout'
import { ReturnsHistoryPageContent } from '../components/returns/ReturnsHistoryPageContent'

export function ReturnsHistoryPage() {
  const { t } = useTranslation()
  return (
    <AccountLayout breadcrumbLabel={t('returnsHistory.title')}>
      <ReturnsHistoryPageContent />
    </AccountLayout>
  )
}
