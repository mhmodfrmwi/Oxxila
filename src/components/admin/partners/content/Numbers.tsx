// The numbers of a post. Meta fills what it can by itself; the AI reads the screenshots when somebody asks; the rest by hand.
import { ArrowLeftRight, Check, Loader2, Minus, PenLine, Plus, RefreshCw, ScanLine, Sparkles, TriangleAlert } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { mediaUrl } from '../../../../api/admin/media'
import { aiRead, aiTake, metaRead, updateContent } from '../../../../api/partnerContent.admin'
import { useToast } from '../../../../context/ToastContext'
import { cn } from '../../../../lib/cn'
import { STAT_KEYS, type AiReason, type ContentCard, type ContentFormat, type FileRef, type MissingWhy, type StatKey } from '../../../../types/partnerContentAdmin'
import { focusRingClasses } from '../../../ui/interactionStyles'
import { AdminButton } from '../../ui/AdminButton'
import { adminInputClass } from '../../ui/adminInputStyles'
import { Dialog } from '../../ui/Dialog'
import { useAct, useCT } from './helpers'

/** The numbers worth having, per format (the server's list). */
const RELEVANT: Record<ContentFormat, StatKey[]> = {
  reel: ['views', 'reach', 'likes', 'comments', 'shares', 'saves'],
  post: ['reach', 'likes', 'comments', 'shares', 'saves', 'views'],
  story: ['views', 'reach', 'replies', 'shares', 'linkClicks'],
}
const keysOf = (card: ContentCard) => STAT_KEYS.filter((k) => RELEVANT[card.format].includes(k) || card.stats[k] != null)
/** Long enough to see that it is reading. */
const SCAN_MS = 1800

type Step = 'idle' | 'reading' | 'read' | 'failed'

