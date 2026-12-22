// src/pages/admin/AdminPartnerCampaignFormPage.tsx — new campaign, or edit one.
import { useParams, useSearchParams } from 'react-router-dom'
import { getCampaign } from '../../api/partnerWork.admin'
import { AdminPageHeader, ErrorBlock, LoadingBlock, SectionCard } from '../../components/admin/partners/hub/kit'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { useWork } from '../../components/admin/partners/work/helpers'
import { CampaignForm } from '../../components/admin/partners/work/CampaignForm'
import { formFromLink } from '../../components/admin/partners/work/campaignTypes'
import { ADMIN_PARTNER_CAMPAIGNS_PATH } from '../../config/routes'

function EditLoader({ id }: { id: string }) {
  const { data, loading, reload } = useApi((signal) => getCampaign(id, { signal }), [id])
  if (!data) return loading ? <LoadingBlock /> : <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>
  return <CampaignForm key={id} campaign={data} />
}

export function AdminPartnerCampaignFormPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const { t } = useWork()
  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader
        title={t(id ? 'work.form.editTitle' : 'work.form.newTitle')}
        subtitle={t('work.form.subtitle')}
        crumbs={[{ label: t('work.back.campaigns'), to: ADMIN_PARTNER_CAMPAIGNS_PATH }]}
      />
      {id ? <EditLoader key={id} id={id} /> : <CampaignForm key={`new-${params}`} campaign={null} initial={formFromLink(params)} />}
    </div>
  )
}
