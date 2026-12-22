// مركز المعرفة: the partner's own reading of the products, questions, pictures and ready texts.
import { useMemo, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useParams } from 'react-router-dom'
import { getKnowledgeProduct } from '../../api/partnerKnowledge'
import { DashPage } from '../../components/partners/DashShell'
import { KnowledgeContext } from '../../components/partners/knowledge/knowledgeContext'
import { KnowledgeHome } from '../../components/partners/knowledge/KnowledgeHome'
import { KnowledgeProductView } from '../../components/partners/knowledge/KnowledgeProductView'
import { usePartner } from '../../components/partners/partnerContext'
import { Empty, PLink, Skeleton } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { LoadError } from '../../components/partners/workParts'
import { PARTNERS_APP_PATH, PARTNERS_KNOWLEDGE_PATH } from '../../config/routes'
import { ApiError } from '../../lib/api'
import { productLabel } from '../../utils/partnerKnowledge'

function Reading({ children }: { children: ReactNode }) {
  const { shell } = usePartner()
  const view = useMemo(() => ({ reader: 'partner' as const, base: PARTNERS_KNOWLEDGE_PATH, code: shell.code }), [shell.code])
  if (shell.suspended) return <Navigate to={PARTNERS_APP_PATH} replace />
  return <KnowledgeContext value={view}>{children}</KnowledgeContext>
}

export function PartnerKnowledgePage() {
  const { t } = useTranslation('hub')
  return <Reading><DashPage title={t('dash.knowledge')} sub={t('know.sub')}><KnowledgeHome /></DashPage></Reading>
}

export function PartnerKnowledgeProductPage() {
  const { slug = '' } = useParams()
  // A new product starts from the beginning, not with the last one still on screen.
  return <Reading><ProductPage key={slug} slug={slug} /></Reading>
}

function ProductPage({ slug }: { slug: string }) {
  const { t, i18n } = useTranslation('hub')
  const { data, failed, error, reload } = useLoad(() => getKnowledgeProduct('partner', slug), [slug], `know:product:${slug}`)
  const gone = error instanceof ApiError && error.statusCode === 404
  return (
    <DashPage back={PARTNERS_KNOWLEDGE_PATH} title={data ? productLabel(i18n.language, data.product) : t('dash.knowledge')}>
      {gone ? (
        <Empty art="box" title={t('know.goneTitle')} text={t('know.goneText')}><PLink kind="l" to={PARTNERS_KNOWLEDGE_PATH}>{t('dash.knowledge')}</PLink></Empty>
      ) : failed && !data ? (
        <LoadError onRetry={reload} />
      ) : data ? (
        <KnowledgeProductView data={data} />
      ) : (
        <><Skeleton className="h-52" /><Skeleton className="h-11" /><Skeleton className="h-72" /></>
      )}
    </DashPage>
  )
}
