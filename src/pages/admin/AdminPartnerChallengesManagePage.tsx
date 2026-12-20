// src/pages/admin/AdminPartnerChallengesManagePage.tsx — create, edit, pause and remove challenges.
import { CalendarDays, CalendarRange, EyeOff, Gift, Loader2, PartyPopper, Pencil, Plus, Sun, Trash2, Trophy } from 'lucide-react'
import { useState } from 'react'
import { deleteChallenge, getChallengeList, pauseChallenge } from '../../api/partnerAdmin'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { ChallengeModal } from '../../components/admin/partners/challenges/ChallengeModal'
import { TimeLeft } from '../../components/admin/partners/challenges/shared'
import { useChLabels, useRoundLabel } from '../../components/admin/partners/challenges/labels'
import { ErrorBlock, IconTile, LoadingBlock, Pill, SectionCard } from '../../components/admin/partners/hub/kit'
import { errMsg, useApi, useDateFmt } from '../../components/admin/partners/hub/hooks'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { AdminSwitch } from '../../components/admin/ui/AdminSwitch'
import { Dialog } from '../../components/admin/ui/Dialog'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { METRIC_ICON } from '../../components/partners/challengeLook'
import { focusRingClasses } from '../../components/ui/interactionStyles'
import { useToast } from '../../context/ToastContext'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { cn } from '../../lib/cn'
import type { ChListItem, ChStatus } from '../../types/partnerAdmin'

const STATUS_TONE: Record<ChStatus, 'success' | 'warning' | 'neutral' | 'accent'> = { running: 'success', paused: 'warning', upcoming: 'accent', ended: 'neutral' }

/** Same colours the partner sees: day amber, week violet, month green, event rose. */
const LOOK = {
  day: [Sun, 'warning', 'bg-support-warning'],
  week: [CalendarRange, 'accent', 'bg-accent'],
  month: [CalendarDays, 'success', 'bg-support-success'],
  range: [PartyPopper, 'danger', 'bg-support-error'],
} as const

