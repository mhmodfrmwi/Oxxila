// Posts nobody delivered: of a partner we know, or of an account we don't. All the posts of one account together.
import { Check, Copy, ExternalLink, Link2, UserPlus, UserRound } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { approveContent, ignoreLoose, setOwner, updateContent } from '../../../../api/partnerContent.admin'
import { adminContentPath, PARTNERS_PATH } from '../../../../config/routes'
import { useToast } from '../../../../context/ToastContext'
import { cn } from '../../../../lib/cn'
import type { ContentCard, LooseData, LooseGroup, RelinkTask } from '../../../../types/partnerContentAdmin'
import { focusRingClasses } from '../../../ui/interactionStyles'
import { AdminButton } from '../../ui/AdminButton'
import { Dialog } from '../../ui/Dialog'
import { PartnerLink } from '../hub/kit'
import { ConfirmDialog } from '../work/shared'
import { LinkedAccount } from './ContentView'
import { useAccountName, useAct, useCT } from './helpers'
import { PlatformGlyph, PostPicture } from './Media'
import { OwnerDialog } from './parts'

const SHOWN = 3
/** Facebook opens the post itself: the number it gives is not a profile. */
const profileOf = (g: LooseGroup) => (g.platform === 'instagram' && g.handle ? `https://www.instagram.com/${encodeURIComponent(g.handle.replace(/^@/, ''))}/` : g.posts[0]?.url ?? null)

function Shell({ g, title, note, actions, children }: { g: LooseGroup; title: ReactNode; note: ReactNode; actions?: ReactNode; children: ReactNode }) {
  const { t, num } = useCT()
  const [all, setAll] = useState(false)
  const rows = Array.isArray(children) ? children : [children]
  return (
    <article className="admin-glass-strong flex flex-col gap-4 p-4 sm:p-5" data-testid="loose-group">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent/12 text-accent"><PlatformGlyph platform={g.platform} size={18} /></span>
          <div className="min-w-0">
            <h3 className="truncate text-base font-bold text-primary-text">{title}</h3>
            <p className="text-xs text-primary-text/70">{note}</p>
          </div>
        </div>
        {actions}
      </header>
      <ul className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4 xl:grid-cols-3">{all ? rows : rows.slice(0, SHOWN)}</ul>
      {rows.length > SHOWN ? <AdminButton size="sm" variant="ghost" className="self-start" aria-expanded={all} onClick={() => setAll(!all)}>{all ? t('content.loose.fewer') : t('content.loose.showAll', { n: num(rows.length) })}</AdminButton> : null}
    </article>
  )
}

function Post({ post, children }: { post: ContentCard; children?: ReactNode }) {
  const { t, num, date } = useCT()
  const facts = (['views', 'likes', 'comments'] as const).filter((k) => post.stats[k] != null).map((k) => `${num(post.stats[k]!)} ${t(`content.stats.${k}`)}`)
  return (
    <li className="flex min-w-0 flex-col gap-3 rounded-2xl bg-primary-text/[0.04] p-2.5">
      <div className="flex min-w-0 gap-3">
        <PostPicture post={post} className="h-24 w-19" badge={false} />
        <div className="flex min-w-0 flex-1 flex-col gap-1 text-xs text-primary-text/70">
          <p className="text-sm font-semibold text-primary-text">{t(`content.format.${post.format}`)} · {date(post.postedAt ?? post.createdAt)}</p>
          {facts.length ? <p>{facts.join(' · ')}</p> : null}
          {post.caption ? <p className="line-clamp-2 leading-5" dir="auto">{post.caption}</p> : null}
          <p className="mt-auto flex gap-3">
            {post.url ? <a href={post.url} target="_blank" rel="noreferrer" className={cn('inline-flex items-center gap-1 rounded text-accent hover:underline', focusRingClasses)}><ExternalLink size={12} aria-hidden />{t('content.openPost')}</a> : null}
            <Link to={adminContentPath(post._id)} className={cn('rounded text-accent hover:underline', focusRingClasses)}>{t('content.details')}</Link>
          </p>
        </div>
      </div>
      {children}
    </li>
  )
}

