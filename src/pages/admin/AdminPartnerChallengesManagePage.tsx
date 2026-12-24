// src/pages/admin/AdminPartnerChallengesManagePage.tsx — create, edit, copy, pause and remove challenges.
import { BarChart3, Check, Copy, Gift, Loader2, Pause, Pencil, Play, Plus, Trash2, Trophy, Undo2, Wallet } from 'lucide-react'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { deleteChallenge, getChallengeList, pauseChallenge, setChallengeBudget } from '../../api/partnerAdmin'
import { ChallengeModal } from '../../components/admin/partners/challenges/ChallengeModal'
import { ProgressBar, TimeLeft } from '../../components/admin/partners/challenges/shared'
import { useChLabels } from '../../components/admin/partners/challenges/labels'
import { BudgetDialog, ReturnDialog, type BudgetField } from '../../components/admin/partners/work/approval'
import { AdminPageHeader, ErrorBlock, IconTile, KpiCard, LoadingBlock, Pill, SectionCard } from '../../components/admin/partners/hub/kit'
import { errMsg, useApi, useDateFmt } from '../../components/admin/partners/hub/hooks'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { AdminMenuItem, AdminMenuTrigger } from '../../components/admin/ui/adminMenu'
import { adminMenuPanelAnchorClass, useAdminMenuDismiss } from '../../components/admin/ui/adminMenuStyles'
import { Dialog } from '../../components/admin/ui/Dialog'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { METRIC_ICON } from '../../components/partners/challengeLook'
import { focusRingClasses } from '../../components/ui/interactionStyles'
import { ADMIN_PARTNER_CHALLENGES_PATH } from '../../config/routes'
import { useToast } from '../../context/ToastContext'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { cn } from '../../lib/cn'
import type { ChListItem, ChPeriod, ChStatus } from '../../types/partnerAdmin'

const STATUSES: ChStatus[] = ['waiting', 'running', 'upcoming', 'paused', 'ended']
const PERIOD_ORDER: Record<ChPeriod, number> = { day: 0, week: 1, month: 2, range: 3 }

type Editing = { challenge: ChListItem | null; copy?: boolean }

