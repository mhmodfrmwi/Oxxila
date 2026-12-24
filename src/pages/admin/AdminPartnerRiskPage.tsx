// src/pages/admin/AdminPartnerRiskPage.tsx — orders and partners the system reported, for the team to decide.
import { AdminPageHeader } from '../../components/admin/partners/hub/kit'
import { usePT } from '../../components/admin/partners/hub/hooks'
import { RiskCases } from '../../components/admin/partners/hub/RiskCases'

export function AdminPartnerRiskPage() {
  const { t } = usePT()
  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader title={t('risk.title')} subtitle={t('risk.subtitle')} />
      <RiskCases />
    </div>
  )
}