export function NumbersPanel({ card, can, canEdit, onSaved }: { card: ContentCard; can: { ai: boolean; meta: boolean }; canEdit: boolean; onSaved: () => void }) {
  const { t, num, err } = useCT()
  const { busy, run } = useAct(onSaved)
  const [step, setStep] = useState<Step>(card.ai.proposed ? 'read' : card.ai.status === 'failed' && card.ai.reason ? 'failed' : 'idle')
  const [read, setRead] = useState<ContentCard>(card)
  const [why, setWhy] = useState(card.ai.reason ? t(`content.aiReason.${card.ai.reason}`) : '')
  const [writing, setWriting] = useState(false)
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => { alive.current = false }
  }, [])
  const keys = keysOf(card)
  const lost = keys.filter((k) => card.stats[k] == null)
  const askMeta = can.meta && card.platform === 'instagram' && card.format !== 'story' && lost.some((k) => ['waiting', 'not_found', 'personal', 'no_handle', 'off'].includes(card.missing[k] ?? ''))

  const canScan = card.statShots.length > 0 && can.ai
  const names = (list: StatKey[]) => list.map((k) => t(`content.stats.${k}`)).join(t('content.num.comma'))
  const from = (source: 'meta' | 'ai') => keys.filter((k) => card.stats[k] != null && card.statsSource[k] === source)
  const [byMeta, byAi] = [from('meta'), from('ai')]
  /** The step to take now: Meta while it was not asked, then the AI, then by hand. */
  const next = askMeta && lost.some((k) => card.missing[k] === 'waiting') ? 1 : canScan && step !== 'failed' && (step !== 'idle' || !byAi.length) ? 2 : 3

  async function scan() {
    setStep('reading')
    const wait = new Promise((done) => setTimeout(done, SCAN_MS))
    try {
      const answer = (await aiRead(card._id)).data!
      await wait
      if (!alive.current) return
      setRead(answer)
      if (answer.ai.proposed) setStep('read')
      else {
        setWhy(t(`content.aiReason.${(answer.ai.reason ?? 'bad_answer') as AiReason}`))
        setStep('failed')
      }
    } catch (error) {
      if (!alive.current) return
      setWhy(err(error))
      setStep('failed')
    }
  }

  /** Shown while something is missing or being read. */
  const steps = lost.length > 0 || step !== 'idle'
  return (
    <section aria-label={t('content.stats.title')} className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-primary-text">{t('content.stats.title')}</h3>
        {canEdit && !steps ? (
          <div className="flex flex-wrap gap-1.5">
            <AdminButton size="sm" variant="ghost" onClick={() => setWriting(true)}><PenLine size={14} aria-hidden /> {t('content.num.editFirst')}</AdminButton>
            {canScan ? <AdminButton size="sm" variant="ghost" onClick={() => void scan()}><ScanLine size={15} aria-hidden /> {t('content.num.scanAgain')}</AdminButton> : null}
          </div>
        ) : null}
      </div>

      <dl className="grid grid-cols-3 gap-2">
        {keys.map((k) => {
          const value = card.stats[k]
          const source = card.statsSource[k]
          return (
            <div key={k} className={cn('flex min-w-0 flex-col rounded-xl px-3 py-2.5', value != null ? 'bg-primary-text/[0.045]' : 'border border-dashed border-primary-text/15')}>
              <dt className="truncate text-xs text-primary-text/70">{t(`content.stats.${k}`)}</dt>
              <dd className="flex flex-wrap items-baseline justify-between gap-x-2">
                <b className={cn('text-lg tabular-nums', value != null ? 'text-primary-text' : 'font-normal text-primary-text/35')}>{value != null ? num(value) : '—'}</b>
                {value != null && source ? <span className={cn('text-[11px] font-medium', source === 'meta' ? 'text-accent' : source === 'ai' ? 'text-support-warning' : 'text-primary-text/60')}>{t(`content.num.from_${source}`)}</span> : null}
              </dd>
            </div>
          )
        })}
      </dl>

      {steps ? (
        <ol aria-label={t('content.num.steps')} className="flex flex-col">
          <NumStep n={1} title={t('content.num.s_meta')} now={next === 1} done={byMeta.length > 0}
            action={canEdit && askMeta ? <AdminButton size="sm" variant={next === 1 ? 'primary' : 'ghost'} loading={busy === 'meta'} disabled={step === 'reading'} onClick={() => void run('meta', () => metaRead(card._id), t('content.num.metaDone'))}><RefreshCw size={14} aria-hidden /> {t('content.num.askMeta')}</AdminButton> : null}>
            {byMeta.length ? <p>{t('content.num.metaGot', { list: names(byMeta) })}</p> : null}
            <Why card={card} lost={lost} />
          </NumStep>
          <NumStep n={2} title={t('content.num.s_ai')} now={next === 2} done={byAi.length > 0} failed={step === 'failed'}
            action={canEdit && canScan && (step === 'idle' || step === 'failed') ? <AdminButton size="sm" variant={next === 2 ? 'primary' : 'ghost'} onClick={() => void scan()}><ScanLine size={15} aria-hidden /> {t(step === 'failed' ? 'common.retry' : byAi.length ? 'content.num.scanAgain' : 'content.num.scanShort')}</AdminButton> : null}>
            {step === 'reading' ? <Scan shots={card.statShots} keys={RELEVANT[card.format]} />
              : step === 'read' && read.ai.proposed && canEdit ? <Proposed card={card} read={read} onDone={() => { setStep('idle'); onSaved() }} onSkip={() => setStep('idle')} onWrite={() => setWriting(true)} />
                : step === 'failed' ? <p role="alert" className="text-primary-text"><b className="font-semibold">{t('content.num.failed')}</b> {why}</p>
                  : <p>{byAi.length ? t('content.num.aiGot', { list: names(byAi) }) : t(!card.statShots.length ? 'content.num.aiNoShot' : !can.ai ? 'content.num.aiOff' : 'content.num.aiCan')}</p>}
          </NumStep>
          <NumStep n={3} last title={t('content.num.s_hand')} now={next === 3}
            action={canEdit ? <AdminButton size="sm" variant={next === 3 ? 'primary' : 'ghost'} disabled={step === 'reading'} onClick={() => setWriting(true)}><PenLine size={14} aria-hidden /> {t('content.num.writeNow')}</AdminButton> : null}>
            <p>{t('content.num.handHelp')} {t('content.num.optional')}</p>
          </NumStep>
        </ol>
      ) : null}

      {writing ? <WriteNumbers card={card} suggested={read.ai.proposed ?? {}} onClose={() => setWriting(false)} onSaved={() => { setWriting(false); setStep('idle'); onSaved() }} /> : null}
    </section>
  )
}

