// One task («تسليماتي» → task): the four steps, what is required, the deadline, the review note, what the partner sent.
import { Clapperboard, Hourglass, Lock, MessageSquareWarning, PartyPopper, Pause, Undo2, X, Package, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useParams } from 'react-router-dom'
import { getMyDelivery } from '../../api/partnerDeliveries'
import { ConfirmCard, ContentRow, ProductMini, ResubmitDialog, StateTag, Steps } from '../../components/partners/deliveries/parts'
import { cairoDay, leftText } from '../../components/partners/deliveries/helpers'
import { DashPage } from '../../components/partners/DashShell'
import { usePartner } from '../../components/partners/partnerContext'
import { Empty, PButton, PLink, Skeleton, Tag, WhatsAppLink } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { Bullets, Facts, LoadError, Section } from '../../components/partners/workParts'
import { PARTNERS_ADD_CONTENT_PATH, PARTNERS_APP_PATH, PARTNERS_CAMPAIGNS_PATH, PARTNERS_DELIVERIES_PATH, PARTNERS_PRODUCTS_PATH, partnerTaskActionPath } from '../../config/routes'
import type { DeliveryState, MyContent, TaskDetail, TaskKind } from '../../types/partnerDeliveries'
import { isGone, workStatusPath } from '../../utils/partnerWork'

export function PartnerDeliveryPage() {
  const { t } = useTranslation('hub')
  const { shell } = usePartner()
  const params = useParams()
  const kind = params.kind === 'campaign' || params.kind === 'batch' ? params.kind : null
  const item = params.item ?? ''
  const { data, failed, error, reload } = useLoad(() => getMyDelivery(kind ?? 'campaign', item), [kind, item])
  if (!kind || shell.suspended) return <Navigate to={kind ? PARTNERS_APP_PATH : PARTNERS_DELIVERIES_PATH} replace />
  const gone = failed && !data && isGone(error)
  return (
    <DashPage title={data?.title ?? t('deliv.taskTitle')} sub={data ? [data.required.text, data.product?.name].filter(Boolean).join(' · ') : undefined} back={PARTNERS_DELIVERIES_PATH}>
      {gone ? (
        <Empty icon={Lock} title={t('deliv.goneTitle')} text={t('deliv.goneText')}><PLink kind="l" to={PARTNERS_DELIVERIES_PATH}>{t('deliv.backToList')}</PLink></Empty>
      ) : failed && !data ? (
        <LoadError onRetry={reload} />
      ) : !data ? (
        <><Skeleton className="h-24" /><Skeleton className="h-44" /></>
      ) : (
        <Body d={data} kind={kind} reload={reload} />
      )}
    </DashPage>
  )
}

const HEAD_TONE: Partial<Record<DeliveryState, string>> = { due: 't-v', late: 't-ro', changes: 't-ro', in_review: 't-wa', waiting_product: 't-wa', done: 't-ok' }