export function AdminPartnerChallengesManagePage() {
  const { t, name, money, num } = useChLabels()
  const toast = useToast()
  const { can } = useAdminPermissions()
  const { data, error, reload } = useApi((signal) => getChallengeList({ signal }), [])
  const [picked, setPicked] = useState<ChStatus | null>(null)
  const [editing, setEditing] = useState<Editing | null>(null)
  const [removing, setRemoving] = useState<ChListItem | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [budgeting, setBudgeting] = useState<ChListItem | null>(null)
  const [returning, setReturning] = useState<ChListItem | null>(null)
  const canCreate = can('partners', 'create')

  async function run(id: string, action: () => Promise<string>) {
    setBusy(id)
    try {
      toast.success(t(await action()))
      setRemoving(null)
      setBudgeting(null)
      setReturning(null)
      reload()
    } catch (e) {
      toast.error(t('common.failed'), errMsg(e))
    } finally {
      setBusy(null)
    }
  }
  const togglePause = (c: ChListItem) =>
    run(c._id, async () => {
      const pausing = c.status !== 'paused' && c.status !== 'waiting'
      const r = await pauseChallenge(c._id, pausing)
      return pausing ? 'ch.manage.pausedDone' : r.data?.approval?.state === 'waiting' ? 'work.toast.asked' : c.status === 'waiting' ? 'work.toast.approved' : 'ch.manage.resumed'
    })
  const budgetFields = (c: ChListItem): BudgetField[] =>
    (['cash', 'points'] as const).filter((k) => c.levels.some((l) => l.rewardType === k)).map((k) => ({ key: k, value: c.budget?.[k] ?? null, help: t('work.budget.usedPrizes', { v: k === 'cash' ? money(c.used?.cash ?? 0) : t('ch.reward.points', { value: num(c.used?.points ?? 0) }) }) }))
  const remove = (c: ChListItem) =>
    run(c._id, async () => ((await deleteChallenge(c._id)).data?.archived ? 'ch.manage.archivedDone' : 'ch.manage.deletedDone'))

  if (error && !data) return <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>
  if (!data) return <LoadingBlock />

  const list = data.challenges
  const count = (s: ChStatus) => list.filter((c) => c.status === s).length
  const shown = STATUSES.filter((s) => count(s) > 0)
  const status = picked && shown.includes(picked) ? picked : (shown.includes('running') ? 'running' : (shown[0] ?? 'running'))
  const rows = list.filter((c) => c.status === status).sort((a, b) => PERIOD_ORDER[a.period] - PERIOD_ORDER[b.period])
  const newButton = canCreate ? (
    <AdminButton onClick={() => setEditing({ challenge: null })}>
      <Plus size={15} aria-hidden />
      {t('ch.manage.new')}
    </AdminButton>
  ) : undefined

  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader title={t('ch.manage.title')} subtitle={t('ch.manage.subtitle')} actions={newButton} />

      {list.length === 0 ? (
        <SectionCard>
          <EmptyState bare icon={<Trophy size={22} aria-hidden />} title={t('ch.manage.empty')} description={t('ch.manage.emptyHelp')} action={newButton} />
        </SectionCard>
      ) : (
        <>
          <div className={cn('grid grid-cols-2 gap-3', data.month && 'sm:grid-cols-3')}>
            <KpiCard icon={<Trophy size={16} />} label={t('ch.manage.kpiRunning')} value={t('ch.manage.challenges', { count: count('running'), n: num(count('running')) })} />
            <KpiCard
              icon={<Gift size={16} />}
              label={t('ch.manage.kpiWinners')}
              value={t('ch.manage.partners', { count: data.winners, n: num(data.winners) })}
              note={t('ch.manage.ofActive', { n: num(data.activePartners) })}
            />
            {data.month && (
              <KpiCard className="max-sm:col-span-2" icon={<Wallet size={16} />} label={t('ch.manage.kpiMonth')} value={money(data.month.cash)} note={t('ch.manage.andPoints', { count: data.month.points, n: num(data.month.points) })} />
            )}
          </div>

          <SectionCard className="!gap-0 !p-0">
            <div role="group" aria-label={t('ch.manage.filter')} className="flex flex-wrap gap-2 p-4">
              {shown.map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={s === status}
                  onClick={() => setPicked(s)}
                  className={cn('rounded-full px-3.5 py-1.5 text-sm', focusRingClasses, s === status ? 'bg-accent/12 font-medium text-accent' : 'text-secondary-text hover:bg-primary-text/[0.05]')}
                >
                  {t(`ch.status.${s}`)} <span className="tabular-nums">{num(count(s))}</span>
                </button>
              ))}
            </div>
            <ul>
              {rows.map((c) => (
                <Row
                  key={c._id}
                  c={c}
                  busy={busy === c._id}
                  onEdit={() => setEditing({ challenge: c })}
                  onCopy={() => setEditing({ challenge: c, copy: true })}
                  onPause={() => void togglePause(c)}
                  onRemove={() => setRemoving(c)}
                  onBudget={() => setBudgeting(c)}
                  onReturn={() => setReturning(c)}
                />
              ))}
            </ul>
          </SectionCard>
        </>
      )}

      <ChallengeModal
        open={editing !== null}
        challenge={editing?.challenge ?? null}
        copy={editing?.copy}
        activePartners={data.activePartners}
        onCopy={() => setEditing((e) => (e ? { ...e, copy: true } : e))}
        onClose={() => setEditing(null)}
        onSaved={reload}
      />

      {budgeting && (
        <BudgetDialog
          name={name(budgeting)}
          fields={budgetFields(budgeting)}
          busy={busy !== null}
          onClose={() => setBudgeting(null)}
          onSave={(v) => void run(budgeting._id, async () => { await setChallengeBudget(budgeting._id, { cash: v.cash ?? null, points: v.points ?? null }); return 'work.toast.saved' })}
        />
      )}
      {returning && <ReturnDialog name={name(returning)} busy={busy !== null} onClose={() => setReturning(null)} onSend={(note) => void run(returning._id, async () => { await pauseChallenge(returning._id, true, note); return 'work.toast.returned' })} />}

      <Dialog
        open={removing !== null}
        onClose={() => setRemoving(null)}
        size="sm"
        title={t('ch.manage.deleteTitle', { name: removing ? name(removing) : '' })}
        footer={
          <>
            <AdminButton variant="secondary" onClick={() => setRemoving(null)}>{t('common.cancel')}</AdminButton>
            <AdminButton variant="danger" disabled={busy !== null} onClick={() => { if (removing) void remove(removing) }}>
              {busy && <Loader2 size={14} className="animate-spin" aria-hidden />}
              {t('ch.manage.deleteConfirm')}
            </AdminButton>
          </>
        }
      >
        <p className="text-sm leading-6 text-primary-text/80">{t('ch.manage.deleteHelp')}</p>
        {removing && removing.totals.awards > 0 && (
          <p className="mt-3 rounded-xl bg-support-warning/10 px-3 py-2 text-sm text-support-warning">{t('ch.manage.deleteUsed', { count: removing.totals.awards })}</p>
        )}
      </Dialog>
    </div>
  )
}

