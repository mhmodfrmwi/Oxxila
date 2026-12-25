// src/pages/admin/AdminPartnerDeliveriesPage.tsx — every campaign as a card, and inside it who delivered and what.
import { ArrowRight, CalendarClock, ChevronDown, ClipboardList, ExternalLink, PackageCheck } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { answerProblem, getDeliveries, getDeliveryTasks, getProblems } from '../../api/partnerContent.admin'
import { ProblemDialog, ProblemInfoBox } from '../../components/admin/partners/content/DeliveryParts'
import { DeliveryPeople } from '../../components/admin/partners/content/DeliveryPeople'
import { BUCKETS, bucketOf, byUrgency, type Bucket } from '../../components/admin/partners/content/deliveryState'
import { useAct, useCT } from '../../components/admin/partners/content/helpers'
import { PostPicture } from '../../components/admin/partners/content/Media'
import { useApi, useMoneyFmt } from '../../components/admin/partners/hub/hooks'
import { AdminPageHeader, ErrorBlock, LoadingBlock, PartnerLink, Pill, SectionCard } from '../../components/admin/partners/hub/kit'
import { Face } from '../../components/admin/partners/people/shared'
import { Cover, WorkCard } from '../../components/admin/partners/work/CampaignCards'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { adminButtonClasses } from '../../components/admin/ui/adminButtonStyles'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { focusRingClasses } from '../../components/ui/interactionStyles'
import { ADMIN_PARTNER_DELIVERIES_PATH, adminBatchPath, adminCampaignPath, adminDeliveriesPath } from '../../config/routes'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { cn } from '../../lib/cn'
import type { DeliveriesData, DeliveryTaskRow, ProblemRow, TaskKind } from '../../types/partnerContentAdmin'

const TYPE = { campaign: 'content', batch: 'pitch' } as const

// ───────── the campaigns + the problems ─────────
function ProblemsList({ rows, canUpdate, onChanged }: { rows: ProblemRow[]; canUpdate: boolean; onChanged: () => void }) {
  const { t } = useCT()
  const { busy, run } = useAct(onChanged)
  const [open, setOpen] = useState<ProblemRow | null>(null)
  if (rows.length === 0) return null
  return (
    <SectionCard title={t('content.problem.title', { n: rows.length })} subtitle={t('content.problem.subtitle')}>
      <ul className="flex flex-col gap-3">
        {rows.map((r) => (
          <li key={r.item} className="flex flex-col gap-2 rounded-2xl border border-primary-text/10 p-3.5 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex min-w-0 flex-col gap-2">
              <p className="text-sm text-primary-text">
                {r.partner ? <PartnerLink id={r.partner._id} name={r.partner.name} /> : '—'} <span className="text-primary-text/70">· {r.label}{r.product ? ` · ${r.product}` : ''}</span>
              </p>
              <ProblemInfoBox problem={r.problem} />
            </div>
            {canUpdate && <AdminButton size="sm" onClick={() => setOpen(r)}>{t('content.problem.answer')}</AdminButton>}
          </li>
        ))}
      </ul>
      {open && (
        <ProblemDialog
          open
          problem={open.problem}
          busy={busy}
          onClose={() => setOpen(null)}
          onSubmit={(action, note) => void run(action, () => answerProblem(open.kind, open.item, action, note), t(`content.toast.problem_${action}`)).then((ok) => ok && setOpen(null))}
        />
      )}
    </SectionCard>
  )
}

/** Finished, and waiting for a decision: two parts of one bar. */
function TwoBar({ done, review, all }: { done: number; review: number; all: number }) {
  const width = (n: number) => ({ width: `${all ? (n / all) * 100 : 0}%` })
  return (
    <span className="flex h-2 overflow-hidden rounded-full bg-primary-text/10" aria-hidden>
      <span className="bg-support-success" style={width(done)} />
      <span className="bg-accent" style={width(review)} />
    </span>
  )
}

