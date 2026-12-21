// One task («تسليماتي» → task): the four steps, what is required, the deadline, the review note, what the partner sent.
import { AtSign, CalendarClock, Check, ChevronLeft, Clapperboard, Clock, Copy, Globe, Hourglass, Inbox, Info, Link2, Lock, LogOut, Megaphone, MessageSquareWarning, Package, PackageX, PartyPopper, Pause, Target, Timer, Undo2, X, type LucideIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useParams } from 'react-router-dom'
import { getMyDelivery } from '../../api/partnerDeliveries'
import { ConfirmCard, ContentRow, DaysLeft, ResubmitDialog, StateTag, Steps } from '../../components/partners/deliveries/parts'
import { cairoDay } from '../../components/partners/deliveries/helpers'
import { DashPage } from '../../components/partners/DashShell'
import { usePartner } from '../../components/partners/partnerContext'
import { Empty, PButton, PLink, Skeleton, WhatsAppLink } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { LoadError } from '../../components/partners/workParts'
import { PARTNERS_ADD_CONTENT_PATH, PARTNERS_APP_PATH, PARTNERS_CAMPAIGNS_PATH, PARTNERS_DELIVERIES_PATH, PARTNERS_PRODUCTS_PATH, partnerTaskActionPath } from '../../config/routes'
import type { MyContent, TaskDetail, TaskKind } from '../../types/partnerDeliveries'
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


/** The tag to put in the post, with a copy button: the one thing partners get wrong most. */
function TagFact({ tag }: { tag: string }) {
  const { t } = useTranslation('hub')
  const [copied, setCopied] = useState(false)
  const copy = () => {
    void navigator.clipboard?.writeText(tag).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1600) }).catch(() => undefined)
  }
  return (
    <div className="pw-fact tag">
      <span className="pw-fact-i"><AtSign size={16} strokeWidth={1.8} aria-hidden /></span>
      <span className="pw-fact-t"><small>{t('deliv.req.tag')}</small><b><bdi dir="ltr">{tag}</bdi></b></span>
      <button type="button" className="pw-copy" onClick={copy}>{copied ? <Check size={15} strokeWidth={2.4} aria-hidden /> : <Copy size={15} strokeWidth={1.8} aria-hidden />}<span>{copied ? t('deliv.copied') : t('dash.copy')}</span></button>
    </div>
  )
}