/** One way to get the numbers, with how it went. A line joins it to the next. */
function NumStep({ n, title, now, done = false, failed = false, last = false, action, children }: { n: number; title: string; now: boolean; done?: boolean; failed?: boolean; last?: boolean; action?: ReactNode; children: ReactNode }) {
  return (
    <li aria-current={now ? 'step' : undefined} data-testid={`num-step-${n}`} className={cn('relative grid grid-cols-[28px_minmax(0,1fr)] gap-x-3', !last && 'pb-4')}>
      {last ? null : <span aria-hidden className="absolute start-[13px] top-8 bottom-1 w-0.5 rounded-full bg-primary-text/10" />}
      <span aria-hidden className={cn('grid size-7 place-items-center rounded-full text-xs font-bold tabular-nums', failed ? 'bg-support-warning/15 text-support-warning' : done ? 'bg-support-success/15 text-support-success' : now ? 'bg-accent text-on-emphasis' : 'bg-primary-text/[0.08] text-primary-text/70')}>
        {failed ? <TriangleAlert size={14} /> : done ? <Check size={15} /> : n}
      </span>
      <div className="flex min-w-0 flex-col gap-1.5">
        <div className="flex min-h-7 flex-wrap items-center justify-between gap-2"><b className="text-sm font-semibold text-primary-text">{title}</b>{action}</div>
        <div className="flex flex-col gap-1.5 text-xs leading-5 text-primary-text/70">{children}</div>
      </div>
    </li>
  )
}

/** Why some are missing, one line for each reason. */
function Why({ card, lost }: { card: ContentCard; lost: StatKey[] }) {
  const { t, ar } = useCT()
  const reasons = [...new Set(lost.map((k) => card.missing[k]).filter(Boolean))] as MissingWhy[]
  if (!reasons.length) return null
  return (
    <ul className="flex flex-col gap-1.5 text-xs leading-5 text-primary-text/70">
      {reasons.map((why) => (
        <li key={why} className="flex gap-2">
          <Minus size={13} aria-hidden className="mt-1 shrink-0 text-primary-text/40" />
          <span><b className="font-semibold text-primary-text/85">{lost.filter((k) => card.missing[k] === why).map((k) => t(`content.stats.${k}`)).join(ar ? '، ' : ', ')}:</b> {t(`content.why.${why}`)}</span>
        </li>
      ))}
    </ul>
  )
}

/** A quiet line passes over the screenshot while the words say what it looks for. */
function Scan({ shots, keys }: { shots: FileRef[]; keys: StatKey[] }) {
  const { t } = useCT()
  const [at, setAt] = useState(0)
  useEffect(() => {
    const timer = window.setInterval(() => setAt((n) => n + 1), 650)
    return () => window.clearInterval(timer)
  }, [])
  const shot = shots[Math.floor(at / keys.length) % shots.length]
  return (
    <div className="grid grid-cols-[104px_minmax(0,1fr)] items-center gap-4 rounded-2xl bg-accent/[0.07] p-3.5" role="status" aria-label={t('content.num.reading')}>
      <span className="pa-scan relative block h-36 overflow-hidden rounded-xl bg-primary-text/[0.06]">
        <img src={mediaUrl(shot.watch)} alt="" className="size-full object-cover object-top" />
      </span>
      <span className="flex min-w-0 flex-col gap-2">
        <b className="flex items-center gap-2 text-sm font-semibold text-primary-text"><Loader2 size={15} className="animate-spin text-accent motion-reduce:hidden" aria-hidden />{t('content.num.reading')}</b>
        <span key={at % keys.length} className="pa-word text-sm text-primary-text/75">{t('content.num.readingOne', { what: t(`content.stats.${keys[at % keys.length]}`) })}</span>
      </span>
    </div>
  )
}

