// One task («تسليماتي» → task): the four steps, what is required, the deadline, the review note, what the partner sent.
import { AtSign, Check, ChevronLeft, Clapperboard, Clock, Copy, Globe, Hourglass, Inbox, Info, Link2, Lock, LogOut, Megaphone, MessageSquareWarning, Package, PackageX, PartyPopper, Pause, Target, Undo2, X, type LucideIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useParams } from 'react-router-dom'
import { getMyDelivery } from '../../api/partnerDeliveries'
import mark from '../../assets/oxxila-logo-mark.svg'
import { ConfirmCard, ContentRow, ResubmitDialog } from '../../components/partners/deliveries/parts'
import { SendVideoButton } from '../../components/partners/deliveries/SendVideo'
import { cairoDay } from '../../components/partners/deliveries/helpers'
import { DashPage, MetaChip } from '../../components/partners/DashShell'
import { usePartner } from '../../components/partners/partnerContext'
import { Empty, PLink, Skeleton, WhatsAppLink } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { LoadError } from '../../components/partners/workParts'
import { PARTNERS_ADD_CONTENT_PATH, PARTNERS_APP_PATH, PARTNERS_CAMPAIGNS_PATH, PARTNERS_DELIVERIES_PATH, PARTNERS_PRODUCTS_PATH, partnerTaskActionPath } from '../../config/routes'
import type { MyContent, TaskDetail, TaskKind } from '../../types/partnerDeliveries'
import { isGone, workStatusPath } from '../../utils/partnerWork'
import { num } from '../../utils/partnerDash'
import { cn } from '../../lib/cn'
import '../../styles/partners-task.css'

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
    <DashPage how="deliveries" title={data?.title ?? t('deliv.taskTitle')} meta={data ? <><MetaChip icon={Clapperboard}>{data.required.text}</MetaChip>{data.product ? <MetaChip img={data.product.image} icon={Package}>{data.product.name}</MetaChip> : null}</> : undefined} back={PARTNERS_DELIVERIES_PATH}>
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


/** Copy the tag in one tap: the one thing partners get wrong most. */
function CopyTag({ tag }: { tag: string }) {
  const { t } = useTranslation('hub')
  const [copied, setCopied] = useState(false)
  const copy = () => {
    void navigator.clipboard?.writeText(tag).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1600) }).catch(() => undefined)
  }
  return (
    <button type="button" className={cn('pt-tag', copied && 'ok')} onClick={copy}>
      <bdi dir="ltr">{tag}</bdi>
      <span className="pt-tag-a">{copied ? <Check size={14} strokeWidth={2.6} aria-hidden /> : <Copy size={14} strokeWidth={2} aria-hidden />}{copied ? t('deliv.copied') : t('dash.copy')}</span>
    </button>
  )
}

