// src/pages/admin/AdminPartnerPrBatchFormPage.tsx — new batch, or edit one.
import { Link, useParams } from 'react-router-dom'
import { getBatch } from '../../api/partnerWork.admin'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { ErrorBlock, LoadingBlock, SectionCard } from '../../components/admin/partners/hub/kit'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { BatchForm } from '../../components/admin/partners/work/BatchForm'
import { useWork } from '../../components/admin/partners/work/helpers'
import { adminButtonClasses } from '../../components/admin/ui/adminButtonStyles'
import { ADMIN_PARTNER_PR_PATH, adminBatchPath } from '../../config/routes'

function EditLoader({ id }: { id: string }) {
  const { data, loading, reload } = useApi((signal) => getBatch(id, { signal }), [id])
  if (!data) return loading ? <LoadingBlock /> : <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>
  return <BatchForm key={id} batch={data} />
}

export function AdminPartnerPrBatchFormPage() {
  const { id } = useParams()
  const { t } = useWork()
  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        title={t(id ? 'work.batchForm.editTitle' : 'work.batchForm.newTitle')}
        subtitle={t('work.batchForm.subtitle')}
        actions={<Link to={id ? adminBatchPath(id) : ADMIN_PARTNER_PR_PATH} className={adminButtonClasses({ variant: 'ghost' })}>{t('work.form.cancelBack')}</Link>}
      />
      {id ? <EditLoader id={id} /> : <BatchForm key="new" batch={null} />}
    </div>
  )
}
