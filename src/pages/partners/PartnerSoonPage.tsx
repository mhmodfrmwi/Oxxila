// A work page the team opened for this partner before it is built.
import { Hourglass } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { DashPage } from '../../components/partners/DashShell'
import { usePartner } from '../../components/partners/partnerContext'
import { Empty, PLink } from '../../components/partners/ui'
import { PARTNERS_APP_PATH } from '../../config/routes'
import type { DashTabs } from '../../types/partnerDash'
import { Navigate } from 'react-router-dom'

const LABELS: Record<keyof Omit<DashTabs, 'levels'>, string> = { campaigns: 'campaigns', challenges: 'challenges', deliveries: 'deliveries', pr: 'products' }

export function PartnerSoonPage({ tab }: { tab: keyof typeof LABELS }) {
  const { t } = useTranslation('hub')
  const { shell } = usePartner()
  if (!shell.tabs[tab] || shell.suspended) return <Navigate to={PARTNERS_APP_PATH} replace />
  const name = t(`dash.${LABELS[tab]}`)
  return (
    <DashPage title={name}>
      <Empty icon={Hourglass} title={t('pSoon.title', { name })} text={t('pSoon.text')}>
        <PLink kind="l" to={PARTNERS_APP_PATH}>{t('pNews.toHome')}</PLink>
      </Empty>
    </DashPage>
  )
}