const totalOf = (r: DeliveryTaskRow) => r.counts.review + r.counts.done + r.counts.missing
/** What needs somebody first: a problem, then posts to review, then late ones. A finished campaign no longer waits for the late. */
const need = (r: DeliveryTaskRow) => r.counts.problems * 1e4 + r.counts.review * 100 + (r.status === 'done' ? 0 : r.counts.late)

function TaskCard({ r }: { r: DeliveryTaskRow }) {
  const { t, num, date } = useCT()
  const { review, done, late, problems } = r.counts
  const all = totalOf(r)
  const over = r.status === 'done'
  const todo = problems ? t('content.deliv.nProblems', { count: problems, n: num(problems) }) : review ? t('content.deliv.nReview', { count: review, n: num(review) }) : late && !over ? t('content.deliv.nLate', { count: late, n: num(late) }) : null
  return (
    <li className="flex min-w-0 [&>*]:flex-1" data-testid="delivery-task">
      <WorkCard to={adminDeliveriesPath(r.kind, r.ref)} type={TYPE[r.kind]} title={r.label} state={over ? <Pill>{t('content.deliv.over')}</Pill> : null} cover={r.picture} products={r.products} todo={todo}>
        <div className="flex flex-col gap-1.5">
          <span className="text-sm text-primary-text tabular-nums">{all ? t('content.deliv.progress', { n: num(review + done), all: num(all) }) : t('content.deliv.nobody')}</span>
          <TwoBar done={done} review={review} all={all} />
        </div>
        {r.posts.length ? <span className="flex gap-1.5" aria-hidden>{r.posts.map((p) => <PostPicture key={p._id} post={p} className="h-16 w-12" badge={false} />)}</span> : <p className="flex h-16 items-center rounded-xl border border-dashed border-primary-text/15 px-3 text-xs text-primary-text/65">{t('content.deliv.noPosts')}</p>}
        {r.dueAt && !over ? <p className="mt-auto flex items-center gap-1 text-xs text-primary-text/70"><CalendarClock size={13} aria-hidden /> {t('content.deliv.lastDue', { d: date(r.dueAt) })}</p> : null}
      </WorkCard>
    </li>
  )
}

const Grid = ({ rows }: { rows: DeliveryTaskRow[] }) => <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{rows.map((r) => <TaskCard key={`${r.kind}${r.ref}`} r={r} />)}</ul>

/** A part of the page that stays closed until somebody wants it. */
function Fold({ title, n, children }: { title: string; n: number; children: ReactNode }) {
  const { num } = useCT()
  return (
    <details className="group/fold">
      <summary className={cn('flex w-fit cursor-pointer list-none items-center gap-2 rounded-lg text-base font-bold text-primary-text [&::-webkit-details-marker]:hidden', focusRingClasses)}>
        {title} <span className="font-normal text-primary-text/65 tabular-nums">{num(n)}</span> <ChevronDown size={17} aria-hidden className="transition-transform group-open/fold:rotate-180" />
      </summary>
      <div className="mt-3">{children}</div>
    </details>
  )
}

function TasksList() {
  const { t, num, lang } = useCT()
  const { can } = useAdminPermissions()
  const tasks = useApi((signal) => getDeliveryTasks(lang, { signal }), [lang])
  const problems = useApi((signal) => getProblems('open', { signal }), [])
  const rows = [...(tasks.data ?? [])].sort((a, b) => need(b) - need(a))
  const waiting = rows.filter((r) => need(r) > 0)
  const fine = rows.filter((r) => need(r) === 0 && r.status !== 'done')
  const over = rows.filter((r) => need(r) === 0 && r.status === 'done')
  return (
    <div className="pa flex flex-col gap-6">
      <AdminPageHeader title={t('content.deliv.title')} subtitle={t('content.deliv.subtitle')} />
      <ProblemsList rows={problems.data ?? []} canUpdate={can('partnerContent', 'update')} onChanged={() => { problems.reload(); tasks.reload() }} />
      {!tasks.data ? (
        tasks.loading ? <LoadingBlock /> : <SectionCard><ErrorBlock onRetry={tasks.reload} /></SectionCard>
      ) : rows.length === 0 ? (
        <SectionCard><EmptyState bare icon={<ClipboardList size={22} aria-hidden />} title={t('content.deliv.empty')} description={t('content.deliv.emptyHelp')} /></SectionCard>
      ) : (
        <>
          {[{ key: 'waiting', list: waiting }, { key: 'fine', list: fine }].map((g) => g.list.length ? (
            <section key={g.key} aria-label={t(`content.deliv.s_${g.key}`)} className="flex flex-col gap-3">
              <h2 className="text-base font-bold text-primary-text">{t(`content.deliv.s_${g.key}`)} <span className="font-normal text-primary-text/65 tabular-nums">{num(g.list.length)}</span></h2>
              <Grid rows={g.list} />
            </section>
          ) : null)}
          {over.length ? <Fold title={t('content.deliv.s_over')} n={over.length}><Grid rows={over} /></Fold> : null}
        </>
      )}
    </div>
  )
}

