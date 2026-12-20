// The review card and the action buttons of one content (used by the queue and by the item page).
import { AlertTriangle, ExternalLink, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { approveContent, notPartner, reopenContent, rejectContent, requestChanges, setOwner } from '../../../../api/partnerContent.admin'
import { adminContentPath } from '../../../../config/routes'
import { cn } from '../../../../lib/cn'
import type { ContentCard } from '../../../../types/partnerContentAdmin'
import { AdminButton } from '../../ui/AdminButton'
import { Pill, PartnerLink } from '../hub/kit'
import { ConfirmDialog } from '../work/shared'
import { useAct, useCT } from './helpers'
import { Countdown, MediaThumb, NoteDialog, OwnerDialog, SourcePill, StatsBox, StatusPill } from './parts'

export function WhoLine({ card }: { card: ContentCard }) {
  const { t } = useCT()
  return card.partner ? (
    <span className="min-w-0">
      <PartnerLink id={card.partner._id} name={card.partner.name} />
      {card.authorHandle && <span className="ms-1.5 text-xs text-primary-text/50" dir="ltr">{card.authorHandle}</span>}
    </span>
  ) : (
    <span className="min-w-0 font-semibold text-support-warning">
      {t('content.ownerUnknown')}
      {card.authorHandle && <span className="ms-1.5 text-xs font-normal text-primary-text/55" dir="ltr">{card.authorHandle}</span>}
    </span>
  )
}

export function TaskLine({ card }: { card: ContentCard }) {
  const { t } = useCT()
  if (card.task.kind === 'none') {
    return (
      <span className="flex flex-wrap items-center gap-1.5 text-xs text-primary-text/65">
        {t('content.noTask')}
        {!card.adsConsent && <span className="inline-flex items-center gap-1 rounded-full bg-support-warning/12 px-2 py-0.5 font-medium text-support-warning"><AlertTriangle size={11} aria-hidden /> {t('content.needsPermission')}</span>}
      </span>
    )
  }
  return <span className="text-xs text-primary-text/65">{t('content.linkedTo', { label: card.task.label ?? '—' })}</span>
}

/** Buttons for what the team can do with a content, plus the dialogs behind them. */
export function ContentActions({ card, canUpdate, onChanged, wide }: { card: ContentCard; canUpdate: boolean; onChanged: () => void; wide?: boolean }) {
  const { t } = useCT()
  const { busy, run } = useAct(onChanged)
  const [dlg, setDlg] = useState<null | 'changes' | 'reject' | 'owner' | 'reopen'>(null)
  if (!canUpdate) return null
  const close = () => setDlg(null)
  const paid = card.status === 'approved' && card.task.kind === 'campaign'
  const cls = cn('flex flex-wrap gap-2', wide ? 'flex-row' : 'sm:flex-col sm:items-stretch')
  return (
    <div className={cls}>
      {card.status === 'in_review' && (
        <>
          <AdminButton size="sm" loading={busy === 'approve'} onClick={() => void run('approve', () => approveContent(card._id), t('content.toast.approved'))}>
            {t('content.act.approve')}
          </AdminButton>
          <AdminButton size="sm" variant="secondary" onClick={() => setDlg('changes')}>{t('content.act.changes')}</AdminButton>
          <AdminButton size="sm" variant="secondary" onClick={() => setDlg('reject')}>{t('content.act.reject')}</AdminButton>
        </>
      )}
      {card.status === 'owner_unknown' && (
        <>
          <AdminButton size="sm" onClick={() => setDlg('owner')}><UserRound size={14} aria-hidden /> {t('content.act.who')}</AdminButton>
          <AdminButton size="sm" variant="secondary" loading={busy === 'notPartner'} onClick={() => void run('notPartner', () => notPartner(card._id), t('content.toast.rejected'))}>{t('content.act.notPartner')}</AdminButton>
        </>
      )}
      {card.status === 'changes' && <AdminButton size="sm" variant="secondary" onClick={() => setDlg('reject')}>{t('content.act.reject')}</AdminButton>}
      {(card.status === 'approved' || card.status === 'rejected' || card.status === 'gone') && wide && (
        <AdminButton size="sm" variant="secondary" loading={busy === 'reopen'} onClick={() => (paid ? setDlg('reopen') : void run('reopen', () => reopenContent(card._id), t('content.toast.reopened')))}>{t('content.act.reopen')}</AdminButton>
      )}

      <NoteDialog
        open={dlg === 'changes'}
        title={t('content.dlg.changesTitle')}
        help={t('content.dlg.changesHelp')}
        required
        confirm={t('content.act.sendChanges')}
        busy={busy === 'changes'}
        onClose={close}
        onSubmit={(note) => void run('changes', () => requestChanges(card._id, note), t('content.toast.changes')).then((ok) => ok && close())}
      />
      <NoteDialog
        open={dlg === 'reject'}
        title={t('content.dlg.rejectTitle')}
        help={t('content.dlg.rejectHelp')}
        confirm={t('content.act.reject')}
        danger
        busy={busy === 'reject'}
        onClose={close}
        onSubmit={(note) => void run('reject', () => rejectContent(card._id, note || undefined), t('content.toast.rejected')).then((ok) => ok && close())}
      />
      {dlg === 'owner' && (
        <OwnerDialog
          open
          card={card}
          busy={busy === 'owner'}
          onClose={close}
          onSubmit={(partner, remember) => void run('owner', () => setOwner(card._id, partner, remember), t('content.toast.owner')).then((ok) => ok && close())}
        />
      )}
      <ConfirmDialog
        open={dlg === 'reopen'}
        title={t('content.dlg.reopenTitle')}
        lines={[t('content.dlg.reopen1'), t('content.dlg.reopen2')]}
        confirmLabel={t('content.act.reopen')}
        cancelLabel={t('common.cancel')}
        danger
        busy={busy === 'reopen'}
        onClose={close}
        onConfirm={() => void run('reopen', () => reopenContent(card._id), t('content.toast.reopened')).then((ok) => ok && close())}
      />
    </div>
  )
}

/** One card of the review queue. */
export function ReviewCard({ card, canUpdate, onChanged }: { card: ContentCard; canUpdate: boolean; onChanged: () => void }) {
  const { t, date } = useCT()
  const preview = card.screenshot ?? card.storyFile ?? card.file.mediaFile
  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-primary-text/10 bg-primary-text/[0.025] p-4 sm:flex-row" data-testid="content-card">
      <div className="flex shrink-0 gap-2 sm:flex-col">
        <MediaThumb file={preview} alt={t('content.shotAlt')} className="h-36 w-28" />
        {card.screenshot && card.storyFile && <MediaThumb file={card.storyFile} alt={t('content.storyAlt')} className="h-16 w-28" />}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <WhoLine card={card} />
          <Pill>{t(`content.format.${card.format}`)}</Pill>
          <SourcePill source={card.source} />
          <StatusPill status={card.status} />
          {card.format === 'story' && card.status !== 'approved' && <Countdown hours={card.hoursLeft} />}
          {card.late && <Pill tone="warning">{t('content.late')}</Pill>}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <TaskLine card={card} />
          <span className="text-xs text-primary-text/45">{date(card.createdAt, true)}</span>
          {card.url && (
            <a href={card.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-accent hover:underline">
              <ExternalLink size={12} aria-hidden /> {t('content.openPost')}
            </a>
          )}
          <Link to={adminContentPath(card._id)} className="text-xs text-accent hover:underline">{t('content.details')}</Link>
        </div>
        {card.status === 'owner_unknown' && card.suggestion && (
          <p className="rounded-lg bg-accent/[0.07] px-3 py-2 text-xs text-primary-text/80">{t('content.suggestionLine', { name: card.suggestion.name, code: card.suggestion.code ?? '—' })}</p>
        )}
        {card.status !== 'owner_unknown' && <StatsBox card={card} canEdit={canUpdate && !['rejected', 'gone'].includes(card.status)} onSaved={onChanged} />}
      </div>
      <div className="sm:w-40 sm:shrink-0">
        <ContentActions card={card} canUpdate={canUpdate} onChanged={onChanged} />
      </div>
    </article>
  )
}
