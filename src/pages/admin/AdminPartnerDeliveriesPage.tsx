// src/pages/admin/AdminPartnerDeliveriesPage.tsx — deliveries: every running task, and per campaign / batch who delivered.
import { ArrowRight, ClipboardList, PackageCheck } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { answerProblem, extendTask, getDeliveries, getDeliveryTasks, getProblems, missedTask, remindTask } from '../../api/partnerContent.admin'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { ErrorBlock, LoadingBlock, Pill, PartnerLink, SectionCard, Segmented } from '../../components/admin/partners/hub/kit'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { CheckChip, DeliveryStatePill, ExtendDialog, ProblemDialog, ProblemInfoBox } from '../../components/admin/partners/content/DeliveryParts'
import { useAct, useCT } from '../../components/admin/partners/content/helpers'
import { ConfirmDialog } from '../../components/admin/partners/work/shared'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { adminButtonClasses } from '../../components/admin/ui/adminButtonStyles'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { ADMIN_PARTNER_DELIVERIES_PATH, adminContentPath, adminDeliveriesPath } from '../../config/routes'
import { useToast } from '../../context/ToastContext'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { ApiError } from '../../lib/api'
import type { DeliveriesData, DeliveryRow, ProblemRow, TaskKind } from '../../types/partnerContentAdmin'

type Group = 'review' | 'done' | 'missing' | 'notJoined'
const GROUPS: Group[] = ['review', 'missing', 'done', 'notJoined']

// ───────── the list of tasks + the problems ─────────
function ProblemsList({ rows, canUpdate, onChanged }: { rows: ProblemRow[]; canUpdate: boolean; onChanged: () => void }) {
  const { t, date } = useCT()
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
                {r.partner ? <PartnerLink id={r.partner._id} name={r.partner.name} /> : '—'} <span className="text-primary-text/55">· {r.label}</span>
                {r.product && <span className="text-primary-text/55"> · {r.product}</span>}
              </p>
              <ProblemInfoBox problem={r.problem} />
              {r.problem.state !== 'open' && <p className="text-xs text-primary-text/55">{t(`content.problem.state_${r.problem.state}`)} · {date(r.problem.answeredAt, true)}</p>}
            </div>
            {canUpdate && r.problem.state === 'open' && <AdminButton size="sm" onClick={() => setOpen(r)}>{t('content.problem.answer')}</AdminButton>}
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

function TasksList() {
  const { t, date } = useCT()
  const { can } = useAdminPermissions()
  const tasks = useApi((signal) => getDeliveryTasks({ signal }), [])
  const problems = useApi((signal) => getProblems('open', { signal }), [])
  const rows = tasks.data ?? []
  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader title={t('content.deliv.title')} subtitle={t('content.deliv.subtitle')} />
      <ProblemsList rows={problems.data ?? []} canUpdate={can('partnerContent', 'update')} onChanged={() => { problems.reload(); tasks.reload() }} />
      {!tasks.data && tasks.loading && <LoadingBlock />}
      {!tasks.data && tasks.error && <SectionCard><ErrorBlock onRetry={tasks.reload} /></SectionCard>}
      {tasks.data && rows.length === 0 && (
        <SectionCard><EmptyState bare icon={<ClipboardList size={22} aria-hidden />} title={t('content.deliv.empty')} description={t('content.deliv.emptyHelp')} /></SectionCard>
      )}
      {rows.length > 0 && (
        <SectionCard title={t('content.deliv.listTitle')} className="!gap-0 !p-0">
          <ul className="divide-y divide-primary-text/[0.08]">
            {rows.map((r) => (
              <li key={`${r.kind}${r.ref}`} className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-4">
                <div className="min-w-0 flex-1 basis-56">
                  <p className="truncate text-sm font-bold text-primary-text">{r.label}</p>
                  <p className="text-xs text-primary-text/55">{t(`content.deliv.kind_${r.kind}`)}{r.dueAt ? ` · ${t('content.deliv.lastDue', { d: date(r.dueAt) })}` : ''}</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Pill tone={r.counts.review ? 'accent' : 'neutral'}>{t('content.deliv.g_review')} {r.counts.review}</Pill>
                  <Pill tone={r.counts.done ? 'success' : 'neutral'}>{t('content.deliv.g_done')} {r.counts.done}</Pill>
                  <Pill tone={r.counts.missing ? 'warning' : 'neutral'}>{t('content.deliv.g_missing')} {r.counts.missing}</Pill>
                  <Pill>{t('content.deliv.g_notJoined')} {r.counts.notJoined}</Pill>
                </div>
                <Link to={adminDeliveriesPath(r.kind, r.ref)} className={adminButtonClasses({ variant: 'secondary', size: 'sm' })}>{t('content.deliv.open')}</Link>
              </li>
            ))}
          </ul>
        </SectionCard>
      )}
    </div>
  )
}