interface RowProps {
  c: ChListItem
  busy: boolean
  onEdit: () => void
  onCopy: () => void
  onPause: () => void
  onRemove: () => void
  onBudget: () => void
  onReturn: () => void
}

function Row(props: RowProps) {
  const { c, onEdit } = props
  const { t, name, unit, reward, num, money } = useChLabels()
  const fmtDate = useDateFmt()
  const { can } = useAdminPermissions()
  const Icon = METRIC_ICON[c.metric] ?? Trophy
  const canUpdate = can('partners', 'update')
  const first = c.levels[0]
  const last = c.levels[c.levels.length - 1]
  const when = [
    c.period === 'range' && c.startsAt && c.endsAt ? `${fmtDate(c.startsAt)} – ${fmtDate(c.endsAt)}` : t(`ch.periodRepeat.${c.period}`),
    c.audience === 'some' ? t('ch.manage.forSome', { count: c.partners?.length ?? 0 }) : null,
    c.hiddenFor > 0 ? t('ch.manage.hiddenFor', { count: c.hiddenFor }) : null,
  ].filter(Boolean)
  const limits = [c.budget?.cash != null ? t('work.budget.of', { used: money(c.used?.cash ?? 0), max: money(c.budget.cash) }) : '', c.budget?.points != null ? t('work.budget.of', { used: num(c.used?.points ?? 0), max: t('ch.reward.points', { value: num(c.budget.points) }) }) : ''].filter(Boolean)
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-2.5 border-t border-primary-text/10 px-4 py-3.5 lg:grid-cols-[auto_minmax(0,1.5fr)_minmax(0,1.2fr)_minmax(0,1fr)_auto]">
      <IconTile tone={c.status === 'running' ? 'accent' : 'neutral'}><Icon size={18} /></IconTile>
      <div className="min-w-0">
        {canUpdate ? (
          <button type="button" onClick={onEdit} className={cn('max-w-full truncate rounded text-start text-[15px] font-semibold text-primary-text hover:text-accent', focusRingClasses)}>{name(c)}</button>
        ) : (
          <span className="block truncate text-[15px] font-semibold text-primary-text">{name(c)}</span>
        )}
        <p className="text-xs leading-5 text-secondary-text">
          {when.join(' · ')}
          {(c.status === 'running' || c.status === 'upcoming') && <> · <TimeLeft round={c.round} /></>}
        </p>
        {limits.length > 0 && <p className="text-xs leading-5 text-secondary-text">{t('work.nums.budget')}: {limits.join(' · ')} {c.spent && <Pill tone="warning">{t('work.budget.spent')}</Pill>}</p>}
        {c.approval?.state === 'returned' && <p className="text-xs leading-5 text-support-warning">{t('work.approval.returned')} {c.approval.note}</p>}
      </div>
      <div className="col-span-3 min-w-0 text-sm text-primary-text max-lg:order-1 lg:col-span-1">
        {c.levels.length === 1 ? (
          <><span className="text-secondary-text">{unit(c.metric, first.target)}:</span> <b className="font-medium">{reward(first)}</b></>
        ) : (
          <>
            <b className="font-medium">{t('ch.manage.steps', { count: c.levels.length })}</b>
            <span className="block text-xs text-secondary-text">{t('ch.manage.fromTo', { from: reward(first), to: reward(last) })}</span>
          </>
        )}
      </div>
      <div className="col-span-3 flex flex-col gap-1.5 text-xs text-secondary-text max-lg:order-1 lg:col-span-1">
        <span>{c.stats.reached ? t('ch.manage.reachedOf', { n: num(c.stats.reached), of: num(c.stats.eligible) }) : t('ch.manage.nobody')}{c.stats.close ? ` · ${t('ch.manage.close', { n: num(c.stats.close) })}` : ''}</span>
        <ProgressBar percent={c.stats.eligible ? (c.stats.reached / c.stats.eligible) * 100 : 0} />
      </div>
      <RowMenu {...props} />
    </li>
  )
}

