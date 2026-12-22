// src/pages/admin/AdminPartnerKnowledgeGuidePage.tsx — writing or editing the guide of one product.
import { useParams } from 'react-router-dom'
import { usePT } from '../../components/admin/partners/hub/hooks'
import { AdminPageHeader, ErrorBlock, LoadingBlock, SectionCard } from '../../components/admin/partners/hub/kit'
import { GuideForm } from '../../components/admin/partners/knowledge/GuideForm'
import { useKnowledgeProducts, useKnowledgeRights } from '../../components/admin/partners/knowledge/helpers'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { ADMIN_PARTNER_KNOWLEDGE_GUIDES_PATH } from '../../config/routes'

export function AdminPartnerKnowledgeGuidePage() {
  const { t } = usePT()
  const { id = '' } = useParams()
  const { products, error, reload, names } = useKnowledgeProducts()
  const { canEdit } = useKnowledgeRights()
  const row = products?.find((p) => p.product._id === id)
  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader title={names.get(id) ?? t('kn.guides.page')} subtitle={row ? t('kn.guides.formHelp') : undefined} crumbs={[{ label: t('kn.center') }, { label: t('kn.guides.page'), to: ADMIN_PARTNER_KNOWLEDGE_GUIDES_PATH }]} />
      {!products ? (
        error ? <SectionCard><ErrorBlock onRetry={reload} /></SectionCard> : <LoadingBlock />
      ) : row && canEdit ? (
        <GuideForm key={id} row={row} />
      ) : (
        <SectionCard><EmptyState bare title={t(canEdit ? 'kn.guides.goneTitle' : 'kn.noRight')} /></SectionCard>
      )}
    </div>
  )
}