function Body({ d, kind, reload }: { d: TaskDetail; kind: TaskKind; reload: () => void }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const [fixing, setFixing] = useState<MyContent | null>(null)
  const dl = d.delivery
  const state = dl.state
  const addPath = (type: 'post' | 'story') => `${PARTNERS_ADD_CONTENT_PATH}?type=${type}&kind=${kind}&item=${d.item}`
  const left = leftText(t, dl)
  const date = cairoDay(dl.deliverBy, lang)
  const open = state === 'due' || state === 'late'
  const changing = d.contents.find((c) => c.status === 'changes') ?? null
  const hasStory = d.required.anyOf.includes('story')
  const hasPost = d.required.anyOf.some((f) => f === 'post' || f === 'reel')
  const req = d.requirements

  const head: { icon: LucideIcon; title: string; text: string } = (() => {
    switch (state) {
      case 'waiting_product': return { icon: Package, title: t('deliv.head.waiting'), text: t('deliv.head.waitingText') }
      case 'due': return { icon: Clapperboard, title: t('deliv.head.due'), text: t('deliv.head.dueText', { date }) }
      case 'late': return { icon: Clapperboard, title: t('deliv.head.late'), text: t('deliv.head.lateText', { date }) }
      case 'in_review': return { icon: Hourglass, title: t('deliv.head.review'), text: t('deliv.head.reviewText') }
      case 'changes': return { icon: MessageSquareWarning, title: t('deliv.head.changes'), text: t('deliv.head.changesText', { date }) }
      case 'done': return { icon: PartyPopper, title: t('deliv.head.done'), text: t('deliv.head.doneText') }
      case 'paused': return { icon: Pause, title: t('deliv.head.paused'), text: t('deliv.head.pausedText') }
      case 'missed': return { icon: X, title: t('deliv.head.missed'), text: t('deliv.head.missedText') }
      case 'quit': return { icon: Undo2, title: t('deliv.head.quit'), text: t('deliv.head.quitText') }
      default: return { icon: X, title: t('deliv.head.cancelled'), text: t('deliv.head.cancelledText') }
    }
  })()
  const Icon = head.icon
  const problem = dl.problem

  return (
    <>
      {state !== 'quit' && state !== 'cancelled' ? <section className="pp-card"><Steps steps={d.steps} deliverBy={dl.deliverBy} /></section> : null}
      {d.waiting ? <ConfirmCard content={d.waiting} onDone={reload} /> : null}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.4fr_1fr] lg:gap-4">
        <div className="flex flex-col gap-3 lg:gap-4">
          <section className={`pp-hd flex flex-col gap-3 ${HEAD_TONE[state] ?? 't-gr'}`}>
            <div className="flex items-start gap-3">
              <span className="pp-ti !size-12 !bg-[var(--pp-card)]"><Icon size={20} strokeWidth={1.7} aria-hidden /></span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><h2 className="pp-h2 !text-[19px]">{head.title}</h2><StateTag state={state} />{left && (open || state === 'changes') ? <Tag tone={state === 'late' ? 'no' : 'wa'}>{left}</Tag> : null}</div>
                <p className="mt-1">{head.text}</p>
                {dl.extension ? <p className="pp-m pp-s mt-1">{t('deliv.extended', { count: dl.extension.days })}</p> : null}
              </div>
            </div>
            {state === 'changes' && d.note ? <div className="pp-ex"><b>{t('deliv.teamNote')}</b><p>{d.note}</p></div> : null}
            {problem?.answerNote ? <div className="pp-ex"><b>{t('deliv.problem.answer')}</b><p>{problem.answerNote}</p></div> : null}
            {problem && problem.state === 'open' ? <p className="pp-m">{t('deliv.problem.open', { kind: t(`deliv.problem.kind.${problem.kind}`) })}</p> : null}
            {problem?.state === 'resent' ? <p className="pp-m">{t('deliv.problem.resent')}</p> : null}
            {open ? (
              <div className="pp-ex">
                <b>{t('deliv.notShown')}</b>
                <p>{t('deliv.notShownText')}</p>
              </div>
            ) : null}
            <div className="mt-1 flex flex-wrap gap-2">
              {open && hasPost ? <PLink to={addPath('post')}>{t('deliv.addLink')}</PLink> : null}
              {open && hasStory ? <PLink kind={hasPost ? 'l' : 'p'} to={addPath('story')}>{t('deliv.addStory')}</PLink> : null}
              {state === 'changes' && changing ? <PButton onClick={() => setFixing(changing)}>{t('deliv.resubmit.cta')}</PButton> : null}
              {state === 'changes' ? <WhatsAppLink className="pp-b l md">{t('deliv.whatsapp')}</WhatsAppLink> : null}
              {state === 'waiting_product' ? <PLink kind="l" to={PARTNERS_PRODUCTS_PATH}>{t('deliv.trackProduct')}</PLink> : null}
              {state === 'waiting_product' ? <PLink kind="l" to={workStatusPath(kind, d.ref)}>{t('deliv.seeRequest')}</PLink> : null}
              {state === 'done' ? <PLink kind="l" to={PARTNERS_CAMPAIGNS_PATH}>{t('deliv.seeCampaigns')}</PLink> : null}
            </div>
          </section>
          <section className="pp-card flex flex-col gap-1">
            <h2 className="pp-h2">{t('deliv.sentTitle')}</h2>
            {d.contents.length ? (
              <ul className="pp-lines">{d.contents.map((c) => <ContentRow key={c._id} c={c} />)}</ul>
            ) : (
              <p className="pp-m">{t('deliv.sentEmpty')}</p>
            )}
          </section>
        </div>
        <div className="flex h-fit flex-col gap-3 lg:gap-4">
          <section className="pp-card flex flex-col gap-3">
            <h2 className="pp-h2">{t('deliv.requiredTitle')}</h2>
            {d.product ? <ProductMini card={d} /> : null}
            <Facts rows={[
              { label: t('deliv.req.what'), value: d.required.text },
              { label: t('deliv.req.tag'), value: <bdi dir="ltr">{d.tag}</bdi> },
              ...(d.adLabel ? [{ label: t('deliv.req.ad'), value: t('deliv.req.adValue') }] : []),
              ...(d.publicAccount ? [{ label: t('deliv.req.account'), value: t('deliv.req.public') }] : []),
              ...(dl.deliverBy ? [{ label: t('deliv.req.deadline'), value: date }] : []),
              ...(req.minSeconds || req.maxSeconds ? [{ label: t('deliv.req.length'), value: t('deliv.req.seconds', { min: req.minSeconds ?? 0, max: req.maxSeconds ?? '' }) }] : []),
            ]} />
            {req.goal ? <Section title={t('deliv.req.goal')}><p>{req.goal}</p></Section> : null}
            {req.dos?.length ? <Section title={t('deliv.req.dos')}><Bullets tone="yes" items={req.dos} /></Section> : null}
            {req.donts?.length ? <Section title={t('deliv.req.donts')}><Bullets tone="no" items={req.donts} /></Section> : null}
            {typeof req.ideas === 'string' && req.ideas ? <Section title={t('deliv.req.ideas')}><p>{req.ideas}</p></Section> : null}
            {req.exampleUrl ? <a href={req.exampleUrl} target="_blank" rel="noopener noreferrer" className="pp-uline">{t('deliv.req.example')}</a> : null}
          </section>
          {dl.canExtend || dl.canProblem || dl.canQuit ? (
            <section className="pp-card flex flex-col gap-2">
              <h2 className="pp-h2">{t('deliv.needTitle')}</h2>
              <div className="flex flex-wrap gap-2">
                {dl.canExtend ? <PLink kind="l" size="sm" to={partnerTaskActionPath(kind, d.item, 'extend')}>{t('deliv.need.extend')}</PLink> : null}
                {dl.canProblem ? <PLink kind="l" size="sm" to={partnerTaskActionPath(kind, d.item, 'problem')}>{t('deliv.need.problem')}</PLink> : null}
                {dl.canQuit ? <PLink kind="l" size="sm" to={partnerTaskActionPath(kind, d.item, 'quit')}>{t('deliv.need.quit')}</PLink> : null}
              </div>
            </section>
          ) : null}
        </div>
      </div>
      {fixing ? <ResubmitDialog content={fixing} onClose={() => setFixing(null)} onDone={() => { setFixing(null); reload() }} /> : null}
    </>
  )
}
