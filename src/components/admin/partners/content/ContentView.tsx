// One post, big: its picture or video, what it is for, its numbers, and the decision with what it will do.
// The review page and the page of one post both show it.
import { AlertCircle, Check, Circle, ExternalLink, Hash, Link2, UserRound } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { approveContent, forgetAccount, getContent, markGone, rejectContent, reopenContent, requestChanges, setOwner, stillThere } from '../../../../api/partnerContent.admin'
import { adminContentPath } from '../../../../config/routes'
import { cn } from '../../../../lib/cn'
import type { ContentCard, ContentDetail } from '../../../../types/partnerContentAdmin'
import { focusRingClasses } from '../../../ui/interactionStyles'
import { AdminButton } from '../../ui/AdminButton'
import { useApi, useMoneyFmt } from '../hub/hooks'
import { ErrorBlock, LoadingBlock, PartnerLink, Pill } from '../hub/kit'
import { ConfirmDialog } from '../work/shared'
import { useAccountName, useAct, useCT, useFileSay } from './helpers'
import { MediaStage, PlatformGlyph, type StageItem } from './Media'
import { NumbersPanel } from './Numbers'
import { Countdown, NoteDialog, OwnerDialog, StatusPill } from './parts'

export function WhoLine({ card }: { card: Pick<ContentCard, 'partner' | 'authorHandle' | 'platform'> }) {
  const { t } = useCT()
  const account = useAccountName()
  return (
    <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
      {card.partner ? <PartnerLink id={card.partner._id} name={card.partner.name} /> : <b className="font-semibold text-support-warning">{t('content.ownerUnknown')}</b>}
      {card.authorHandle ? <span className="text-xs font-normal text-primary-text/65">{account(card.platform, card.authorHandle)}</span> : null}
    </span>
  )
}

function stageOf(card: ContentCard, t: (k: string, v?: Record<string, unknown>) => string): StageItem[] {
  const files: StageItem[] = []
  // The partner's own screenshot shows the post as people see it: it comes first. A still from Meta comes after the video.
  const post = card.postShot ? { key: 'post', label: t('content.stage.post'), file: card.postShot } : null
  const first = card.postShot?.source === 'partner_upload'
  if (post && first) files.push(post)
  if (card.file.mediaFile) files.push({ key: 'file', label: t('content.stage.video'), file: card.file.mediaFile })
  if (card.storyFile && card.storyFile._id !== card.file.mediaFile?._id) files.push({ key: 'story', label: t('content.format.story'), file: card.storyFile })
  if (post && !first) files.push(post)
  card.statShots.forEach((file, i) => files.push({ key: file._id, label: card.statShots.length > 1 ? t('content.stage.numbersN', { n: i + 1 }) : t('content.stage.numbers'), file }))
  return files
}

function CheckRow({ state, children }: { state: 'ok' | 'look' | 'bad'; children: ReactNode }) {
  const Icon = state === 'ok' ? Check : state === 'bad' ? AlertCircle : Circle
  return (
    <li className="flex items-start gap-2 text-sm leading-6 text-primary-text">
      <Icon size={state === 'look' ? 13 : 16} aria-hidden className={cn('mt-1 shrink-0', state === 'look' && 'mx-px mt-1.5', state === 'ok' ? 'text-support-success' : state === 'bad' ? 'text-support-warning' : 'text-primary-text/45')} />
      <span>{children}</span>
    </li>
  )
}

function Checks({ card }: { card: ContentCard }) {
  const { t } = useCT()
  const file = useFileSay()(card)
  return (
    <ul className="flex flex-col gap-1">
      <CheckRow state={card.tag ? 'ok' : 'look'}>{t(card.tag ? 'content.checks.tag' : card.format === 'story' ? 'content.checks.tagStory' : 'content.checks.tagLook')}</CheckRow>
      {card.task.kind !== 'none' ? <CheckRow state={card.late ? 'bad' : 'ok'}>{t(card.late ? 'content.checks.late' : 'content.checks.onTime')}</CheckRow> : null}
      {card.partner && card.format !== 'story' ? <CheckRow state={card.postShot?.source === 'partner_upload' ? 'ok' : 'look'}>{t(card.postShot?.source === 'partner_upload' ? 'content.checks.shot' : 'content.checks.shotNone')}</CheckRow> : null}
      <CheckRow state={file.tone === 'ok' ? 'ok' : file.tone === 'warn' ? 'bad' : 'look'}>{file.text}</CheckRow>
    </ul>
  )
}

/** What the approve button will do, in one sentence. */
function EffectLine({ card }: { card: ContentDetail }) {
  const { t, ar } = useCT()
  const money = useMoneyFmt()
  const { task, cash, file } = card.effect
  const parts = [
    !task ? t('content.effect.free') : task.count > 1 ? t('content.effect.taskOf', { label: task.label, n: task.approved, all: task.count }) : t('content.effect.task', { label: task.label }),
    cash ? t('content.effect.cash', { amount: money(cash) }) : null,
    t(`content.effect.file_${file}`),
  ].filter(Boolean)
  return <p className="min-w-0 flex-1 basis-52 text-sm leading-6 text-primary-text/80">{t('content.effect.lead')} {parts.join(ar ? '، ' : ', ')}.</p>
}

