// The three small forms of a task: more time (extend), a problem with the product, and quitting after receipt.
import { ArrowLeft, CalendarCheck, CalendarClock, Info, Lock, ShieldCheck, TriangleAlert } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { extendMyTask, getMyDelivery, quitMyTask, reportTaskProblem } from '../../api/partnerDeliveries'
import { FilePick, ProductMini, UploadBar } from '../../components/partners/deliveries/parts'
import { cairoDay, deliveryError } from '../../components/partners/deliveries/helpers'
import { DashPage } from '../../components/partners/DashShell'
import { usePartner } from '../../components/partners/partnerContext'
import { Banner, Empty, PButton, PLink, Skeleton } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { Area, LoadError } from '../../components/partners/workParts'
import { PARTNERS_APP_PATH, PARTNERS_DELIVERIES_PATH, partnerTaskPath } from '../../config/routes'
import { useToast } from '../../context/ToastContext'
import { cn } from '../../lib/cn'
import type { ProblemKind, TaskCard, TaskKind } from '../../types/partnerDeliveries'
import { isGone, workStatusPath } from '../../utils/partnerWork'

type Action = 'extend' | 'problem' | 'quit'

export function PartnerTaskActionPage({ action = 'extend' }: { action?: Action }) {
  const { t } = useTranslation('hub')
  const { shell } = usePartner()
  const params = useParams()
  const kind = params.kind === 'campaign' || params.kind === 'batch' ? params.kind : null
  const item = params.item ?? ''
  const { data, failed, error, reload } = useLoad(() => getMyDelivery(kind ?? 'campaign', item), [kind, item])
  if (!kind || shell.suspended) return <Navigate to={kind ? PARTNERS_APP_PATH : PARTNERS_DELIVERIES_PATH} replace />
  const back = partnerTaskPath(kind, item)
  const gone = failed && !data && isGone(error)
  return (
    <DashPage how="deliveries" title={t(`deliv.${action}.title`)} crumb={data?.title} back={back}>
      {gone ? (
        <Empty icon={Lock} title={t('deliv.goneTitle')} text={t('deliv.goneText')}><PLink kind="l" to={PARTNERS_DELIVERIES_PATH}>{t('deliv.backToList')}</PLink></Empty>
      ) : failed && !data ? (
        <LoadError onRetry={reload} />
      ) : !data ? (
        <Skeleton className="h-64" />
      ) : action === 'extend' ? (
        <Extend card={data} kind={kind} />
      ) : action === 'problem' ? (
        <Problem card={data} kind={kind} />
      ) : (
        <Quit card={data} kind={kind} />
      )}
    </DashPage>
  )
}

const Frame = ({ card, children, onSubmit }: { card: TaskCard; children: React.ReactNode; onSubmit: (event: FormEvent) => void }) => (
  <form onSubmit={onSubmit} noValidate className="pp-card mx-auto flex w-full max-w-[640px] flex-col gap-5">
    <ProductMini card={card} />
    {children}
  </form>
)

function Blocked({ title, text, back, children }: { title: string; text: string; back: string; children?: React.ReactNode }) {
  const { t } = useTranslation('hub')
  return (
    <section className="pp-card mx-auto flex w-full max-w-[640px] flex-col gap-3">
      <h2 className="pp-h2">{title}</h2>
      <p>{text}</p>
      <div className="flex flex-wrap gap-2">{children}<PLink kind="l" to={back}>{t('deliv.backToTask')}</PLink></div>
    </section>
  )
}

// ── Extend ──

function Extend({ card, kind }: { card: TaskCard; kind: TaskKind }) {
  const { t, i18n } = useTranslation('hub')
  const toast = useToast()
  const navigate = useNavigate()
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const d = card.delivery
  const back = partnerTaskPath(kind, card.item)
  if (!d.canExtend || !d.deliverBy) {
    const used = d.extension?.by === 'partner'
    return <Blocked title={t('deliv.extend.noTitle')} text={t(used ? 'deliv.err.ALREADY_EXTENDED' : d.deliverBy ? 'deliv.err.TOO_LATE' : 'deliv.extend.noText')} back={back} />
  }
  const next = new Date(new Date(d.deliverBy).getTime() + d.extendDays * 86_400_000).toISOString()
  async function send(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setProblem('')
    try {
      await extendMyTask(kind, card.item, reason.trim() || undefined)
      toast.success(t('deliv.extend.done'))
      navigate(back)
    } catch (error) {
      setProblem(deliveryError(t, error))
      setBusy(false)
    }
  }
  return (
    <Frame card={card} onSubmit={(e) => void send(e)}>
      <div className="pw-swap">
        <div className="pw-date">
          <span className="pw-date-i"><CalendarClock size={18} strokeWidth={1.8} aria-hidden /></span>
          <small>{t('deliv.extend.now')}</small>
          <b>{cairoDay(d.deliverBy, i18n.language)}</b>
        </div>
        <span className="pw-swap-a" aria-hidden><ArrowLeft size={18} strokeWidth={2} /></span>
        <div className="pw-date new">
          <span className="pw-date-i"><CalendarCheck size={18} strokeWidth={1.8} aria-hidden /></span>
          <small>{t('deliv.extend.new')}</small>
          <b>{cairoDay(next, i18n.language)}</b>
          <span className="pw-plus">{t('deliv.extend.plus', { count: d.extendDays })}</span>
        </div>
      </div>
      <p className="pw-note"><Info size={15} strokeWidth={1.9} aria-hidden />{t('deliv.extend.once')}</p>
      <Area label={`${t('deliv.extend.reason')} ${t('deliv.optional')}`} placeholder={t('deliv.extend.placeholder')} value={reason} onChange={setReason} max={300} />
      <p className="pw-note ok"><ShieldCheck size={15} strokeWidth={1.9} aria-hidden />{t('deliv.extend.safe', { date: cairoDay(next, i18n.language) })}</p>
      {problem ? <p role="alert" className="pp-alert">{problem}</p> : null}
      <div className="pw-form-acts">
        <PButton type="submit" size="lg" loading={busy}>{t('deliv.extend.send', { count: d.extendDays })}</PButton>
        <PLink kind="l" size="lg" to={back}>{t('deliv.cancel')}</PLink>
      </div>
    </Frame>
  )
}