// ───────── one campaign / batch ─────────
function RowActions({ row, kind, canUpdate, onChanged, openProblem }: { row: DeliveryRow; kind: TaskKind; canUpdate: boolean; onChanged: () => void; openProblem: () => void }) {
  const { t, err } = useCT()
  const toast = useToast()
  const { busy, run } = useAct(onChanged)
  const [dlg, setDlg] = useState<null | 'extend' | 'missed'>(null)
  const st = row.delivery.state
  const reviewItem = row.contents.find((c) => c.status === 'in_review') ?? row.contents[0]
  const canRemind = ['due', 'late', 'changes'].includes(st)
  async function remind() {
    try {
      await remindTask(kind, row.item)
      toast.success(t('content.toast.reminded'))
    } catch (e) {
      if (e instanceof ApiError && e.code === 'REMINDED_TODAY') toast.info(t('content.err.REMINDED_TODAY'))
      else toast.error(t('common.failed'), err(e))
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {reviewItem && (st === 'in_review' || st === 'done' || st === 'changes') && (
        <Link to={adminContentPath(reviewItem._id)} className={adminButtonClasses({ variant: st === 'in_review' ? 'primary' : 'secondary', size: 'sm' })}>{t(st === 'in_review' ? 'content.deliv.review' : 'content.deliv.openContent')}</Link>
      )}
      {canUpdate && row.delivery.problem?.state === 'open' && <AdminButton size="sm" onClick={openProblem}>{t('content.problem.answer')}</AdminButton>}
      {canUpdate && !['done', 'cancelled', 'quit', 'missed'].includes(st) && <AdminButton size="sm" variant="secondary" onClick={() => setDlg('extend')}>{t('content.deliv.extend')}</AdminButton>}
      {canUpdate && canRemind && <AdminButton size="sm" variant="secondary" onClick={() => void remind()}>{t('content.deliv.remind')}</AdminButton>}
      {canUpdate && ['late', 'due', 'changes'].includes(st) && row.delivery.deliverBy && new Date(row.delivery.deliverBy) < new Date() && (
        <AdminButton size="sm" variant="danger" onClick={() => setDlg('missed')}>{t('content.deliv.missed')}</AdminButton>
      )}
      <ExtendDialog
        key={dlg === 'extend' ? 'o' : 'c'}
        open={dlg === 'extend'}
        defaultDays={7}
        busy={busy === 'extend'}
        onClose={() => setDlg(null)}
        onSubmit={(days, note) => void run('extend', () => extendTask(kind, row.item, days, note), t('content.toast.extended', { n: days })).then((ok) => ok && setDlg(null))}
      />
      <ConfirmDialog
        open={dlg === 'missed'}
        title={t('content.deliv.missedTitle')}
        lines={[t('content.deliv.missed1'), t('content.deliv.missed2')]}
        confirmLabel={t('content.deliv.missed')}
        cancelLabel={t('common.cancel')}
        danger
        busy={busy === 'missed'}
        onClose={() => setDlg(null)}
        onConfirm={() => void run('missed', () => missedTask(kind, row.item), t('content.toast.missed')).then((ok) => ok && setDlg(null))}
      />
    </div>
  )
}

function DeliveryTable({ rows, kind, canUpdate, onChanged }: { rows: DeliveryRow[]; kind: TaskKind; canUpdate: boolean; onChanged: () => void }) {
  const { t, date } = useCT()
  const { busy, run } = useAct(onChanged)
  const [prob, setProb] = useState<DeliveryRow | null>(null)
  const th = 'px-3 py-2.5 text-start text-xs font-semibold text-primary-text/55'
  const td = 'px-3 py-3 align-top text-sm'
  return (
    <div className="admin-table-scroll relative overflow-x-auto">
      <table className="w-full min-w-[980px] border-collapse">
        <thead>
          <tr className="border-b border-primary-text/10">
            <th className={th}>{t('content.deliv.col_partner')}</th>
            <th className={th}>{t('content.deliv.col_state')}</th>
            <th className={th}>{t('content.deliv.col_checks')}</th>
            <th className={th}>{t('content.deliv.col_order')}</th>
            <th className={th} />
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.item} className="border-b border-primary-text/[0.06] last:border-0" data-testid="delivery-row">
              <td className={td}>
                {r.partner ? <PartnerLink id={r.partner._id} name={r.partner.name} /> : '—'}
                {r.partner?.code && <div className="text-xs text-primary-text/50"><span dir="ltr">{r.partner.code}</span></div>}
              </td>
              <td className={td}>
                <div className="flex flex-col items-start gap-1">
                  <DeliveryStatePill state={r.delivery.state} />
                  {r.delivery.deliverBy && !['done', 'quit', 'cancelled'].includes(r.delivery.state) && <span className="text-xs text-primary-text/55">{t('content.deliv.by', { d: date(r.delivery.deliverBy) })}</span>}
                  {r.delivery.extension && <span className="text-xs text-primary-text/55">{t('content.deliv.extended', { n: r.delivery.extension.days })}</span>}
                  {r.delivery.quit && <span className="max-w-[200px] text-xs text-support-error">{r.delivery.quit.reason}</span>}
                  {r.delivery.problem?.state === 'open' && <Pill tone="danger">{t('content.problem.open')}</Pill>}
                </div>
              </td>
              <td className={td}>
                {r.contents.length === 0 ? <span className="text-primary-text/40">—</span> : (
                  <div className="flex flex-wrap gap-1">
                    <CheckChip ok={r.checks.content} label={t('content.check.content')} />
                    <CheckChip ok={r.checks.tag} label={t('content.check.tag')} />
                    <CheckChip ok={r.checks.stats} label={t('content.check.stats')} />
                    <CheckChip ok={r.checks.file} label={t('content.check.file')} />
                  </div>
                )}
                {r.contents.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-x-3 text-xs">
                    {r.contents.map((c) => <Link key={c._id} to={adminContentPath(c._id)} className="text-accent hover:underline">{t(`content.format.${c.format}`)} · {t(`content.status.${c.status}`)}</Link>)}
                  </div>
                )}
              </td>
              <td className={td}>
                {r.order ? (
                  <div className="text-xs text-primary-text/70">
                    <div className="font-medium text-primary-text"><span dir="ltr">#{r.order.orderRef ?? r.order._id.slice(-6)}</span></div>
                    <div>{r.order.status ? t(`work.given.orderStatus.${r.order.status}`, { defaultValue: r.order.status }) : null}{r.order.trackingNo ? ` · ${r.order.trackingNo}` : ''}</div>
                  </div>
                ) : <span className="text-primary-text/40">—</span>}
              </td>
              <td className={td}>
                <RowActions row={r} kind={kind} canUpdate={canUpdate} onChanged={onChanged} openProblem={() => setProb(r)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {prob && (
        <ProblemDialog
          open
          problem={prob.delivery.problem}
          busy={busy}
          onClose={() => setProb(null)}
          onSubmit={(action, note) => void run(action, () => answerProblem(kind, prob.item, action, note), t(`content.toast.problem_${action}`)).then((ok) => ok && setProb(null))}
        />
      )}
    </div>
  )
}