/** What the AI read. Nothing is saved until the team takes it. */
function Proposed({ card, read, onDone, onSkip, onWrite }: { card: ContentCard; read: ContentCard; onDone: () => void; onSkip: () => void; onWrite: () => void }) {
  const { t, num } = useCT()
  const { busy, run } = useAct()
  const proposed = read.ai.proposed ?? {}
  const rows = STAT_KEYS.filter((k) => proposed[k] != null)
  const clash = (k: StatKey) => card.stats[k] != null && card.stats[k] !== proposed[k] && card.statsSource[k] !== 'ai'
  /** Where both have a number, the one on the page stays unless they pick the other. */
  const [swap, setSwap] = useState<Set<StatKey>>(new Set())
  const taking = rows.filter((k) => card.stats[k] !== proposed[k] && (!clash(k) || swap.has(k)))
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-accent/[0.07] p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-primary-text"><Sparkles size={16} aria-hidden className="text-accent" />{t('content.num.readTitle')}</p>
      <ul className="flex flex-col divide-y divide-primary-text/[0.08]">
        {rows.map((k, i) => (
          <li key={k} className="pa-rise flex min-h-10 flex-wrap items-center justify-between gap-x-3 gap-y-1 py-1.5 text-sm" style={{ animationDelay: `${i * 130}ms` }}>
            <span className="text-primary-text/75">{t(`content.stats.${k}`)}</span>
            {card.stats[k] === proposed[k] ? (
              <span className="flex items-center gap-1.5 tabular-nums text-primary-text"><Check size={14} aria-hidden className="text-support-success" />{t('content.num.same', { n: num(proposed[k]!) })}</span>
            ) : !clash(k) ? (
              <b className="text-base tabular-nums text-primary-text">{num(proposed[k]!)}</b>
            ) : card.statsSource[k] === 'manual' ? (
              <span className="text-xs text-primary-text/70">{t('content.num.keepsManual', { mine: num(card.stats[k]!), n: num(proposed[k]!) })}</span>
            ) : (
              <span role="radiogroup" aria-label={t('content.num.pick', { what: t(`content.stats.${k}`) })} className="inline-flex rounded-lg bg-primary-text/[0.06] p-0.5 text-xs">
                {([false, true] as const).map((ai) => (
                  <button key={String(ai)} type="button" role="radio" aria-checked={swap.has(k) === ai} onClick={() => setSwap((old) => { const next = new Set(old); if (ai) next.add(k); else next.delete(k); return next })} className={cn('rounded-md px-2 py-1 tabular-nums', focusRingClasses, swap.has(k) === ai ? 'bg-accent font-semibold text-on-emphasis' : 'text-primary-text/70')}>
                    {t(ai ? 'content.num.shot' : 'content.num.from_meta')} {num(ai ? proposed[k]! : card.stats[k]!)}
                  </button>
                ))}
              </span>
            )}
          </li>
        ))}
      </ul>
      {read.ai.unclear.length ? <p className="text-xs leading-5 text-primary-text/70">{t('content.num.unclear', { list: read.ai.unclear.map((k) => t(`content.stats.${k}`)).join(t('content.num.comma')) })}</p> : null}
      {rows.some((k) => clash(k) && card.statsSource[k] === 'meta') ? <p className="flex items-start gap-1.5 text-xs leading-5 text-primary-text/70"><ArrowLeftRight size={13} aria-hidden className="mt-1 shrink-0" />{t('content.num.differs')}</p> : null}
      <div className="flex flex-wrap gap-2">
        {taking.length ? (
          <AdminButton size="sm" loading={busy === 'take'} onClick={() => void run('take', () => aiTake(card._id, Object.fromEntries(taking.map((k) => [k, proposed[k]!]))), t('content.toast.saved')).then((ok) => ok && onDone())}><Check size={15} aria-hidden /> {t('content.num.take')}</AdminButton>
        ) : <AdminButton size="sm" onClick={onSkip}>{t('content.num.ok')}</AdminButton>}
        <AdminButton size="sm" variant="secondary" onClick={onWrite}><PenLine size={14} aria-hidden /> {t('content.num.editFirst')}</AdminButton>
        {taking.length ? <AdminButton size="sm" variant="ghost" onClick={onSkip}>{t('content.num.leave')}</AdminButton> : null}
      </div>
    </div>
  )
}

