// The partners of one campaign or batch: what each one sent, in a line with the next step. Their story, and the post
// to review, open beside the page, so nobody leaves the campaign to decide.
import { Check, ChevronLeft, Clock, ImageOff, PackageOpen, TriangleAlert, UserRound, VideoOff, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { answerProblem, extendTask, missedTask, remindTask } from '../../../../api/partnerContent.admin'
import { adminContentPath, adminPartnerPath } from '../../../../config/routes'
import { useToast } from '../../../../context/ToastContext'
import { refreshContentBadges } from '../../../../hooks/useAdminNavBadges'
import { ApiError } from '../../../../lib/api'
import { cn } from '../../../../lib/cn'
import type { DeliveryPost, DeliveryRow, TaskKind } from '../../../../types/partnerContentAdmin'
import { focusRingClasses } from '../../../ui/interactionStyles'
import { AdminButton } from '../../ui/AdminButton'
import { adminButtonClasses } from '../../ui/adminButtonStyles'
import { Drawer } from '../../ui/Drawer'
import { Fact } from '../hub/kit'
import { ConfirmDialog } from '../work/shared'
import { OpenPost } from './ContentView'
import { DeliveryStatePill, ExtendDialog, ProblemDialog, ProblemInfoBox } from './DeliveryParts'
import { CLOSED, bucketOf, hasProblem, sayWhere } from './deliveryState'
import { useAct, useCT, useFileSay } from './helpers'
import { PostPicture } from './Media'
import { StatusPill } from './parts'

const toReview = (r: DeliveryRow) => r.contents.filter((c) => c.status === 'in_review')
const SHOWN = 2

function useRemind(kind: TaskKind) {
  const { t, err } = useCT()
  const toast = useToast()
  const [busy, setBusy] = useState<string | null>(null)
  const remind = async (item: string) => {
    setBusy(item)
    try {
      await remindTask(kind, item)
      toast.success(t('content.toast.reminded'))
    } catch (e) {
      if (e instanceof ApiError && e.code === 'REMINDED_TODAY') toast.info(t('content.err.REMINDED_TODAY'))
      else toast.error(t('common.failed'), err(e))
    } finally {
      setBusy(null)
    }
  }
  return { busy, remind }
}

/** What they sent, or an empty frame that says why there is nothing. */
function Sent({ r }: { r: DeliveryRow }) {
  const posts = r.contents.filter((c) => c.status !== 'rejected')
  if (posts.length) {
    return (
      <span className="flex shrink-0 gap-1">
        {posts.slice(0, SHOWN).map((c, i) => (
          <span key={c._id} className={cn('relative', i > 0 && 'max-sm:hidden')}>
            <PostPicture post={c} className="h-18 w-14" />
            {i === SHOWN - 1 && posts.length > SHOWN ? <b className="absolute inset-0 grid place-items-center rounded-xl bg-black/50 text-sm text-white">+{posts.length - SHOWN + 1}</b> : null}
          </span>
        ))}
      </span>
    )
  }
  const Icon: LucideIcon = hasProblem(r) ? TriangleAlert : r.delivery.state === 'waiting_product' ? PackageOpen : r.delivery.state === 'due' ? Clock : r.contents.length ? ImageOff : VideoOff
  return <span className="grid h-18 w-14 shrink-0 place-items-center rounded-xl border border-dashed border-primary-text/25 text-primary-text/45"><Icon size={19} aria-hidden /></span>
}

export function DeliveryPeople({ rows, kind, label, cash, canUpdate, onChanged }: { rows: DeliveryRow[]; kind: TaskKind; label: string; cash: string | null; canUpdate: boolean; onChanged: () => void }) {
  const { t, date, num } = useCT()
  const say = useFileSay()
  const { busy, remind } = useRemind(kind)
  const [open, setOpen] = useState<string | null>(null)
  const [shown, setShown] = useState<DeliveryRow | null>(null)
  const [post, setPost] = useState<string | null>(null)
  const [lastPost, setLastPost] = useState<string | null>(null)
  // The panel follows a reload, keeps the last one while it slides away, and closes when that one left the list.
  const now = rows.find((r) => r.item === open) ?? shown
  const show = (r: DeliveryRow) => { setShown(r); setOpen(r.item) }
  const look = (id: string) => { setOpen(null); setLastPost(id); setPost(id) }
  const queue = rows.flatMap(toReview).map((c) => c._id)
  /** The next one of this campaign opens by itself; after the last, back to the list. */
  const decided = () => {
    const next = queue[queue.indexOf(post ?? '') + 1] ?? queue.find((id) => id !== post) ?? null
    if (next) look(next)
    else setPost(null)
    refreshContentBadges()
    onChanged()
  }
  return (
    <>
      <ul className="flex flex-col gap-2">
        {rows.map((r) => {
          const st = r.delivery.state
          const waiting = toReview(r)[0]
          const where = sayWhere(r, t, date, num)
          const views = r.contents.reduce((sum, c) => sum + (c.views ?? 0), 0)
          const files = r.contents.filter((c) => c.status !== 'rejected' && c.format !== 'post').map((c) => say(c))
          const file = files.find((f) => f.tone === 'warn') ?? files.find((f) => f.tone === 'wait') ?? files[0]
          const facts = [views ? t('content.where.views', { n: num(views) }) : null, file?.text, bucketOf(r) === 'done' && cash ? cash : null].filter(Boolean)
          return (
            <li key={r.item} data-testid="delivery-row" className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-primary-text/[0.09] p-2.5 transition-colors hover:border-accent/35 hover:bg-accent/[0.03] sm:pe-4">
              <button type="button" onClick={() => show(r)} className={cn('group flex min-w-0 flex-1 basis-60 items-center gap-3.5 rounded-xl text-start', focusRingClasses)}>
                <Sent r={r} />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <b className="truncate text-[15px] font-semibold text-primary-text group-hover:text-accent">{r.partner?.name ?? '—'}</b>
                  <span className={cn('text-sm', where.tone)}>{where.text}</span>
                  {facts.length ? <span className="text-xs leading-5 text-primary-text/70">{facts.join(' · ')}</span> : null}
                </span>
              </button>
              {canUpdate && hasProblem(r) ? <AdminButton size="sm" onClick={() => show(r)}>{t('content.problem.answer')}</AdminButton>
                : waiting ? <AdminButton size="sm" onClick={() => look(waiting._id)}>{t('content.deliv.review')}</AdminButton>
                  : canUpdate && ['due', 'late', 'changes'].includes(st) ? <AdminButton size="sm" variant="secondary" loading={busy === r.item} onClick={() => void remind(r.item)}>{t('content.deliv.remind')}</AdminButton>
                    : st === 'done' ? <Check size={20} aria-label={t('content.dstate.done')} className="mx-2 text-support-success" /> : null}
              <ChevronLeft size={17} aria-hidden className="text-primary-text/40 max-sm:hidden ltr:rotate-180" />
            </li>
          )
        })}
      </ul>

      <Drawer
        open={rows.some((r) => r.item === open)}
        onClose={() => setOpen(null)}
        width="settings"
        title={now?.partner?.name ?? '—'}
        description={now?.partner?.code ?? undefined}
        footer={now?.partner ? <Link to={adminPartnerPath(now.partner._id)} className={cn(adminButtonClasses({ variant: 'secondary' }), 'w-full')}><UserRound size={15} aria-hidden /> {t('people.profile')}</Link> : undefined}
      >
        {now ? <Story key={now.item} r={now} kind={kind} canUpdate={canUpdate} onReview={look} onChanged={onChanged} /> : null}
      </Drawer>

      <Drawer open={post !== null} onClose={() => setPost(null)} width="post" title={label} description={queue.length ? t('content.deliv.queue', { count: queue.length, n: num(queue.length) }) : undefined}>
        {/* The decision bar sits on the bottom edge of the panel, over its padding. */}
        {lastPost ? <div className="[&_[data-testid=decision]]:-bottom-6"><OpenPost key={lastPost} id={lastPost} canUpdate={canUpdate} onChanged={onChanged} onDecided={decided} /></div> : null}
      </Drawer>
    </>
  )
}

function PostLine({ c, onReview }: { c: DeliveryPost; onReview: (id: string) => void }) {
  const { t, num, date } = useCT()
  const say = useFileSay()
  const body = (
    <>
      <PostPicture post={c} className="h-20 w-16" />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-primary-text">{t(`content.format.${c.format}`)} <StatusPill status={c.status} /></span>
        <span className="text-xs text-primary-text/75">{[date(c.createdAt), c.views != null ? t('content.where.views', { n: num(c.views) }) : null].filter(Boolean).join(' · ')}</span>
        <span className="text-xs text-primary-text/75">{say(c).text}</span>
      </span>
      <ChevronLeft size={15} aria-hidden className="shrink-0 text-primary-text/40 ltr:rotate-180" />
    </>
  )
  const cls = cn('flex w-full items-center gap-3 rounded-2xl border border-primary-text/[0.09] p-2 text-start transition-colors hover:border-accent/35 hover:bg-accent/[0.04]', focusRingClasses)
  return <li>{c.status === 'in_review' ? <button type="button" className={cls} onClick={() => onReview(c._id)}>{body}</button> : <Link to={adminContentPath(c._id)} className={cls}>{body}</Link>}</li>
}

function Story({ r, kind, canUpdate, onReview, onChanged }: { r: DeliveryRow; kind: TaskKind; canUpdate: boolean; onReview: (id: string) => void; onChanged: () => void }) {
  const { t, date } = useCT()
  const { busy, run } = useAct(onChanged)
  const reminder = useRemind(kind)
  const [dlg, setDlg] = useState<null | 'extend' | 'missed' | 'problem'>(null)
  const st = r.delivery.state
  const { deliverBy, problem, extension, quit } = r.delivery
  const waiting = ['due', 'late', 'changes'].includes(st)
  const close = () => setDlg(null)
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2"><DeliveryStatePill state={st} />{extension ? <span className="text-xs text-primary-text/70">{t('content.deliv.extended', { n: extension.days })}</span> : null}</div>
      {problem ? (
        <div className="flex flex-col gap-2.5">
          <ProblemInfoBox problem={problem} />
          {problem.state === 'open' ? canUpdate ? <AdminButton className="self-start" onClick={() => setDlg('problem')}>{t('content.problem.answer')}</AdminButton> : null : <p className="text-xs text-primary-text/70">{t(`content.problem.state_${problem.state}`)} · {date(problem.answeredAt, true)}</p>}
        </div>
      ) : null}
      {quit ? <p className="rounded-xl bg-support-error/[0.07] px-3.5 py-3 text-sm text-primary-text">{quit.reason}</p> : null}
      {r.contents.length ? <ul className="flex flex-col gap-2" aria-label={t('content.deliv.col_checks')}>{r.contents.map((c) => <PostLine key={c._id} c={c} onReview={onReview} />)}</ul> : null}
      <dl className="grid grid-cols-2 gap-4">
        <Fact label={t('content.deliv.deadline')}>{date(deliverBy)}</Fact>
        <Fact label={t('content.deliv.receivedAt')}>{date(r.receivedAt)}</Fact>
        {r.order ? <Fact label={t('content.deliv.col_order')}><span dir="ltr">#{r.order.orderRef ?? r.order._id.slice(-6)}</span>{r.order.status ? ` · ${t(`work.given.orderStatus.${r.order.status}`, { defaultValue: r.order.status })}` : ''}</Fact> : null}
        {r.order?.trackingNo ? <Fact label={t('content.deliv.tracking')}><span dir="ltr">{r.order.trackingNo}</span></Fact> : null}
      </dl>
      {canUpdate && !CLOSED.includes(st) ? (
        <div className="flex flex-wrap gap-2 border-t border-primary-text/10 pt-4">
          {waiting ? <AdminButton size="sm" loading={reminder.busy !== null} onClick={() => void reminder.remind(r.item)}>{t('content.deliv.remind')}</AdminButton> : null}
          {deliverBy ? <AdminButton size="sm" variant="secondary" onClick={() => setDlg('extend')}>{t('content.deliv.extend')}</AdminButton> : null}
          {waiting && deliverBy && new Date(deliverBy) < new Date() ? <AdminButton size="sm" variant="ghost" className="text-support-error" onClick={() => setDlg('missed')}>{t('content.deliv.missed')}</AdminButton> : null}
        </div>
      ) : null}
      {dlg === 'extend' ? <ExtendDialog open defaultDays={7} busy={busy === 'extend'} onClose={close} onSubmit={(days, note) => void run('extend', () => extendTask(kind, r.item, days, note), t('content.toast.extended', { n: days })).then((ok) => ok && close())} /> : null}
      {dlg === 'problem' ? <ProblemDialog open problem={problem} busy={busy} onClose={close} onSubmit={(action, note) => void run(action, () => answerProblem(kind, r.item, action, note), t(`content.toast.problem_${action}`)).then((ok) => ok && close())} /> : null}
      <ConfirmDialog
        open={dlg === 'missed'}
        title={t('content.deliv.missedTitle')}
        lines={[t('content.deliv.missed1'), t('content.deliv.missed2')]}
        confirmLabel={t('content.deliv.missed')}
        cancelLabel={t('common.cancel')}
        danger
        busy={busy === 'missed'}
        onClose={close}
        onConfirm={() => void run('missed', () => missedTask(kind, r.item), t('content.toast.missed')).then((ok) => ok && close())}
      />
    </div>
  )
}