function Detail({ kind, refId }: { kind: TaskKind; refId: string }) {
  const { t, date, num, lang } = useCT()
  const { can } = useAdminPermissions()
  const canUpdate = can('partnerContent', 'update')
  const { data, loading, reload } = useApi((signal) => getDeliveries(kind, refId, lang, { signal }), [kind, refId, lang])
  const [picked, setGroup] = useState<Group | null>(null)
  const back = (
    <Link to={ADMIN_PARTNER_DELIVERIES_PATH} className="inline-flex items-center gap-1 text-sm text-accent hover:underline">
      <ArrowRight size={14} className="ltr:rotate-180" aria-hidden /> {t('content.deliv.back')}
    </Link>
  )
  if (!data && loading) return <LoadingBlock />
  if (!data) return <div className="flex flex-col gap-4">{back}<SectionCard><ErrorBlock onRetry={reload} /></SectionCard></div>
  const d: DeliveriesData = data
  const g = d.groups
  const group: Group = picked ?? GROUPS.find((k) => g[k].length > 0) ?? 'review'
  return (
    <div className="flex flex-col gap-5">
      {back}
      <AdminPageHeader title={d.head.label} subtitle={t('content.deliv.headSub', { kind: t(`content.deliv.kind_${kind}`) })} />
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-2xl border border-primary-text/10 bg-primary-text/[0.025] p-4 sm:grid-cols-4">
        {[
          [t('content.deliv.required'), d.head.required],
          [t('content.deliv.tag'), <span key="t" dir="ltr">{d.head.tag}</span>],
          [t('content.deliv.deadline'), d.head.deadline],
          [t('content.deliv.reward'), [d.head.reward.cash != null ? `${num(d.head.reward.cash)} ${t('common.egp')}` : null, d.head.reward.product].filter(Boolean).join(' + ') || '—'],
        ].map(([k, v], i) => (
          <div key={i} className="min-w-0"><dt className="text-xs text-primary-text/50">{k}</dt><dd className="mt-0.5 text-sm font-medium text-primary-text">{v}</dd></div>
        ))}
      </dl>
      <Segmented<Group>
        value={group}
        onChange={setGroup}
        label={t('content.deliv.groups')}
        options={GROUPS.map((k) => ({ value: k, label: `${t(`content.deliv.g_${k}`)} (${num(g[k].length)})` }))}
      />
      <SectionCard className="!gap-3">
        {group === 'notJoined' ? (
          g.notJoined.length === 0 ? <EmptyState bare compact title={t('content.deliv.emptyGroup')} /> : (
            <>
              <p className="text-xs text-primary-text/55">{t('content.deliv.notJoinedHelp')}</p>
              <ul className="divide-y divide-primary-text/[0.08]">
                {g.notJoined.map((n) => (
                  <li key={n.partner._id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                    <PartnerLink id={n.partner._id} name={n.partner.name} />
                    <span className="text-xs text-primary-text/55">{t('content.deliv.lastActive', { d: date(n.lastActive) })}</span>
                  </li>
                ))}
              </ul>
            </>
          )
        ) : g[group].length === 0 ? (
          <EmptyState bare compact icon={<PackageCheck size={16} aria-hidden />} title={t('content.deliv.emptyGroup')} />
        ) : (
          <DeliveryTable rows={g[group] as DeliveryRow[]} kind={kind} canUpdate={canUpdate} onChanged={reload} />
        )}
      </SectionCard>
    </div>
  )
}

export function AdminPartnerDeliveriesPage() {
  const { kind, ref } = useParams<{ kind: string; ref: string }>()
  if (kind && ref && (kind === 'campaign' || kind === 'batch')) return <Detail kind={kind} refId={ref} />
  return <TasksList />
}