/** The screenshot big and beside it the boxes: the missing ones first in line. */
export function WriteNumbers({ card, suggested, onClose, onSaved }: { card: ContentCard; suggested: Partial<Record<StatKey, number>>; onClose: () => void; onSaved: () => void }) {
  const { t, err } = useCT()
  const toast = useToast()
  const keys = keysOf(card)
  const [draft, setDraft] = useState<Partial<Record<StatKey, string>>>(() => Object.fromEntries(keys.map((k) => [k, String(card.stats[k] ?? suggested[k] ?? '')])))
  const [busy, setBusy] = useState(false)
  const [bad, setBad] = useState<StatKey | null>(null)
  const first = keys.find((k) => !draft[k])

  async function save() {
    const stats: Partial<Record<StatKey, number | null>> = {}
    for (const k of keys) {
      const raw = (draft[k] ?? '').replace(/[,\s]/g, '')
      if (raw && !/^\d{1,10}$/.test(raw)) return setBad(k)
      const value = raw ? Number(raw) : null
      if (value !== (card.stats[k] ?? null)) stats[k] = value
    }
    if (!Object.keys(stats).length) return onClose()
    setBusy(true)
    try {
      await updateContent(card._id, { stats })
      toast.success(t('content.toast.saved'))
      onSaved()
    } catch (error) {
      toast.error(t('common.failed'), err(error))
      setBusy(false)
    }
  }
  return (
    <Dialog
      open
      size={card.statShots.length ? 'xl' : 'md'}
      title={t('content.num.writeTitle')}
      description={t(card.statShots.length ? 'content.num.writeHelp' : 'content.num.writeNoShot')}
      onClose={onClose}
      footer={<><AdminButton variant="secondary" onClick={onClose}>{t('common.cancel')}</AdminButton><AdminButton loading={busy} onClick={() => void save()}>{t('common.save')}</AdminButton></>}
    >
      <form className={cn('grid items-start gap-5', card.statShots.length > 0 && 'md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]')} onSubmit={(e) => { e.preventDefault(); void save() }}>
        {card.statShots.length ? <ZoomShots shots={card.statShots} /> : null}
        <div className="grid grid-cols-2 gap-3">
          {keys.map((k) => (
            <label key={k} className="flex flex-col gap-1.5 text-sm text-primary-text">
              <span className="flex items-center justify-between gap-2">{t(`content.stats.${k}`)}{card.stats[k] == null ? <span className="text-xs text-support-warning">{t('content.num.lost')}</span> : null}</span>
              <input
                inputMode="numeric"
                dir="ltr"
                autoFocus={k === first}
                className={cn(adminInputClass, 'text-start tabular-nums', card.stats[k] == null && 'border-support-warning/50')}
                value={draft[k] ?? ''}
                aria-invalid={bad === k || undefined}
                onChange={(e) => { const value = e.target.value; setBad(null); setDraft((d) => ({ ...d, [k]: value })) }}
              />
              {bad === k ? <span role="alert" className="text-xs text-support-error">{t('content.stats.bad')}</span> : null}
            </label>
          ))}
          <button type="submit" className="sr-only" tabIndex={-1} aria-hidden>{t('common.save')}</button>
        </div>
      </form>
    </Dialog>
  )
}

function ZoomShots({ shots }: { shots: FileRef[] }) {
  const { t } = useCT()
  const [at, setAt] = useState(0)
  const [zoom, setZoom] = useState(1)
  const step = (by: number) => setZoom((z) => Math.min(3, Math.max(1, z + by)))
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="relative">
        <div className="h-[min(56dvh,520px)] overflow-auto rounded-2xl bg-primary-text/[0.05]" tabIndex={0} aria-label={t('content.shotAlt')}>
          <img src={mediaUrl(shots[at].watch)} alt={t('content.shotAlt')} className={cn('mx-auto block max-w-none', zoom === 1 && 'h-full w-full object-contain')} style={zoom === 1 ? undefined : { width: `${zoom * 100}%` }} />
        </div>
        <span className="absolute end-3 bottom-3 flex gap-1 rounded-xl bg-black/55 p-1 text-white">
          <button type="button" aria-label={t('content.num.bigger')} disabled={zoom >= 3} onClick={() => step(0.5)} className={cn('grid size-8 place-items-center rounded-lg hover:bg-white/15 disabled:opacity-40', focusRingClasses)}><Plus size={17} aria-hidden /></button>
          <button type="button" aria-label={t('content.num.smaller')} disabled={zoom <= 1} onClick={() => step(-0.5)} className={cn('grid size-8 place-items-center rounded-lg hover:bg-white/15 disabled:opacity-40', focusRingClasses)}><Minus size={17} aria-hidden /></button>
        </span>
      </div>
      {shots.length > 1 ? (
        <div className="flex gap-2">
          {shots.map((s, i) => <button key={s._id} type="button" aria-pressed={i === at} aria-label={`${t('content.shotAlt')} ${i + 1}`} onClick={() => setAt(i)} className={cn('h-14 w-11 overflow-hidden rounded-lg border-2', focusRingClasses, i === at ? 'border-accent' : 'border-transparent opacity-70')}><img src={mediaUrl(s.watch)} alt="" className="size-full object-cover" /></button>)}
        </div>
      ) : null}
    </div>
  )
}