export function AdminPartnerChallengesManagePage() {
  const { t, name, levelsText, money, num } = useChLabels()
  const roundLabel = useRoundLabel()
  const fmtDate = useDateFmt()
  const toast = useToast()
  const { can } = useAdminPermissions()
  const { data, error, reload } = useApi((signal) => getChallengeList({ signal }), [])
  const [editing, setEditing] = useState<ChListItem | null | 'new'>(null)
  const [removing, setRemoving] = useState<ChListItem | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  const canCreate = can('partners', 'create')
  const canUpdate = can('partners', 'update')
  const canDelete = can('partners', 'delete')

  async function togglePause(c: ChListItem) {
    setBusy(c._id)
    try {
      await pauseChallenge(c._id, c.status !== 'paused')
      toast.success(t(c.status === 'paused' ? 'ch.manage.resumed' : 'ch.manage.pausedDone'))
      reload()
    } catch (e) {
      toast.error(t('common.failed'), errMsg(e))
    } finally {
      setBusy(null)
    }
  }

  async function remove() {
    if (!removing) return
    setBusy(removing._id)
    try {
      const r = await deleteChallenge(removing._id)
      toast.success(t(r.data?.archived ? 'ch.manage.archivedDone' : 'ch.manage.deletedDone'))
      setRemoving(null)
      reload()
    } catch (e) {
      toast.error(t('common.failed'), errMsg(e))
    } finally {
      setBusy(null)
    }
  }

  if (error && !data) return <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>
  if (!data) return <LoadingBlock />
  const list = data.challenges
  const running = list.filter((c) => c.status === 'running').length
  const events = list.filter((c) => c.period === 'range')

  const card = (c: ChListItem) => {
    const Metric = METRIC_ICON[c.metric] ?? Trophy
    const won = [
      c.rewards.cash !== undefined && c.rewards.cash > 0 ? money(c.rewards.cash) : null,
      c.rewards.points !== undefined && c.rewards.points > 0 ? t('ch.reward.points', { value: num(c.rewards.points) }) : null,
      c.rewards.boosts > 0 ? t('ch.rounds.boosts', { count: c.rewards.boosts }) : null,
      c.rewards.pending > 0 ? t('ch.rounds.pending', { count: c.rewards.pending }) : null,
    ].filter(Boolean).join(' · ')
    const pct = c.stats.eligible ? Math.round((c.stats.reached / c.stats.eligible) * 100) : 0
    return (
      <SectionCard key={c._id} className={cn('!gap-3.5', c.status === 'paused' && 'opacity-75')}>
        <div className="flex items-start gap-3">
          <IconTile tone={LOOK[c.period][1]}><Metric size={18} /></IconTile>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm leading-6 font-bold text-primary-text">{name(c)}</h3>
            <p className="text-xs text-primary-text/70">
              {t(`ch.metric.${c.metric}`)} · {c.audience === 'all' ? t('ch.manage.forAll') : t('ch.manage.forSome', { count: c.partners?.length ?? 0 })}
              {c.period === 'range' && c.startsAt && c.endsAt && ` · ${fmtDate(c.startsAt)} – ${fmtDate(c.endsAt)}`}
            </p>
          </div>
          {canUpdate && c.status !== 'ended' ? (
            <AdminSwitch checked={c.status !== 'paused'} disabled={busy === c._id} onChange={() => void togglePause(c)} label={<span className="sr-only">{name(c)}</span>} className="!w-auto" />
          ) : null}
        </div>
        <ul className="flex flex-col gap-1.5" aria-label={t('ch.modal.levels')}>
          {levelsText(c).map((l, i) => (
            <li key={i} className="flex items-center gap-2 rounded-xl bg-primary-text/[0.04] px-3 py-2 text-sm font-medium text-primary-text"><Gift size={14} aria-hidden className="shrink-0 text-support-success" />{l}</li>
          ))}
        </ul>
        <div className="flex flex-col gap-1.5">
          <span className="flex justify-between gap-3 text-xs text-primary-text/60">
            <span>{t('ch.manage.progress')} {t('ch.manage.joinedOf', { joined: num(c.stats.joined), eligible: num(c.stats.eligible) })}</span>
            <span>{t('ch.manage.reachedClose', { reached: num(c.stats.reached), close: num(c.stats.close) })}</span>
          </span>
          <span className="h-2 overflow-hidden rounded-full bg-primary-text/[0.08]" aria-hidden><span className={cn('block h-full rounded-full', LOOK[c.period][2])} style={{ width: `${pct}%` }} /></span>
        </div>
        <p className="text-xs leading-5 text-primary-text/60">
          {roundLabel(c.period, c.round.start, c.round.end)}
          {c.status === 'running' && <> · <TimeLeft round={c.round} /></>}
          <br />
          {t('ch.rounds.winners', { count: c.rewards.winners })}{won ? ` · ${won}` : ''} · {t('ch.manage.allTime')} {t('ch.manage.awards', { count: num(c.totals.awards) })}{c.totals.paid !== undefined && c.totals.paid > 0 ? ` · ${t('ch.manage.paid', { amount: money(c.totals.paid) })}` : ''}
          {c.maxCost !== undefined && c.maxCost > 0 && <><br />{t('ch.manage.maxCost', { amount: money(c.maxCost) })}</>}
          {c.hiddenFor > 0 && <span className="mt-0.5 flex items-center gap-1.5"><EyeOff size={12} aria-hidden />{t('ch.manage.hiddenFor', { count: c.hiddenFor })}</span>}
        </p>
        <div className="mt-auto flex items-center gap-1.5 border-t border-primary-text/10 pt-3">
          <Pill tone={STATUS_TONE[c.status]}>{t(`ch.status.${c.status}`)}</Pill>
          <span className="flex-1" />
          {canUpdate && <AdminButton variant="secondary" size="sm" onClick={() => setEditing(c)}><Pencil size={13} aria-hidden /> {t('ch.manage.edit')}</AdminButton>}
          {canDelete && (
            <button type="button" aria-label={`${t('ch.manage.delete')} ${name(c)}`} title={t('ch.manage.delete')} onClick={() => setRemoving(c)} className={cn('rounded-lg p-2 text-primary-text/70 hover:bg-support-error/10 hover:text-support-error', focusRingClasses)}>
              <Trash2 size={15} aria-hidden />
            </button>
          )}
        </div>
      </SectionCard>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        title={t('ch.manage.title')}
        subtitle={t('ch.manage.subtitle', { running: num(running), total: num(list.length), partners: num(data.activePartners) })}
        actions={
          canCreate ? (
            <AdminButton onClick={() => setEditing('new')}>
              <Plus size={15} aria-hidden />
              {t('ch.manage.new')}
            </AdminButton>
          ) : undefined
        }
      />

      {list.length === 0 ? (
        <SectionCard>
          <EmptyState
            bare
            icon={<Trophy size={22} aria-hidden />}
            title={t('ch.manage.empty')}
            description={t('ch.manage.emptyHelp')}
            action={canCreate ? <AdminButton onClick={() => setEditing('new')}>{t('ch.manage.new')}</AdminButton> : undefined}
          />
        </SectionCard>
      ) : (
        <>
          <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
            {(['day', 'week', 'month'] as const).map((period) => {
              const items = list.filter((c) => c.period === period)
              const [Icon, tone] = LOOK[period]
              return (
                <section key={period} className="flex min-w-0 flex-col gap-3">
                  <h2 className="flex items-center gap-2.5 text-base font-bold text-primary-text">
                    <IconTile tone={tone}><Icon size={17} /></IconTile>
                    {t(`ch.period.${period}`)}
                    <span className="text-xs font-normal tabular-nums text-primary-text/70">{num(items.length)}</span>
                  </h2>
                  {items.map(card)}
                  {items.length === 0 && (
                    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-primary-text/15 px-4 py-7 text-center text-sm text-primary-text/70">
                      {t('ch.manage.emptyPeriod')}
                      {canCreate && <AdminButton size="sm" variant="secondary" onClick={() => setEditing('new')}><Plus size={14} aria-hidden />{t('ch.manage.new')}</AdminButton>}
                    </div>
                  )}
                </section>
              )
            })}
          </div>
          <section className="flex flex-col gap-3">
            <h2 className="flex items-center gap-2.5 text-base font-bold text-primary-text">
              <IconTile tone={LOOK.range[1]}><PartyPopper size={17} /></IconTile>
              {t('ch.manage.eventTitle')}
            </h2>
            {events.length ? (
              <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">{events.map(card)}</div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-primary-text/15 px-4 py-4 text-sm text-primary-text/60">
                {t('ch.manage.eventHelp')}
                {canCreate && <AdminButton size="sm" variant="secondary" onClick={() => setEditing('new')}><Plus size={14} aria-hidden />{t('ch.manage.new')}</AdminButton>}
              </div>
            )}
          </section>
        </>
      )}

      <ChallengeModal open={editing !== null} challenge={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={reload} />

      <Dialog
        open={removing !== null}
        onClose={() => setRemoving(null)}
        size="sm"
        title={t('ch.manage.deleteTitle', { name: removing ? name(removing) : '' })}
        footer={
          <>
            <AdminButton variant="secondary" onClick={() => setRemoving(null)}>{t('common.cancel')}</AdminButton>
            <AdminButton variant="danger" disabled={busy !== null} onClick={() => void remove()}>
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
