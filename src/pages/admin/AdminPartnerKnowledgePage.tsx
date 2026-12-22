// src/pages/admin/AdminPartnerKnowledgePage.tsx — the team reads the knowledge center exactly as partners do, plus what is for the team only.
import { type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'
import { getKnowledgeHow, getKnowledgeProduct } from '../../api/partnerKnowledge'
import { usePT } from '../../components/admin/partners/hub/hooks'
import { AdminPageHeader, ErrorBlock, LoadingBlock, SectionCard } from '../../components/admin/partners/hub/kit'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { KnowledgeContext, type KnowledgeView } from '../../components/partners/knowledge/knowledgeContext'
import { HowGuideView } from '../../components/partners/knowledge/HowParts'
import { KnowledgeHome } from '../../components/partners/knowledge/KnowledgeHome'
import { KnowledgeProductView } from '../../components/partners/knowledge/KnowledgeProductView'
import { useLoad } from '../../components/partners/useLoad'
import { ADMIN_PARTNER_KNOWLEDGE_PATH } from '../../config/routes'
import { ApiError } from '../../lib/api'
import { inLang, productLabel } from '../../utils/partnerKnowledge'

const VIEW: KnowledgeView = { reader: 'team', base: ADMIN_PARTNER_KNOWLEDGE_PATH, code: null, how: null }

/** The partner dashboard's own look, inside the admin page. */
const Reading = ({ children }: { children: ReactNode }) => (
  <KnowledgeContext value={VIEW}><div className="pp pp-ds kn-admin min-h-0! min-w-0 flex-col items-stretch! gap-5 bg-transparent!">{children}</div></KnowledgeContext>
)

export function AdminPartnerKnowledgePage() {
  const { t } = usePT()
  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader title={t('kn.browse.page')} subtitle={t('kn.browse.pageHelp')} crumbs={[{ label: t('kn.center') }]} />
      <Reading><KnowledgeHome /></Reading>
    </div>
  )
}

export function AdminPartnerKnowledgeProductPage() {
  const { slug = '' } = useParams()
  return <Product key={slug} slug={slug} />
}

function Product({ slug }: { slug: string }) {
  const { t } = usePT()
  const { i18n } = useTranslation()
  const { data, error, reload } = useLoad(() => getKnowledgeProduct('team', slug), [slug], `know:team:product:${slug}`)
  const gone = error instanceof ApiError && error.statusCode === 404
  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader title={data ? productLabel(i18n.language, data.product) : t('kn.browse.page')} crumbs={[{ label: t('kn.center'), to: ADMIN_PARTNER_KNOWLEDGE_PATH }]} />
      {gone ? (
        <SectionCard><EmptyState bare title={t('kn.browse.gone')} description={t('kn.browse.goneHelp')} /></SectionCard>
      ) : data ? (
        <Reading><KnowledgeProductView data={data} /></Reading>
      ) : error ? (
        <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>
      ) : (
        <LoadingBlock />
      )}
    </div>
  )
}

export function AdminPartnerKnowledgeHowReadPage() {
  const { t, i18n } = usePT()
  const { topic = '' } = useParams()
  const { data, error, reload } = useLoad(() => getKnowledgeHow('team'), [], 'know:team:how')
  const guide = data?.find((g) => g.topic === topic)
  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader title={guide ? inLang(i18n.language, guide.titleAr, guide.titleEn) : t('kn.browse.page')} crumbs={[{ label: t('kn.center'), to: ADMIN_PARTNER_KNOWLEDGE_PATH }]} />
      {guide && data ? (
        <Reading><HowGuideView key={topic} guide={guide} others={data.filter((g) => g !== guide).map((g) => ({ ...g, steps: g.steps.length }))} /></Reading>
      ) : data ? (
        <SectionCard><EmptyState bare title={t('kn.how.gone')} /></SectionCard>
      ) : error ? (
        <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>
      ) : (
        <LoadingBlock />
      )}
    </div>
  )
}