function Body({ d, kind, reload }: { d: TaskDetail; kind: TaskKind; reload: () => void }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const [fixing, setFixing] = useState<MyContent | null>(null)
  const dl = d.delivery
  const state = dl.state
  const addPath = (type: 'post' | 'story') => `${PARTNERS_ADD_CONTENT_PATH}?type=${type}&kind=${kind}&item=${d.item}`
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

  const showClock = (open || state === 'changes') && dl.daysLeft !== null
  const facts: { icon: LucideIcon; label: string; value: ReactNode }[] = [
    { icon: Clapperboard, label: t('deliv.req.what'), value: d.required.text },
    ...(dl.deliverBy ? [{ icon: CalendarClock, label: t('deliv.req.deadline'), value: date }] : []),
    ...(req.minSeconds || req.maxSeconds ? [{ icon: Timer, label: t('deliv.req.length'), value: t('deliv.req.seconds', { min: req.minSeconds ?? 0, max: req.maxSeconds ?? '' }) }] : []),
    ...(d.adLabel ? [{ icon: Megaphone, label: t('deliv.req.ad'), value: t('deliv.req.adValue') }] : []),
    ...(d.publicAccount ? [{ icon: Globe, label: t('deliv.req.account'), value: t('deliv.req.public') }] : []),
  ]

  return (
    <>
      {d.waiting ? <ConfirmCard content={d.waiting} onDone={reload} /> : null}
      <section className="pw-hero">
        <div className="pw-hero-top">
          <span className="pw-prod">
            {d.product?.image ? <img src={d.product.image} alt="" /> : <Icon size={30} strokeWidth={1.5} aria-hidden />}
          </span>
          <div className="pw-hero-b">
            <div className="flex flex-wrap items-center gap-2"><h2 className="pw-hero-h">{head.title}</h2><StateTag state={state} /></div>
            <p className="pw-hero-p">{head.text}</p>
            {dl.extension ? <p className="pp-m pp-s mt-1">{t('deliv.extended', { count: dl.extension.days })}</p> : null}
            {state === 'changes' && d.note ? <div className="pp-ex mt-3"><b>{t('deliv.teamNote')}</b><p>{d.note}</p></div> : null}
            {problem?.answerNote ? <div className="pp-ex mt-3"><b>{t('deliv.problem.answer')}</b><p>{problem.answerNote}</p></div> : null}
            {problem && problem.state === 'open' ? <p className="pp-m mt-2">{t('deliv.problem.open', { kind: t(`deliv.problem.kind.${problem.kind}`) })}</p> : null}
            {problem?.state === 'resent' ? <p className="pp-m mt-2">{t('deliv.problem.resent')}</p> : null}
            <div className="pw-hero-acts">
              {open && hasPost ? <PLink to={addPath('post')} icon={Link2}>{t('deliv.addLink')}</PLink> : null}
              {open && hasStory ? <PLink kind={hasPost ? 'l' : 'p'} to={addPath('story')}>{t('deliv.addStory')}</PLink> : null}
              {state === 'changes' && changing ? <PButton onClick={() => setFixing(changing)}>{t('deliv.resubmit.cta')}</PButton> : null}
              {state === 'changes' ? <WhatsAppLink className="pp-b l md">{t('deliv.whatsapp')}</WhatsAppLink> : null}
              {state === 'waiting_product' ? <PLink kind="l" to={PARTNERS_PRODUCTS_PATH}>{t('deliv.trackProduct')}</PLink> : null}
              {state === 'waiting_product' ? <PLink kind="l" to={workStatusPath(kind, d.ref)}>{t('deliv.seeRequest')}</PLink> : null}
              {state === 'done' ? <PLink kind="l" to={PARTNERS_CAMPAIGNS_PATH}>{t('deliv.seeCampaigns')}</PLink> : null}
            </div>
            {open ? <p className="pw-hint"><Info size={14} strokeWidth={1.9} aria-hidden /><span><b>{t('deliv.notShown')}</b> {t('deliv.notShownText')}</span></p> : null}
          </div>
          {showClock ? <DaysLeft d={dl} /> : null}
        </div>
        {state !== 'quit' && state !== 'cancelled' ? <div className="pw-hero-steps"><Steps steps={d.steps} deliverBy={dl.deliverBy} /></div> : null}
      </section>

      <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:gap-4">
        <section className="pp-card flex flex-col gap-5">
          <h2 className="pp-h2">{t('deliv.requiredTitle')}</h2>
          <div className="pw-facts">
            {d.tag ? <TagFact tag={d.tag} /> : null}
            {facts.map((f) => (
              <div key={f.label} className="pw-fact">
                <span className="pw-fact-i"><f.icon size={16} strokeWidth={1.8} aria-hidden /></span>
                <span className="pw-fact-t"><small>{f.label}</small><b>{f.value}</b></span>
              </div>
            ))}
          </div>
          {req.goal ? <div className="pw-goal"><Target size={18} strokeWidth={1.8} aria-hidden /><div><small>{t('deliv.req.goal')}</small><p>{req.goal}</p></div></div> : null}
          {req.dos?.length || req.donts?.length ? (
            <div className="pw-dd">
              {req.dos?.length ? <div className="yes"><h3><Check size={15} strokeWidth={2.4} aria-hidden />{t('deliv.req.dos')}</h3><ul>{req.dos.map((x) => <li key={x}>{x}</li>)}</ul></div> : null}
              {req.donts?.length ? <div className="no"><h3><X size={15} strokeWidth={2.4} aria-hidden />{t('deliv.req.donts')}</h3><ul>{req.donts.map((x) => <li key={x}>{x}</li>)}</ul></div> : null}
            </div>
          ) : null}
          {typeof req.ideas === 'string' && req.ideas ? <div><h3 className="pw-sub">{t('deliv.req.ideas')}</h3><p className="mt-1">{req.ideas}</p></div> : null}
          {req.exampleUrl ? <a href={req.exampleUrl} target="_blank" rel="noopener noreferrer" className="pp-uline">{t('deliv.req.example')}</a> : null}
        </section>

        <div className="flex flex-col gap-3 lg:gap-4">
          <section className="pp-card flex flex-col gap-1">
            <h2 className="pp-h2">{t('deliv.sentTitle')}</h2>
            {d.contents.length ? (
              <ul className="pp-lines">{d.contents.map((c) => <ContentRow key={c._id} c={c} />)}</ul>
            ) : (
              <div className="pw-none"><Inbox size={22} strokeWidth={1.6} aria-hidden /><p>{t('deliv.sentEmpty')}</p></div>
            )}
          </section>
          {dl.canExtend || dl.canProblem || dl.canQuit ? (
            <section className="pp-card flex flex-col gap-1">
              <h2 className="pp-h2">{t('deliv.needTitle')}</h2>
              <ul className="pw-need">
                {dl.canExtend ? <li><Link to={partnerTaskActionPath(kind, d.item, 'extend')}><span className="i"><Clock size={16} strokeWidth={1.8} aria-hidden /></span>{t('deliv.need.extend')}<ChevronLeft size={16} className="go" aria-hidden /></Link></li> : null}
                {dl.canProblem ? <li><Link to={partnerTaskActionPath(kind, d.item, 'problem')}><span className="i"><PackageX size={16} strokeWidth={1.8} aria-hidden /></span>{t('deliv.need.problem')}<ChevronLeft size={16} className="go" aria-hidden /></Link></li> : null}
                {dl.canQuit ? <li><Link to={partnerTaskActionPath(kind, d.item, 'quit')} className="quit"><span className="i"><LogOut size={16} strokeWidth={1.8} aria-hidden /></span>{t('deliv.need.quit')}<ChevronLeft size={16} className="go" aria-hidden /></Link></li> : null}
              </ul>
            </section>
          ) : null}
        </div>
      </div>
      {fixing ? <ResubmitDialog content={fixing} onClose={() => setFixing(null)} onDone={() => { setFixing(null); reload() }} /> : null}
    </>
  )
}
