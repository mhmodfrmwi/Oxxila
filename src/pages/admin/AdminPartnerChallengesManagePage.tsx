// src/pages/admin/AdminPartnerChallengesManagePage.tsx — create, edit, pause and remove challenges.
import { EyeOff, Loader2, Pause, Pencil, Play, Plus, Trash2, Trophy } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { deleteChallenge, getChallengeList, pauseChallenge } from '../../api/partnerAdmin'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { ChallengeModal } from '../../components/admin/partners/challenges/ChallengeModal'
import { PeriodPill, TimeLeft } from '../../components/admin/partners/challenges/shared'
import { useChLabels, useRoundLabel } from '../../components/admin/partners/challenges/labels'
import { ErrorBlock, LoadingBlock, Pill, SectionCard } from '../../components/admin/partners/hub/kit'
import { errMsg, useApi, useDateFmt, usePT } from '../../components/admin/partners/hub/hooks'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { Dialog } from '../../components/admin/ui/Dialog'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { useToast } from '../../context/ToastContext'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import type { ChListItem, ChStatus } from '../../types/partnerAdmin'

const STATUS_TONE: Record<ChStatus, 'success' | 'warning' | 'neutral' | 'accent'> = { running: 'success', paused: 'warning', upcoming: 'accent', ended: 'neutral' }

export function AdminPartnerChallengesManagePage() {
  const { t, name, levelsText, money, num } = useChLabels()
  const { i18n } = usePT()
  const lang = i18n.language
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
        <ul className="flex flex-col gap-4">
          {list.map((c) => (
            <li key={c._id}>
              <SectionCard
                title={
                  <span className="flex flex-wrap items-center gap-2">
                    {name(c)}
                    <PeriodPill period={c.period} />
                    <Pill tone={STATUS_TONE[c.status]}>{t(`ch.status.${c.status}`)}</Pill>
                  </span>
                }
                subtitle={
                  <>
                    {t(`ch.metric.${c.metric}`)} · {c.audience === 'all' ? t('ch.manage.forAll') : t('ch.manage.forSome', { count: c.partners?.length ?? 0 })}
                    {c.period === 'range' && c.startsAt && c.endsAt && ` · ${fmtDate(c.startsAt)} – ${fmtDate(c.endsAt)}`}
                  </>
                }
                actions={
                  <div className="flex flex-wrap items-center gap-1.5">
                    {canUpdate && (
                      <AdminButton variant="secondary" size="sm" onClick={() => setEditing(c)}>
                        <Pencil size={13} aria-hidden /> {t('ch.manage.edit')}
                      </AdminButton>
                    )}
                    {canUpdate && c.status !== 'ended' && (
                      <AdminButton variant="secondary" size="sm" disabled={busy === c._id} onClick={() => void togglePause(c)}>
                        {busy === c._id ? <Loader2 size={13} className="animate-spin" aria-hidden /> : c.status === 'paused' ? <Play size={13} aria-hidden /> : <Pause size={13} aria-hidden />}
                        {t(c.status === 'paused' ? 'ch.manage.resume' : 'ch.manage.pause')}
                      </AdminButton>
                    )}
                    {canDelete && (
                      <AdminButton variant="danger" size="sm" onClick={() => setRemoving(c)}>
                        <Trash2 size={13} aria-hidden /> {t('ch.manage.delete')}
                      </AdminButton>
                    )}
                  </div>
                }
              >
                {c.descAr || c.descEn ? <p className="text-sm text-primary-text/70">{(lang === 'ar' ? c.descAr : c.descEn) || c.descAr || c.descEn}</p> : null}
                <ul className="flex flex-wrap gap-2" aria-label={t('ch.modal.levels')}>
                  {levelsText(c).map((l, i) => (
                    <li key={i} className="rounded-full border border-primary-text/10 bg-primary-text/[0.04] px-3 py-1 text-xs font-medium text-primary-text/80">{l}</li>
                  ))}
                </ul>
                <div className="grid gap-x-6 gap-y-3 border-t border-primary-text/10 pt-4 sm:grid-cols-2 lg:grid-cols-4">
                  <Mini label={t('ch.manage.round')}>
                    {roundLabel(c.period, c.round.start, c.round.end)}
                    {c.status !== 'paused' && <TimeLeft round={c.round} className="block text-xs font-normal text-primary-text/50" />}
                  </Mini>
                  <Mini label={t('ch.manage.progress')}>
                    {t('ch.manage.joinedOf', { joined: num(c.stats.joined), eligible: num(c.stats.eligible) })}
                    <span className="block text-xs font-normal text-primary-text/50">{t('ch.manage.reachedClose', { reached: num(c.stats.reached), close: num(c.stats.close) })}</span>
                  </Mini>
                  <Mini label={t('ch.manage.rewardsRound')}>
                    {t('ch.rounds.winners', { count: c.rewards.winners })}
                    <span className="block text-xs font-normal text-primary-text/50">
                      {[
                        c.rewards.cash !== undefined && c.rewards.cash > 0 ? money(c.rewards.cash) : null,
                        c.rewards.points !== undefined && c.rewards.points > 0 ? t('ch.reward.points', { value: num(c.rewards.points) }) : null,
                        c.rewards.boosts > 0 ? t('ch.rounds.boosts', { count: c.rewards.boosts }) : null,
                        c.rewards.pending > 0 ? t('ch.rounds.pending', { count: c.rewards.pending }) : null,
                      ].filter(Boolean).join(' · ') || t('ch.manage.noRewards')}
                    </span>
                  </Mini>
                  <Mini label={t('ch.manage.allTime')}>
                    {t('ch.manage.awards', { count: num(c.totals.awards) })}
                    {c.totals.paid !== undefined && <span className="block text-xs font-normal text-primary-text/50">{t('ch.manage.paid', { amount: money(c.totals.paid) })}</span>}
                  </Mini>
                </div>
                {((c.maxCost ?? 0) > 0 || c.hiddenFor > 0) && (
                  <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-primary-text/55">
                    {c.maxCost !== undefined && c.maxCost > 0 && <span>{t('ch.manage.maxCost', { amount: money(c.maxCost) })}</span>}
                    {c.hiddenFor > 0 && (
                      <span className="inline-flex items-center gap-1.5">
                        <EyeOff size={12} aria-hidden />
                        {t('ch.manage.hiddenFor', { count: c.hiddenFor })}
                      </span>
                    )}
                  </div>
                )}
              </SectionCard>
            </li>
          ))}
        </ul>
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

function Mini({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="text-xs text-primary-text/50">{label}</span>
      <span className="text-sm font-medium text-primary-text">{children}</span>
    </div>
  )
}