export function KnownGroup({ g, canUpdate, onChanged }: { g: LooseData['known'][number]; canUpdate: boolean; onChanged: () => void }) {
  const { t, num } = useCT()
  const account = useAccountName()
  const { busy, run } = useAct(onChanged)
  const [linking, setLinking] = useState<ContentCard | null>(null)
  const linked = g.posts.find((x) => x.linked)
  const fits = (post: ContentCard) => g.tasks.filter((x) => x.formats.includes(post.format))
  return (
    <>
      <Shell g={g} title={<PartnerLink id={g.partner._id} name={g.partner.name} />} note={`${g.handle ? `${account(g.platform, g.handle)} · ` : ''}${g.tasks.length ? t('content.loose.openTasks', { n: num(g.tasks.length) }) : t('content.loose.noTasks')}`} actions={linked ? <LinkedAccount card={linked} canUpdate={canUpdate} onChanged={onChanged} /> : undefined}>
        {g.posts.map((post) => (
          <Post key={post._id} post={post}>
            {canUpdate ? (
              <div className="flex flex-wrap gap-1.5">
                {fits(post).length ? <AdminButton size="sm" disabled={busy !== null} onClick={() => setLinking(post)}><Link2 size={14} aria-hidden /> {t('content.loose.link')}</AdminButton> : null}
                <AdminButton size="sm" variant="secondary" loading={busy === `free:${post._id}`} disabled={busy !== null} onClick={() => void run(`free:${post._id}`, () => approveContent(post._id), t('content.toast.approved'))}><Check size={14} aria-hidden /> {t('content.loose.free')}</AdminButton>
                <AdminButton size="sm" variant="ghost" loading={busy === `skip:${post._id}`} disabled={busy !== null} onClick={() => void run(`skip:${post._id}`, () => ignoreLoose([post._id]), t('content.loose.ignored'))}>{t('content.loose.ignore')}</AdminButton>
              </div>
            ) : null}
          </Post>
        ))}
      </Shell>
      {linking ? <LinkDialog tasks={fits(linking)} busy={busy === 'link'} onClose={() => setLinking(null)} onPick={(task) => void run('link', () => updateContent(linking._id, { task: { kind: task.kind, ref: task.ref, item: task.item } }), t('content.loose.linked')).then((ok) => ok && setLinking(null))} /> : null}
    </>
  )
}

function LinkDialog({ tasks, busy, onClose, onPick }: { tasks: RelinkTask[]; busy: boolean; onClose: () => void; onPick: (task: RelinkTask) => void }) {
  const { t } = useCT()
  const [item, setItem] = useState(tasks[0]?.item ?? '')
  return (
    <Dialog open size="sm" title={t('content.loose.linkTitle')} description={t('content.loose.linkHelp')} onClose={onClose} footer={<><AdminButton variant="secondary" onClick={onClose}>{t('common.cancel')}</AdminButton><AdminButton loading={busy} onClick={() => onPick(tasks.find((x) => x.item === item)!)}>{t('content.loose.link')}</AdminButton></>}>
      <div role="radiogroup" aria-label={t('content.loose.linkTitle')} className="flex flex-col gap-2">
        {tasks.map((x) => (
          <label key={x.item} className={cn('flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-3 text-sm text-primary-text', item === x.item ? 'border-accent bg-accent/[0.07]' : 'border-primary-text/12 hover:bg-primary-text/[0.04]')}>
            <input type="radio" name="loose-task" className="size-4 accent-[var(--color-accent)]" checked={item === x.item} onChange={() => setItem(x.item)} />
            <span>{x.label}</span>
          </label>
        ))}
      </div>
    </Dialog>
  )
}