// ───────── one campaign / batch ─────────
const TONE = { review: 'text-accent', late: 'text-support-error', open: 'text-primary-text', done: 'text-support-success' } as const

function Detail({ kind, refId }: { kind: TaskKind; refId: string }) {
  const { t, num, lang } = useCT()
  const money = useMoneyFmt()
  const { can } = useAdminPermissions()
  const { data, loading, reload } = useApi((signal) => getDeliveries(kind, refId, lang, { signal }), [kind, refId, lang])
  const [picked, setPicked] = useState<Bucket | null>(null)
  const back = (
    <Link to={ADMIN_PARTNER_DELIVERIES_PATH} className={cn('inline-flex items-center gap-1 self-start rounded text-sm text-accent hover:underline', focusRingClasses)}>
      <ArrowRight size={14} className="ltr:rotate-180" aria-hidden /> {t('content.deliv.back')}
    </Link>
  )
  if (!data) return loading ? <LoadingBlock /> : <div className="pa flex flex-col gap-4">{back}<SectionCard><ErrorBlock onRetry={reload} /></SectionCard></div>
  const { head, groups } = data
  const all = [...groups.review, ...groups.missing, ...groups.done].sort(byUrgency)
  const count = (b: Bucket) => all.filter((r) => bucketOf(r) === b).length
  // A group that emptied after a decision gives way to everybody.
  const bucket = picked && count(picked) ? picked : null
  const rows = bucket ? all.filter((r) => bucketOf(r) === bucket) : all
  const cash = head.reward.cash ? money(head.reward.cash) : null
  const sent = groups.review.length + groups.done.length
  return (
    <div className="pa flex flex-col gap-5">
      {back}
      <Head head={head} kind={kind} refId={refId} cash={cash} canOpen={can('partners', 'read')} />

      <section aria-label={t('content.deliv.groups')} className="flex flex-col gap-3">
        <div className="flex flex-col gap-2">
          <p className="text-base font-bold text-primary-text tabular-nums">{all.length ? t('content.deliv.progress', { n: num(sent), all: num(all.length) }) : t('content.deliv.nobody')}</p>
          <TwoBar done={groups.done.length} review={groups.review.length} all={all.length} />
        </div>
        {all.length ? (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {BUCKETS.map((b) => (
              <button
                key={b}
                type="button"
                aria-pressed={bucket === b}
                disabled={!count(b)}
                onClick={() => setPicked(bucket === b ? null : b)}
                className={cn('flex flex-col rounded-2xl border px-4 py-3 text-start transition-colors disabled:cursor-default', focusRingClasses, bucket === b ? 'border-accent/50 bg-accent/12' : 'border-primary-text/10 bg-card enabled:hover:border-accent/35 enabled:hover:bg-accent/[0.05]')}
              >
                <b className={cn('text-2xl font-bold tabular-nums', count(b) ? TONE[b] : 'text-primary-text/45')}>{num(count(b))}</b>
                <span className="text-sm text-primary-text/75">{t(`content.deliv.b_${b}`)}</span>
              </button>
            ))}
          </div>
        ) : null}
      </section>

      <SectionCard className="!gap-3" title={bucket ? t(`content.deliv.b_${bucket}`) : t('content.deliv.everyone')} actions={bucket ? <button type="button" onClick={() => setPicked(null)} className={cn('min-h-8 rounded-lg px-2 text-sm text-accent hover:underline', focusRingClasses)}>{t('content.deliv.showAll')}</button> : undefined}>
        {rows.length ? <DeliveryPeople rows={rows} kind={kind} label={head.label} cash={cash ? t('content.where.cash', { amount: cash }) : null} canUpdate={can('partnerContent', 'update')} onChanged={reload} />
          : <EmptyState bare compact icon={<PackageCheck size={16} aria-hidden />} title={t('content.deliv.nobody')} />}
      </SectionCard>

      {groups.notJoined.length ? (
        <Fold title={t('content.deliv.g_notJoined')} n={groups.notJoined.length}>
          <NotJoined rows={groups.notJoined} />
        </Fold>
      ) : null}
    </div>
  )
}

