// Everything the team can do to a challenge, with its dialogs: the same menu in the list and on the challenge's own page.
import { Check, Copy, Loader2, Pause, Pencil, Play, Trash2, Undo2, Wallet } from 'lucide-react'
import { useState } from 'react'
import { deleteChallenge, pauseChallenge, setChallengeBudget } from '../../../../api/partnerAdmin'
import { useToast } from '../../../../context/ToastContext'
import { useAdminPermissions } from '../../../../hooks/useAdminPermissions'
import type { ChListItem } from '../../../../types/partnerAdmin'
import { AdminButton } from '../../ui/AdminButton'
import { Dialog } from '../../ui/Dialog'
import { errMsg } from '../hub/hooks'
import { BudgetDialog, ReturnDialog, type BudgetField } from '../work/approval'
import type { MoreAction } from '../work/CampaignTop'
import { ChallengeModal } from './ChallengeModal'
import { useChLabels } from './labels'

interface Options {
  activePartners?: number
  onChanged: () => void
  onRemoved?: () => void
}

export function useChallengeActions({ activePartners, onChanged, onRemoved }: Options) {
  const { t, name, money, num } = useChLabels()
  const toast = useToast()
  const { can } = useAdminPermissions()
  const [editing, setEditing] = useState<{ challenge: ChListItem | null; copy?: boolean } | null>(null)
  const [asking, setAsking] = useState<{ what: 'delete' | 'budget' | 'return'; c: ChListItem } | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const canUpdate = can('partners', 'update')
  const canCreate = can('partners', 'create')
  const canApprove = can('partnerPayouts', 'update')
  const done = () => setAsking(null)
  const about = (what: 'delete' | 'budget' | 'return') => (asking?.what === what ? asking.c : null)
  const removing = about('delete')
  const budgeting = about('budget')
  const returning = about('return')

  async function run(id: string, action: () => Promise<string>, then = onChanged) {
    setBusy(id)
    try {
      toast.success(t(await action()))
      done()
      then()
    } catch (e) {
      toast.error(t('common.failed'), errMsg(e))
    } finally {
      setBusy(null)
    }
  }
  /** Pause, resume, or approve one that waits. */
  const toggle = (c: ChListItem) =>
    void run(c._id, async () => {
      const pausing = c.status !== 'paused' && c.status !== 'waiting'
      const r = await pauseChallenge(c._id, pausing)
      return pausing ? 'ch.manage.pausedDone' : r.data?.approval?.state === 'waiting' ? 'work.toast.asked' : c.status === 'waiting' ? 'work.toast.approved' : 'ch.manage.resumed'
    })
  const budgetFields = (c: ChListItem): BudgetField[] =>
    (['cash', 'points'] as const)
      .filter((k) => c.levels.some((l) => l.rewardType === k))
      .map((k) => ({ key: k, value: c.budget?.[k] ?? null, help: t('work.budget.usedPrizes', { v: k === 'cash' ? money(c.used?.cash ?? 0) : t('ch.reward.points', { value: num(c.used?.points ?? 0) }) }) }))

  const items = (c: ChListItem): MoreAction[] => {
    if (c.removed) return []
    const paused = c.status === 'paused'
    const waiting = c.status === 'waiting'
    const list: (Omit<MoreAction, 'label'> | false)[] = [
      waiting && canApprove && { key: 'approve', icon: Check, run: () => toggle(c) },
      waiting && canApprove && { key: 'return', icon: Undo2, run: () => setAsking({ what: 'return', c }) },
      canUpdate && { key: 'edit', icon: Pencil, run: () => setEditing({ challenge: c }) },
      canApprove && c.levels.some((l) => l.rewardType !== 'boost') && { key: 'budget', icon: Wallet, run: () => setAsking({ what: 'budget', c }) },
      canCreate && { key: 'copy', icon: Copy, run: () => setEditing({ challenge: c, copy: true }) },
      canUpdate && c.status !== 'ended' && !waiting && { key: paused ? 'resume' : 'pause', icon: paused ? Play : Pause, run: () => toggle(c) },
      can('partners', 'delete') && { key: 'delete', icon: Trash2, danger: true, run: () => setAsking({ what: 'delete', c }) },
    ]
    return list.filter((x) => x !== false).map((x) => ({ ...x, label: t(`ch.manage.${x.key}`) }))
  }

  const dialogs = (
    <>
      <ChallengeModal
        open={editing !== null}
        challenge={editing?.challenge ?? null}
        copy={editing?.copy}
        activePartners={activePartners}
        onCopy={() => setEditing((e) => (e ? { ...e, copy: true } : e))}
        onClose={() => setEditing(null)}
        onSaved={onChanged}
      />
      {budgeting && (
        <BudgetDialog
          name={name(budgeting)}
          fields={budgetFields(budgeting)}
          busy={busy !== null}
          onClose={done}
          onSave={(v) => void run(budgeting._id, async () => { await setChallengeBudget(budgeting._id, { cash: v.cash ?? null, points: v.points ?? null }); return 'work.toast.saved' })}
        />
      )}
      {returning && (
        <ReturnDialog name={name(returning)} busy={busy !== null} onClose={done} onSend={(note) => void run(returning._id, async () => { await pauseChallenge(returning._id, true, note); return 'work.toast.returned' })} />
      )}
      <Dialog
        open={removing !== null}
        onClose={done}
        size="sm"
        title={t('ch.manage.deleteTitle', { name: removing ? name(removing) : '' })}
        footer={
          <>
            <AdminButton variant="secondary" onClick={done}>{t('common.cancel')}</AdminButton>
            <AdminButton
              variant="danger"
              disabled={busy !== null}
              onClick={() => { if (removing) void run(removing._id, async () => ((await deleteChallenge(removing._id)).data?.archived ? 'ch.manage.archivedDone' : 'ch.manage.deletedDone'), onRemoved ?? onChanged) }}
            >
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
    </>
  )

  return { items, dialogs, busy, canUpdate, canCreate, canApprove, create: () => setEditing({ challenge: null }), edit: (c: ChListItem) => setEditing({ challenge: c }), approve: toggle }
}