export function UnknownGroup({ g, canUpdate, onChanged }: { g: LooseGroup; canUpdate: boolean; onChanged: () => void }) {
  const { t, num, date } = useCT()
  const account = useAccountName()
  const { busy, run } = useAct(onChanged)
  const [dlg, setDlg] = useState<null | 'owner' | 'invite' | 'ignore'>(null)
  const last = g.posts[0]
  const skip = () => void run('skip', () => ignoreLoose(g.posts.map((p) => p._id)), t('content.loose.ignored')).then((ok) => ok && setDlg(null))
  return (
    <>
      <Shell
        g={g}
        title={account(g.platform, g.handle) ?? t('content.ownerUnknown')}
        note={g.suggestion ? t('content.loose.maybe', { name: g.suggestion.name, code: g.suggestion.code ?? '—' }) : t('content.loose.posts', { n: num(g.posts.length), d: date(last.postedAt ?? last.createdAt) })}
        actions={canUpdate ? (
          <div className="flex flex-wrap gap-2">
            <AdminButton size="sm" onClick={() => setDlg('owner')}><UserRound size={14} aria-hidden /> {t('content.loose.ours')}</AdminButton>
            {g.handle ? <AdminButton size="sm" variant="secondary" onClick={() => setDlg('invite')}><UserPlus size={14} aria-hidden /> {t('content.loose.invite')}</AdminButton> : null}
            <AdminButton size="sm" variant="ghost" loading={busy === 'skip'} onClick={() => (g.posts.length > 1 ? setDlg('ignore') : skip())}>{t('content.loose.ignore')}</AdminButton>
          </div>
        ) : undefined}
      >
        {g.posts.map((post) => <Post key={post._id} post={post} />)}
      </Shell>
      {dlg === 'owner' ? <OwnerDialog open card={{ ...last, suggestion: g.suggestion }} busy={busy === 'owner'} onClose={() => setDlg(null)} onSubmit={(partner, remember) => void run('owner', () => setOwner(last._id, partner, remember), t('content.toast.owner')).then((ok) => ok && setDlg(null))} /> : null}
      {dlg === 'invite' ? <InviteDialog g={g} onClose={() => setDlg(null)} /> : null}
      <ConfirmDialog open={dlg === 'ignore'} title={t('content.loose.ignoreTitle', { n: num(g.posts.length) })} lines={[t('content.loose.ignoreText')]} confirmLabel={t('content.loose.ignore')} cancelLabel={t('common.cancel')} busy={busy === 'skip'} onClose={() => setDlg(null)} onConfirm={skip} />
    </>
  )
}

/** A message to copy and the account to open. The system sends nothing. */
function InviteDialog({ g, onClose }: { g: LooseGroup; onClose: () => void }) {
  const { t } = useCT()
  const toast = useToast()
  const account = useAccountName()
  const [text, setText] = useState(t('content.loose.inviteText', { link: `${window.location.origin}${PARTNERS_PATH}` }))
  const profile = profileOf(g)
  const copy = () => navigator.clipboard.writeText(text).then(() => toast.success(t('content.loose.copied')), () => toast.error(t('common.failed')))
  return (
    <Dialog open size="md" title={t('content.loose.inviteTitle', { who: account(g.platform, g.handle) })} description={t('content.loose.inviteHelp')} onClose={onClose} footer={<>
      {profile ? <a href={profile} target="_blank" rel="noreferrer" className={cn('inline-flex h-10 items-center gap-2 rounded-xl border border-primary-text/12 px-4 text-sm font-medium text-primary-text hover:bg-primary-text/[0.05]', focusRingClasses)}><ExternalLink size={15} aria-hidden /> {t(g.platform === 'instagram' ? 'content.loose.openAccount' : 'content.openPost')}</a> : null}
      <AdminButton onClick={() => void copy()}><Copy size={15} aria-hidden /> {t('content.loose.copy')}</AdminButton>
    </>}>
      <textarea className="min-h-44 w-full rounded-xl border border-primary-text/12 bg-primary-text/[0.03] p-3 text-sm leading-6 text-primary-text focus:border-accent/60 focus:outline-none" value={text} aria-label={t('content.loose.inviteMessage')} onChange={(e) => setText(e.target.value)} />
    </Dialog>
  )
}