function RowMenu({ c, busy, onEdit, onCopy, onPause, onRemove, onBudget, onReturn }: RowProps) {
  const { t, name } = useChLabels()
  const navigate = useNavigate()
  const { can } = useAdminPermissions()
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  useAdminMenuDismiss(open, setOpen, root)
  const paused = c.status === 'paused'
  const waiting = c.status === 'waiting'
  const canApprove = can('partnerPayouts', 'update')
  const items = [
    waiting && canApprove && { key: 'approve', icon: Check, run: onPause },
    waiting && canApprove && { key: 'return', icon: Undo2, run: onReturn },
    can('partners', 'update') && { key: 'edit', icon: Pencil, run: onEdit },
    c.status !== 'ended' && !waiting && { key: 'ranking', icon: BarChart3, run: () => void navigate(`${ADMIN_PARTNER_CHALLENGES_PATH}?challenge=${c._id}`) },
    canApprove && c.levels.some((l) => l.rewardType !== 'boost') && { key: 'budget', icon: Wallet, run: onBudget },
    can('partners', 'create') && { key: 'copy', icon: Copy, run: onCopy },
    can('partners', 'update') && c.status !== 'ended' && !waiting && { key: paused ? 'resume' : 'pause', icon: paused ? Play : Pause, run: onPause },
    can('partners', 'delete') && { key: 'delete', icon: Trash2, run: onRemove, danger: true },
  ].filter((x) => x !== false)
  if (!items.length) return <span />
  return (
    <div ref={root} className="relative">
      <AdminMenuTrigger open={open} aria-expanded={open} disabled={busy} aria-label={t('ch.manage.actionsFor', { name: name(c) })} onClick={() => setOpen((o) => !o)}>
        {busy ? <Loader2 size={18} className="animate-spin" aria-hidden /> : undefined}
      </AdminMenuTrigger>
      {open && (
        <div role="menu" className={adminMenuPanelAnchorClass}>
          {items.map((a) => (
            <AdminMenuItem key={a.key} role="menuitem" icon={<a.icon size={16} aria-hidden />} variant={'danger' in a ? 'danger' : 'default'} onClick={() => { setOpen(false); a.run() }}>
              {t(`ch.manage.${a.key}`)}
            </AdminMenuItem>
          ))}
        </div>
      )}
    </div>
  )
}