/** The decision, with the dialogs behind it. `onDecided`: the post left the place it was in. */
export function Decision({ card, onDecided }: { card: ContentDetail; onDecided: () => void }) {
  const { t } = useCT()
  const { busy, run } = useAct(onDecided)
  const [dlg, setDlg] = useState<null | 'changes' | 'reject' | 'owner' | 'reopen'>(null)
  const close = () => setDlg(null)
  const paid = card.status === 'approved' && card.task.kind === 'campaign'
  const closed = ['approved', 'rejected', 'gone'].includes(card.status)
  if (card.status === 'awaiting_partner') return <p className="text-sm text-primary-text/75">{t('content.effect.asked')}</p>
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
      {card.status === 'in_review' ? <EffectLine card={card} /> : null}
      <div className="flex flex-wrap items-center gap-2">
        {card.status === 'in_review' ? (
          <>
            <AdminButton loading={busy === 'approve'} disabled={busy !== null} onClick={() => void run('approve', () => approveContent(card._id), t('content.toast.approved'))}><Check size={17} aria-hidden /> {t('content.act.approve')}</AdminButton>
            <AdminButton variant="secondary" disabled={busy !== null} onClick={() => setDlg('changes')}>{t('content.act.changes')}</AdminButton>
          </>
        ) : null}
        {card.status === 'owner_unknown' ? <AdminButton onClick={() => setDlg('owner')}><UserRound size={16} aria-hidden /> {t('content.act.who')}</AdminButton> : null}
        {!closed ? <AdminButton variant="ghost" disabled={busy !== null} onClick={() => setDlg('reject')}>{t('content.act.reject')}</AdminButton> : null}
        {closed ? <AdminButton variant="secondary" loading={busy === 'reopen'} onClick={() => (paid ? setDlg('reopen') : void run('reopen', () => reopenContent(card._id), t('content.toast.reopened')))}>{t('content.act.reopen')}</AdminButton> : null}
      </div>

      <NoteDialog
        open={dlg === 'changes'}
        title={t('content.dlg.changesTitle')}
        help={t('content.dlg.changesHelp')}
        quick={(card.format === 'story' ? (['numbers', 'tag'] as const) : (['shot', 'numbers', 'tag'] as const)).map((k) => ({ label: t(`content.quick.${k}`), text: t(`content.quick.${k}Text`) }))}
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
      {dlg === 'owner' ? (
        <OwnerDialog open card={card} busy={busy === 'owner'} onClose={close} onSubmit={(partner, remember) => void run('owner', () => setOwner(card._id, partner, remember), t('content.toast.owner')).then((ok) => ok && close())} />
      ) : null}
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

/** Meta stopped showing the post. Only a person can say that it was deleted. */
function MissingNote({ card, canUpdate, onChanged }: { card: ContentCard; canUpdate: boolean; onChanged: () => void }) {
  const { t, date } = useCT()
  const { busy, run } = useAct(onChanged)
  if (!card.missingAt || card.status === 'gone') return null
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-support-warning/10 px-4 py-3">
      <p className="min-w-0 flex-1 basis-60 text-sm text-primary-text"><b className="font-semibold">{t('content.missingPost.title')}</b> {t('content.missingPost.text', { d: date(card.missingAt) })}</p>
      {canUpdate ? (
        <span className="flex flex-wrap gap-2">
          <AdminButton size="sm" variant="secondary" loading={busy === 'there'} onClick={() => void run('there', () => stillThere(card._id), t('content.toast.saved'))}>{t('content.missingPost.there')}</AdminButton>
          <AdminButton size="sm" variant="ghost" loading={busy === 'gone'} onClick={() => void run('gone', () => markGone(card._id), t('content.toast.gone'))}>{t('content.act.gone')}</AdminButton>
        </span>
      ) : null}
    </div>
  )
}