function Head({ head, kind, refId, cash, canOpen }: { head: DeliveriesData['head']; kind: TaskKind; refId: string; cash: string | null; canOpen: boolean }) {
  const { t } = useCT()
  const facts: [string, ReactNode][] = [
    [t('content.deliv.required'), head.required],
    [t('content.deliv.tag'), <span key="t" dir="ltr">{head.tag}</span>],
    [t('content.deliv.deadline'), head.deadline],
    [t('content.deliv.reward'), [cash, head.reward.product].filter(Boolean).join(' + ') || '—'],
  ]
  return (
    <header className="admin-glass-strong flex flex-col gap-4 p-4 md:flex-row md:items-center md:gap-6">
      <div className="shrink-0 overflow-hidden rounded-2xl md:w-64"><Cover type={TYPE[kind]} cover={head.picture} products={head.products} className="rounded-2xl max-md:aspect-[3/1]" /></div>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="text-xl font-bold leading-snug text-primary-text sm:text-2xl">{head.label}</h1>
            {head.status === 'done' ? <Pill>{t('content.deliv.over')}</Pill> : null}
          </div>
          {canOpen ? <Link to={kind === 'campaign' ? adminCampaignPath(refId) : adminBatchPath(refId)} className={adminButtonClasses({ variant: 'secondary', size: 'sm' })}><ExternalLink size={14} aria-hidden /> {t(`content.deliv.open_${kind}`)}</Link> : null}
        </div>
        <dl className="grid grid-cols-2 gap-x-5 gap-y-3 xl:grid-cols-4">
          {facts.map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-xs text-primary-text/70">{k}</dt><dd className="mt-0.5 text-sm font-medium break-words text-primary-text">{v}</dd></div>)}
        </dl>
      </div>
    </header>
  )
}

const NOT_JOINED = 30

function NotJoined({ rows }: { rows: DeliveriesData['groups']['notJoined'] }) {
  const { t, num, date } = useCT()
  const [all, setAll] = useState(false)
  return (
    <SectionCard subtitle={undefined} className="!gap-3">
      <p className="text-sm text-primary-text/75">{t('content.deliv.notJoinedHelp')}</p>
      <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
        {(all ? rows : rows.slice(0, NOT_JOINED)).map((n) => (
          <li key={n.partner._id} className="flex items-center gap-3 rounded-2xl border border-primary-text/[0.08] p-3">
            <Face name={n.partner.name} quiet />
            <span className="flex min-w-0 flex-col"><PartnerLink id={n.partner._id} name={n.partner.name} className="truncate text-sm" /><span className="text-xs text-primary-text/70">{n.lastActive ? t('content.deliv.lastActive', { d: date(n.lastActive) }) : t('content.deliv.neverIn')}</span></span>
          </li>
        ))}
      </ul>
      {!all && rows.length > NOT_JOINED ? <AdminButton size="sm" variant="ghost" className="self-start" onClick={() => setAll(true)}>{t('content.loose.showAll', { n: num(rows.length) })}</AdminButton> : null}
    </SectionCard>
  )
}

export function AdminPartnerDeliveriesPage() {
  const { kind, ref } = useParams<{ kind: string; ref: string }>()
  if (ref && (kind === 'campaign' || kind === 'batch')) return <Detail key={ref} kind={kind} refId={ref} />
  return <TasksList />
}
