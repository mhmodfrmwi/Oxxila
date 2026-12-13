// src/pages/PartnerPage.tsx
import { useTranslation } from 'react-i18next'
import { AccountLayout } from '../components/account/AccountLayout'
import { PartnerDashboard } from '../components/partner/PartnerDashboard'
import { useAuth } from '../context/AuthContext'

export function PartnerPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  return (
    <AccountLayout breadcrumbLabel={t('accountNav.partner')}>
      <PartnerDashboard name={user?.name ?? ''} />
    </AccountLayout>
  )
}
