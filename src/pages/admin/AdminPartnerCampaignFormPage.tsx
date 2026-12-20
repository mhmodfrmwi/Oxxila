// src/pages/admin/AdminPartnerCampaignFormPage.tsx — new campaign, or edit one.
import { Link, useParams } from 'react-router-dom'
import { getCampaign } from '../../api/partnerWork.admin'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { ErrorBlock, LoadingBlock, SectionCard } from '../../components/admin/partners/hub/kit'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { useWork } from '../../components/admin/partners/work/helpers'
import { CampaignForm } from '../../components/admin/partners/work/CampaignForm'
import { adminButtonClasses } from '../../components/admin/ui/adminButtonStyles'
import { ADMIN_PARTNER_CAMPAIGNS_PATH, adminCampaignPath } from '../../config/routes'

function EditLoader({ id }: { id: string }) {
  const { data, loading, reload } = useApi((signal) => getCampaign(id, { signal }), [id])
  if (!data) return loading ? <LoadingBlock /> : <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>
  return <CampaignForm key={id} campaign={data} />
}

export function AdminPartnerCampaignFormPage() {
  const { id } = useParams()
  const { t } = useWork()
  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        title={t(id ? 'work.form.editTitle' : 'work.form.newTitle')}
        subtitle={t('work.form.subtitle')}
        actions={<Link to={id ? adminCampaignPath(id) : ADMIN_PARTNER_CAMPAIGNS_PATH} className={adminButtonClasses({ variant: 'ghost' })}>{t('work.form.cancelBack')}</Link>}
      />
      {id ? <EditLoader id={id} /> : <CampaignForm key="new" campaign={null} />}
    </div>
  )
}
