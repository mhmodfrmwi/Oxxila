// src/pages/admin/AdminPartnerKnowledgeHowPages.tsx — the «how it works» guides that the dashboard's «؟» marks open: the list, and editing one.
import { ExternalLink, Info } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getManagedHow, saveHow } from '../../api/partnerKnowledgeAdmin'
import { useApi, usePT } from '../../components/admin/partners/hub/hooks'
import { AdminPageHeader, ErrorBlock, LoadingBlock, Pill, SectionCard } from '../../components/admin/partners/hub/kit'
import { HowForm } from '../../components/admin/partners/knowledge/HowForm'
import { useKnowledgeRights, useManaged } from '../../components/admin/partners/knowledge/helpers'
import { EditDelete, IconButton, MoveButtons, VisibilityMenu } from '../../components/admin/partners/knowledge/parts'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { HOW_LOOK } from '../../components/partners/help/howTopics'
import { focusRingClasses } from '../../components/ui/interactionStyles'
import { ADMIN_PARTNER_KNOWLEDGE_HOW_PATH, ADMIN_PARTNER_KNOWLEDGE_PATH, adminHowPath } from '../../config/routes'
import { cn } from '../../lib/cn'
import type { ManagedHow } from '../../types/partnerKnowledge'
import { inLang } from '../../utils/partnerKnowledge'

export function AdminPartnerKnowledgeHowPage() {
  const { t, i18n } = usePT()
  const lang = i18n.language
  const navigate = useNavigate()
  const { data: rows, error, reload, setData } = useApi((signal) => getManagedHow(signal), [])
  const { canEdit } = useKnowledgeRights()
  const { show, move } = useManaged('how', rows, setData, reload, (g, visibility) => saveHow(g._id, { visibility }))
  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader title={t('kn.how.page')} subtitle={t('kn.how.pageHelp')} crumbs={[{ label: t('kn.center') }]} />
      {!rows ? (
        error ? <SectionCard><ErrorBlock onRetry={reload} /></SectionCard> : <LoadingBlock />
      ) : rows.length === 0 ? (
        <SectionCard><EmptyState bare icon={<Info size={22} />} title={t('kn.how.none')} /></SectionCard>
      ) : (
        <SectionCard>
          <ul className="flex flex-col divide-y divide-primary-text/[0.07]">
            {rows.map((g, i) => <Row key={g._id} guide={g} name={inLang(lang, g.titleAr, g.titleEn)} intro={inLang(lang, g.introAr, g.introEn)}>
              <VisibilityMenu value={g.visibility} name={inLang(lang, g.titleAr, g.titleEn)} disabled={!canEdit} onChange={(v) => show(g, v)} />
              <span className="ms-auto flex sm:ms-0">
                {canEdit ? <MoveButtons index={i} count={rows.length} name={inLang(lang, g.titleAr, g.titleEn)} onMove={(step) => move(rows, i, step)} /> : null}
                {g.visibility === 'hidden' ? null : <IconButton label={`${t('kn.guides.see')}: ${inLang(lang, g.titleAr, g.titleEn)}`} onClick={() => navigate(`${ADMIN_PARTNER_KNOWLEDGE_PATH}/how/${g.topic}`)}><ExternalLink size={15} aria-hidden /></IconButton>}
                <EditDelete name={inLang(lang, g.titleAr, g.titleEn)} onEdit={canEdit ? () => navigate(adminHowPath(g.topic)) : undefined} />
              </span>
            </Row>)}
          </ul>
        </SectionCard>
      )}
    </div>
  )
}

function Row({ guide, name, intro, children }: { guide: ManagedHow; name: string; intro: string; children: React.ReactNode }) {
  const { t } = usePT()
  const { canEdit } = useKnowledgeRights()
  const Icon = HOW_LOOK[guide.topic].icon
  // A step without a picture in one of the two languages borrows the other's; without both it has none.
  const bare = guide.steps.filter((s) => !s.imageAr && !s.imageEn).length
  const text = (
    <>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent"><Icon size={19} strokeWidth={1.8} aria-hidden /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-primary-text">{name}</span>
        <span className="mt-0.5 line-clamp-1 text-xs leading-5 text-secondary-text">{intro}</span>
      </span>
    </>
  )
  const look = cn('flex min-w-0 flex-1 items-center gap-3 rounded-lg', focusRingClasses)
  return (
    <li className={cn('flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-3', guide.visibility === 'hidden' && '[&>*:first-child]:opacity-60')}>
      {canEdit ? <Link to={adminHowPath(guide.topic)} className={look}>{text}</Link> : <span className={look}>{text}</span>}
      <span className="flex flex-wrap items-center gap-2">
        <Pill>{t('kn.how.stepCount', { count: guide.steps.length })}</Pill>
        {bare ? <Pill tone="warning">{t('kn.how.noPicture', { count: bare })}</Pill> : null}
        {children}
      </span>
    </li>
  )
}

export function AdminPartnerKnowledgeHowEditPage() {
  const { t, i18n } = usePT()
  const { topic = '' } = useParams()
  const { data, error, reload } = useApi((signal) => getManagedHow(signal), [])
  const { canEdit } = useKnowledgeRights()
  const guide = data?.find((g) => g.topic === topic)
  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader title={guide ? inLang(i18n.language, guide.titleAr, guide.titleEn) : t('kn.how.page')} subtitle={guide ? t('kn.how.formHelp') : undefined} crumbs={[{ label: t('kn.center') }, { label: t('kn.how.page'), to: ADMIN_PARTNER_KNOWLEDGE_HOW_PATH }]} />
      {!data ? (
        error ? <SectionCard><ErrorBlock onRetry={reload} /></SectionCard> : <LoadingBlock />
      ) : guide && canEdit ? (
        <HowForm key={guide._id} guide={guide} />
      ) : (
        <SectionCard><EmptyState bare title={t(canEdit ? 'kn.how.none' : 'kn.noRight')} /></SectionCard>
      )}
    </div>
  )
}