// ── Problem ──

const PROBLEMS: ProblemKind[] = ['not_arrived', 'broken', 'wrong']

function Problem({ card, kind }: { card: TaskCard; kind: TaskKind }) {
  const { t } = useTranslation('hub')
  const toast = useToast()
  const navigate = useNavigate()
  const [what, setWhat] = useState<ProblemKind>('not_arrived')
  const [note, setNote] = useState('')
  const [photo, setPhoto] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [percent, setPercent] = useState(0)
  const [problem, setProblem] = useState('')
  const back = partnerTaskPath(kind, card.item)
  if (!card.delivery.canProblem) {
    const open = card.delivery.problem?.state === 'open'
    return <Blocked title={t('deliv.problem.noTitle')} text={t(open ? 'deliv.err.PROBLEM_OPEN' : 'deliv.problem.noText')} back={back} />
  }
  async function send(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setProblem('')
    try {
      await reportTaskProblem(kind, card.item, { kind: what, note, photo }, setPercent)
      toast.success(t('deliv.problem.done'))
      navigate(back)
    } catch (error) {
      setProblem(deliveryError(t, error))
      setBusy(false)
    }
  }
  return (
    <Frame card={card} onSubmit={(e) => void send(e)}>
      <div role="radiogroup" aria-label={t('deliv.problem.title')} className="flex flex-wrap gap-2">
        {PROBLEMS.map((p) => (
          <button key={p} type="button" role="radio" aria-checked={what === p} className={cn('pp-chip', what === p && 'on')} onClick={() => setWhat(p)}>{t(`deliv.problem.kind.${p}`)}</button>
        ))}
      </div>
      <Area label={`${t('deliv.problem.note')} ${t('deliv.optional')}`} placeholder={t('deliv.problem.placeholder')} value={note} onChange={setNote} max={500} />
      <FilePick label={t('deliv.problem.photo')} kind="photo" accept="image/*" file={photo} onPick={setPhoto} optional />
      <div className="pp-ex"><b>{t('deliv.problem.pauseTitle')}</b><p>{t('deliv.problem.pauseText')}</p></div>
      {busy && photo ? <UploadBar percent={percent} /> : null}
      {problem ? <p role="alert" className="pp-alert">{problem}</p> : null}
      <div className="flex flex-wrap gap-2">
        <PButton type="submit" size="lg" loading={busy}>{t('deliv.problem.send')}</PButton>
        <PLink kind="l" size="lg" to={back}>{t('deliv.cancel')}</PLink>
      </div>
    </Frame>
  )
}

// ── Quit ──

function Quit({ card, kind }: { card: TaskCard; kind: TaskKind }) {
  const { t } = useTranslation('hub')
  const toast = useToast()
  const navigate = useNavigate()
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const [reasonError, setReasonError] = useState('')
  const back = partnerTaskPath(kind, card.item)
  const d = card.delivery
  if (d.state === 'waiting_product') {
    return (
      <Blocked title={t('deliv.quit.beforeTitle')} text={t('deliv.quit.beforeText')} back={back}>
        <PLink to={workStatusPath(kind, card.ref)}>{t('deliv.quit.beforeGo')}</PLink>
      </Blocked>
    )
  }
  if (!d.canQuit) return <Blocked title={t('deliv.quit.noTitle')} text={t('deliv.quit.noText')} back={back} />
  async function send(event: FormEvent) {
    event.preventDefault()
    setProblem('')
    setReasonError('')
    if (reason.trim().length < 3) return setReasonError(t('deliv.quit.reasonNeeded'))
    setBusy(true)
    try {
      await quitMyTask(kind, card.item, reason.trim())
      toast.success(t('deliv.quit.done'))
      navigate(PARTNERS_DELIVERIES_PATH)
    } catch (error) {
      setProblem(deliveryError(t, error))
      setBusy(false)
    }
  }
  return (
    <Frame card={card} onSubmit={(e) => void send(e)}>
      <Banner tone="wa" icon={TriangleAlert} title={t('deliv.quit.warnTitle')}>{t('deliv.quit.warnText')}</Banner>
      <Area label={t('deliv.quit.reason')} hint={t('deliv.quit.reasonHint')} placeholder={t('deliv.quit.placeholder')} value={reason} onChange={setReason} max={300} error={reasonError} />
      {problem ? <p role="alert" className="pp-alert">{problem}</p> : null}
      <div className="flex flex-wrap gap-2">
        <PButton type="submit" size="lg" loading={busy}>{t('deliv.quit.send')}</PButton>
        <PLink kind="l" size="lg" to={back}>{t('deliv.quit.keep')}</PLink>
      </div>
    </Frame>
  )
}