/** The four steps, on the dark banner. */
function Journey({ d }: { d: TaskDetail }) {
  const { t, i18n } = useTranslation('hub')
  const finished = (s: TaskDetail['steps'][number]) => s.done || (s.key === 'review' && s.state === 'approved')
  const at = d.steps.findIndex((s) => !finished(s))
  return (
    <ol className="pt-journey" aria-label={t('deliv.step.aria')}>
      {d.steps.map((s, i) => {
        const done = finished(s)
        const label = done ? t(`deliv.step.${s.key}Done`) : s.key === 'review' && s.state === 'changes' ? t('deliv.step.reviewChanges') : t(`deliv.step.${s.key}`)
        const sub = s.at && done ? cairoDay(s.at, i18n.language) : s.key === 'posted' && d.delivery.deliverBy ? t('deliv.step.until', { date: cairoDay(d.delivery.deliverBy, i18n.language) }) : null
        return (
          <li key={s.key} className={cn(done && 'done', i === at && 'now')} aria-current={i === at ? 'step' : undefined}>
            <span className="n">{done ? <Check size={14} strokeWidth={3} aria-hidden /> : i + 1}</span>
            <span className="t"><b>{label}</b>{sub ? <small>{sub}</small> : null}</span>
          </li>
        )
      })}
    </ol>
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
  const problem = dl.problem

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
  const HeadIcon = head.icon
  const clock = (open || state === 'changes') && dl.daysLeft !== null
  const late = state === 'late' || (dl.daysLeft ?? 0) < 0
  const tone = state === 'done' ? 'ok' : state === 'missed' || state === 'quit' || state === 'cancelled' ? 'off' : late ? 'late' : ''

  // «إزاي تسلّم»: what to do, in order.
  const length = req.minSeconds || req.maxSeconds ? t('deliv.req.seconds', { min: req.minSeconds ?? 0, max: req.maxSeconds ?? '' }) : ''
  const todo: { icon: LucideIcon; text: ReactNode; sub?: string }[] = [
    { icon: Clapperboard, text: t('deliv.how.shoot', { what: d.required.text }), sub: length || undefined },
    ...(d.tag ? [{ icon: AtSign, text: <span className="pt-how-tag">{t('deliv.how.tag')} <CopyTag tag={d.tag} /></span> }] : []),
    ...(d.adLabel ? [{ icon: Megaphone, text: t('deliv.how.ad') }] : []),
    ...(d.publicAccount ? [{ icon: Globe, text: t('deliv.how.public') }] : []),
    { icon: Link2, text: dl.deliverBy ? t('deliv.how.post', { date }) : t('deliv.how.postNoDate') },
  ]
  const idea = req.goal || req.dos?.length || req.donts?.length || (typeof req.ideas === 'string' && req.ideas) || req.exampleUrl

  return (
    <>
      {d.waiting ? <ConfirmCard content={d.waiting} onDone={reload} /> : null}

      <section className={cn('pt-hero', tone)}>
        <img src={mark} alt="" aria-hidden className="pt-hero-mark" />
        <div className="pt-hero-top">
          <span className="pt-hero-img">
            {d.product?.image ? <img src={d.product.image} alt="" /> : <HeadIcon size={34} strokeWidth={1.5} aria-hidden />}
          </span>
          <div className="pt-hero-b">
            <span className="pt-kick"><HeadIcon size={14} strokeWidth={2} aria-hidden />{t(kind === 'batch' ? 'pWork.fromBatch' : 'pWork.fromCampaign')}</span>
            <h2>{head.title}</h2>
            <p>{head.text}</p>
            {dl.extension ? <p className="pt-small">{t('deliv.extended', { count: dl.extension.days })}</p> : null}
            <div className="pt-acts">
              {open && hasPost ? <Link className="pt-b1" to={addPath('post')}><Link2 size={17} strokeWidth={2} aria-hidden />{t('deliv.addLink')}</Link> : null}
              {open && hasStory ? <Link className={hasPost ? 'pt-b2' : 'pt-b1'} to={addPath('story')}>{t('deliv.addStory')}</Link> : null}
              {state === 'changes' && changing ? <button type="button" className="pt-b1" onClick={() => setFixing(changing)}>{t('deliv.resubmit.cta')}</button> : null}
              {state === 'changes' ? <WhatsAppLink className="pt-b2">{t('deliv.whatsapp')}</WhatsAppLink> : null}
              {state === 'waiting_product' ? <Link className="pt-b1" to={PARTNERS_PRODUCTS_PATH}>{t('deliv.trackProduct')}</Link> : null}
              {state === 'waiting_product' ? <Link className="pt-b2" to={workStatusPath(kind, d.ref)}>{t('deliv.seeRequest')}</Link> : null}
              {state === 'done' ? <Link className="pt-b1" to={PARTNERS_CAMPAIGNS_PATH}>{t('deliv.seeCampaigns')}</Link> : null}
            </div>
            {open ? <p className="pt-small pt-hint"><Info size={14} strokeWidth={2} aria-hidden />{t('deliv.notShown')} {t('deliv.notShownText')}</p> : null}
          </div>
          {clock ? (
            <div className="pt-clock">
              <b>{late ? '!' : num(dl.daysLeft ?? 0)}</b>
              <span>{late ? t('deliv.lateTag') : dl.daysLeft === 0 ? t('pWork.lastDay') : t('deliv.daysLeftUnit', { count: dl.daysLeft ?? 0 })}</span>
              {dl.deliverBy ? <small>{t('deliv.lastDate', { date })}</small> : null}
            </div>
          ) : null}
        </div>
        {state !== 'quit' && state !== 'cancelled' ? <Journey d={d} /> : null}
      </section>

      {state === 'changes' && d.note ? <div className="pt-note wa"><MessageSquareWarning size={18} strokeWidth={1.8} aria-hidden /><div><b>{t('deliv.teamNote')}</b><p>{d.note}</p></div></div> : null}
      {problem?.answerNote ? <div className="pt-note"><Info size={18} strokeWidth={1.8} aria-hidden /><div><b>{t('deliv.problem.answer')}</b><p>{problem.answerNote}</p></div></div> : null}
      {problem && problem.state === 'open' ? <div className="pt-note"><Info size={18} strokeWidth={1.8} aria-hidden /><p>{t('deliv.problem.open', { kind: t(`deliv.problem.kind.${problem.kind}`) })}</p></div> : null}
      {problem?.state === 'resent' ? <div className="pt-note"><Info size={18} strokeWidth={1.8} aria-hidden /><p>{t('deliv.problem.resent')}</p></div> : null}

      <div className="pt-grid">
        <div className="pt-main">
          <section className="pt-card">
            <h2 className="pt-h">{t('deliv.how.title')}</h2>
            <ol className="pt-how">
              {todo.map((x, i) => (
                <li key={i}>
                  <span className="pt-how-n">{i + 1}</span>
                  <span className="pt-how-i"><x.icon size={17} strokeWidth={1.8} aria-hidden /></span>
                  <span className="pt-how-t">{x.text}{x.sub ? <small>{x.sub}</small> : null}</span>
                </li>
              ))}
            </ol>
          </section>

          {idea ? (
            <section className="pt-card">
              <h2 className="pt-h">{t('deliv.how.idea')}</h2>
              {req.goal ? <blockquote className="pt-goal"><Target size={18} strokeWidth={1.8} aria-hidden /><div><small>{t('deliv.req.goal')}</small><p>{req.goal}</p></div></blockquote> : null}
              {req.dos?.length || req.donts?.length ? (
                <div className="pt-dd">
                  {req.dos?.length ? <div><h3 className="yes">{t('deliv.req.dos')}</h3><ul>{req.dos.map((x) => <li key={x}><Check size={15} strokeWidth={2.6} aria-hidden className="yes" />{x}</li>)}</ul></div> : null}
                  {req.donts?.length ? <div><h3 className="no">{t('deliv.req.donts')}</h3><ul>{req.donts.map((x) => <li key={x}><X size={15} strokeWidth={2.6} aria-hidden className="no" />{x}</li>)}</ul></div> : null}
                </div>
              ) : null}
              {typeof req.ideas === 'string' && req.ideas ? <div className="pt-ideas"><h3>{t('deliv.req.ideas')}</h3><p>{req.ideas}</p></div> : null}
              {req.exampleUrl ? <a href={req.exampleUrl} target="_blank" rel="noopener noreferrer" className="pp-uline mt-3 inline-block">{t('deliv.req.example')}</a> : null}
            </section>
          ) : null}
        </div>

        <aside className="pt-side">
          <section className="pt-card">
            <h2 className="pt-h">{t('deliv.sentTitle')}</h2>
            {d.contents.length ? (
              <ul className="pp-lines">{d.contents.map((c) => <ContentRow key={c._id} c={c} action={c.file.send ? <SendVideoButton content={c} onDone={reload} /> : undefined} />)}</ul>
            ) : (
              <div className="pt-empty"><span><Inbox size={20} strokeWidth={1.7} aria-hidden /></span><p>{t('deliv.sentEmpty')}</p></div>
            )}
          </section>
          {dl.canExtend || dl.canProblem || dl.canQuit ? (
            <section className="pt-card">
              <h2 className="pt-h">{t('deliv.needTitle')}</h2>
              <ul className="pt-need">
                {dl.canExtend ? <li><Link to={partnerTaskActionPath(kind, d.item, 'extend')}><Clock size={17} strokeWidth={1.8} aria-hidden />{t('deliv.need.extend')}<ChevronLeft size={16} className="go" aria-hidden /></Link></li> : null}
                {dl.canProblem ? <li><Link to={partnerTaskActionPath(kind, d.item, 'problem')}><PackageX size={17} strokeWidth={1.8} aria-hidden />{t('deliv.need.problem')}<ChevronLeft size={16} className="go" aria-hidden /></Link></li> : null}
                {dl.canQuit ? <li><Link to={partnerTaskActionPath(kind, d.item, 'quit')} className="quit"><LogOut size={17} strokeWidth={1.8} aria-hidden />{t('deliv.need.quit')}<ChevronLeft size={16} className="go" aria-hidden /></Link></li> : null}
              </ul>
            </section>
          ) : null}
        </aside>
      </div>
      {fixing ? <ResubmitDialog content={fixing} onClose={() => setFixing(null)} onDone={() => { setFixing(null); reload() }} /> : null}
    </>
  )
}