export function PostPane({ card, canUpdate, onChanged, onDecided, more }: { card: ContentDetail; canUpdate: boolean; onChanged: () => void; onDecided: () => void; more?: ReactNode }) {
  const { t, date } = useCT()
  return (
    <article className="flex min-w-0 flex-col gap-5" data-testid="content-post">
      <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="text-lg font-bold text-primary-text"><WhoLine card={card} /></h2>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-primary-text/75">
            <span className="inline-flex items-center gap-1.5"><PlatformGlyph platform={card.platform} size={15} /> {t(`content.format.${card.format}`)}</span>
            <span aria-hidden>·</span>
            <span>{card.task.kind === 'none' ? t('content.noTask') : card.task.label}</span>
            <span aria-hidden>·</span>
            <span>{t('content.item.sub', { date: date(card.createdAt, true) })}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {card.format === 'story' && card.status !== 'approved' ? <Countdown hours={card.hoursLeft} /> : null}
          {card.status !== 'in_review' ? <StatusPill status={card.status} /> : null}
          {card.url ? <a href={card.url} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-primary-text/12 px-3 text-sm font-medium text-primary-text hover:bg-primary-text/[0.05]"><ExternalLink size={14} aria-hidden /> {t('content.openPost')}</a> : null}
          {more}
        </div>
      </header>

      <MissingNote card={card} canUpdate={canUpdate} onChanged={onChanged} />
      {card.review?.note && ['changes', 'rejected'].includes(card.status) ? <p className="rounded-2xl bg-primary-text/[0.045] px-4 py-3 text-sm text-primary-text"><b className="font-semibold">{t('content.item.note')}:</b> {card.review.note}</p> : null}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <MediaStage items={stageOf(card, t)} />
        <div className="flex min-w-0 flex-col gap-5">
          <Checks card={card} />
          {card.otherAccount ? <p className="flex items-start gap-2 text-sm text-primary-text/80"><Hash size={15} aria-hidden className="mt-1 shrink-0 text-support-warning" />{t('content.checks.otherAccount')}</p> : null}
          <LinkedAccount card={card} canUpdate={canUpdate} onChanged={onChanged} />
          <NumbersPanel key={`${card._id}:${card.ai.readAt ?? ''}`} card={card} can={card.can} canEdit={canUpdate && !['rejected', 'gone', 'owner_unknown'].includes(card.status)} onSaved={onChanged} />
          {card.caption ? (
            <details className="text-sm text-primary-text/80">
              <summary className="cursor-pointer text-primary-text/70 hover:text-primary-text">{t('content.item.caption')}</summary>
              <p className="mt-2 max-h-44 overflow-y-auto leading-6 whitespace-pre-line" dir="auto">{card.caption}</p>
            </details>
          ) : null}
        </div>
      </div>
      {canUpdate ? (
        <div className="sticky bottom-0 z-10 -mx-4 -mb-4 rounded-b-3xl border-t border-primary-text/10 pa-bar px-4 py-3.5 sm:-mx-5 sm:-mb-5 sm:px-5" data-testid="decision">
          <Decision key={card._id} card={card} onDecided={onDecided} />
        </div>
      ) : null}
    </article>
  )
}

/** The account is remembered as this partner's: its next posts go to them. It can be undone. */
export function LinkedAccount({ card, canUpdate, onChanged }: { card: ContentCard; canUpdate: boolean; onChanged: () => void }) {
  const { t } = useCT()
  const account = useAccountName()
  const { busy, run } = useAct(onChanged)
  const [asking, setAsking] = useState(false)
  if (!card.linked || !card.partner) return null
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-primary-text/80">
      <span className="flex items-start gap-2"><Link2 size={15} aria-hidden className="mt-1 shrink-0 text-accent" />{t('content.link.text', { account: account(card.platform, card.authorHandle), name: card.partner.name })}</span>
      {canUpdate ? <button type="button" onClick={() => setAsking(true)} className={cn('min-h-8 rounded-lg px-1.5 text-sm text-accent hover:underline', focusRingClasses)}>{t('content.link.undo')}</button> : null}
      <ConfirmDialog open={asking} title={t('content.link.title', { name: card.partner.name })} lines={[t('content.link.line1'), t('content.link.line2')]} confirmLabel={t('content.link.undo')} cancelLabel={t('common.cancel')} busy={busy === 'forget'} onClose={() => setAsking(false)} onConfirm={() => void run('forget', () => forgetAccount(card._id), t('content.link.done')).then((ok) => ok && setAsking(false))} />
    </div>
  )
}

/** One post by its id, with its decision: beside the review list, and in a campaign's deliveries. */
export function OpenPost({ id, canUpdate, onChanged, onDecided }: { id: string; canUpdate: boolean; onChanged: () => void; onDecided: () => void }) {
  const { t } = useCT()
  const { data, error, reload } = useApi((signal) => getContent(id, { signal }), [id])
  if (!data) return error ? <ErrorBlock onRetry={reload} /> : <LoadingBlock className="min-h-96" />
  return (
    <PostPane card={data} canUpdate={canUpdate} onChanged={() => { reload(); onChanged() }} onDecided={onDecided} more={<Link to={adminContentPath(id)} className={cn('inline-flex h-9 items-center rounded-xl px-2.5 text-sm text-accent hover:bg-accent/10', focusRingClasses)}>{t('content.review.more')}</Link>} />
  )
}

/** Small marks a row in the list carries. */
export function RowMarks({ card }: { card: ContentCard }) {
  const { t } = useCT()
  return (
    <>
      {card.format === 'story' && card.status !== 'approved' ? <Countdown hours={card.hoursLeft} /> : null}
      {card.late ? <Pill tone="warning">{t('content.late')}</Pill> : null}
      {card.missingAt ? <Pill tone="warning">{t('content.missingPost.short')}</Pill> : null}
    </>
  )
}
