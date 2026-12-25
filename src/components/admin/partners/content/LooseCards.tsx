// Posts nobody delivered: of a partner we know, or of an account we don't. All the posts of one account together.
import { Check, CheckCircle2, Copy, ExternalLink, Eye, FolderDown, Heart, Link2, MessageCircle, Play, UserPlus, UserRound } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { approveContent, fetchFile, ignoreLoose, setOwner, updateContent } from '../../../../api/partnerContent.admin'
import { adminContentPath, adminLibraryFolderPath, PARTNERS_PATH } from '../../../../config/routes'
import { useToast } from '../../../../context/ToastContext'
import { ApiError } from '../../../../lib/api'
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

const SHOWN = 5
/** Facebook opens the post itself: the number it gives is not a profile. */
const profileOf = (g: LooseGroup) => (g.platform === 'instagram' && g.handle ? `https://www.instagram.com/${encodeURIComponent(g.handle.replace(/^@/, ''))}/` : g.posts[0]?.url ?? null)

function Shell({ g, title, note, actions, children }: { g: LooseGroup; title: ReactNode; note: ReactNode; actions?: ReactNode; children: ReactNode }) {
  const { t, num } = useCT()
  const [all, setAll] = useState(false)
  const rows = Array.isArray(children) ? children : [children]
  return (
    <article className={cn('admin-glass-strong flex flex-col gap-4 p-4 sm:p-5', rows.length > 2 && 'xl:col-span-2')} data-testid="loose-group">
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
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] sm:gap-4">{all ? rows : rows.slice(0, SHOWN)}</ul>
      {rows.length > SHOWN ? <AdminButton size="sm" variant="ghost" className="self-start" aria-expanded={all} onClick={() => setAll(!all)}>{all ? t('content.loose.fewer') : t('content.loose.showAll', { n: num(rows.length) })}</AdminButton> : null}
    </article>
  )
}

const FACTS = [['views', Eye], ['likes', Heart], ['comments', MessageCircle]] as const

/** The post as it looks where it was posted: its picture first, its numbers on it, then its words. */
function Post({ post, children }: { post: ContentCard; children?: ReactNode }) {
  const { t, num, date } = useCT()
  const facts = FACTS.filter(([k]) => post.stats[k] != null)
  const pictured = Boolean(post.postShot ?? post.file.mediaFile ?? post.storyFile)
  return (
    <li className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-primary-text/[0.08] bg-primary-text/[0.03]" data-testid="loose-post">
      <div className="relative aspect-[4/5] min-h-0 overflow-hidden">
        <Link to={adminContentPath(post._id)} aria-label={`${t('content.details')}: ${t(`content.format.${post.format}`)} ${date(post.postedAt ?? post.createdAt)}`} className={cn('absolute inset-0 block', focusRingClasses)}>
          {pictured ? <PostPicture post={post} className="size-full rounded-none transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transform-none" badge={false} /> : (
            <span className="flex size-full flex-col items-center justify-center gap-3 bg-accent/[0.09] px-5 pb-8 text-center">
              <span className="grid size-11 place-items-center rounded-full bg-accent/15 text-accent"><PlatformGlyph platform={post.platform} size={20} /></span>
              <span className="line-clamp-4 text-sm leading-6 text-primary-text/80" dir="auto">{post.caption || t('content.loose.noPicture')}</span>
            </span>
          )}
        </Link>
        <span className="pointer-events-none absolute start-2 top-2 flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-xs font-semibold text-white">{post.format === 'reel' ? <Play size={11} fill="currentColor" aria-hidden /> : <PlatformGlyph platform={post.platform} size={12} />}{t(`content.format.${post.format}`)}</span>
        {post.url ? <a href={post.url} target="_blank" rel="noreferrer" aria-label={t('content.openPost')} title={t('content.openPost')} className={cn('absolute end-2 top-2 grid size-9 place-items-center rounded-full bg-black/55 text-white transition-colors hover:bg-black/75', focusRingClasses)}><ExternalLink size={15} aria-hidden /></a> : null}
        {facts.length ? (
          <p className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap gap-x-3.5 gap-y-1 bg-gradient-to-t from-black/70 to-transparent px-3 pt-9 pb-2.5 text-xs font-semibold text-white">
            {facts.map(([k, Icon]) => <span key={k} className="flex items-center gap-1"><Icon size={14} aria-hidden /><span className="sr-only">{t(`content.stats.${k}`)}</span>{num(post.stats[k]!)}</span>)}
          </p>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3">
        {pictured && post.caption ? <p className="line-clamp-2 text-sm leading-6 text-primary-text" dir="auto">{post.caption}</p> : null}
        <p className="text-xs text-primary-text/70">{date(post.postedAt ?? post.createdAt)}</p>
        {children ? <div className="mt-auto pt-1">{children}</div> : null}
      </div>
    </li>
  )
}

export function KnownGroup({ g, metaOn, canUpdate, onChanged }: { g: LooseData['known'][number]; metaOn: boolean; canUpdate: boolean; onChanged: () => void }) {
  const { t, num } = useCT()
  const account = useAccountName()
  const { busy, run } = useAct(onChanged)
  const [linking, setLinking] = useState<ContentCard | null>(null)
  const [approving, setApproving] = useState<ContentCard | null>(null)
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
                <AdminButton size="sm" variant="secondary" disabled={busy !== null} onClick={() => setApproving(post)}><Check size={14} aria-hidden /> {t('content.loose.free')}</AdminButton>
                <AdminButton size="sm" variant="ghost" loading={busy === `skip:${post._id}`} disabled={busy !== null} onClick={() => void run(`skip:${post._id}`, () => ignoreLoose([post._id]), t('content.loose.ignored'))}>{t('content.loose.ignore')}</AdminButton>
              </div>
            ) : null}
          </Post>
        ))}
      </Shell>
      <ConfirmDialog
        open={approving !== null}
        title={t('content.loose.freeTitle')}
        lines={[
          t('content.loose.free1', { name: g.partner.name }),
          t('content.loose.free2'),
          t(`content.loose.freeFile_${approving?.file.state === 'saved' ? 'saved' : approving?.platform === 'instagram' && metaOn ? 'meta' : 'task'}`),
          t('content.loose.free3'),
        ]}
        confirmLabel={t('content.act.approve')}
        cancelLabel={t('common.cancel')}
        busy={busy === 'free'}
        onClose={() => setApproving(null)}
        onConfirm={() => void run('free', () => approveContent(approving!._id), t('content.toast.approved')).then((ok) => ok && setApproving(null))}
      />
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

/** Keep a post in the media library: Instagram's file comes from Meta; for anything else the team picks the file. */
function KeepInLibrary({ post, metaOn, busy, run, onUpload }: { post: ContentCard; metaOn: boolean; busy: string | null; run: ReturnType<typeof useAct>['run']; onUpload: (post: ContentCard, metaRefused: boolean) => void }) {
  const { t } = useCT()
  const key = `keep:${post._id}`
  const keep = () => {
    if (post.platform !== 'instagram' || !metaOn) return onUpload(post, false)
    void run(key, async () => {
      try {
        await fetchFile(post._id)
      } catch (error) {
        if (!(error instanceof ApiError) || error.code !== 'META_NO_FILE') throw error
        onUpload(post, true)
      }
    })
  }
  return <AdminButton size="sm" variant="secondary" className="self-start" loading={busy === key} disabled={busy !== null} onClick={keep}><FolderDown size={14} aria-hidden /> {t('content.unowned.keep')}</AdminButton>
}

function Kept() {
  const { t } = useCT()
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-primary-text/80">
      <span className="flex items-center gap-1.5"><CheckCircle2 size={14} aria-hidden className="text-support-success" />{t('content.unowned.kept')}</span>
      <Link to={adminLibraryFolderPath('partner', 'none')} className={cn('rounded text-accent hover:underline', focusRingClasses)}>{t('content.uploads.openFolder')}</Link>
    </p>
  )
}

export function UnknownGroup({ g, metaOn, canUpdate, onChanged, onUpload }: { g: LooseGroup; metaOn: boolean; canUpdate: boolean; onChanged: () => void; onUpload: (post: ContentCard, metaRefused: boolean) => void }) {
  const { t, num, date } = useCT()
  const account = useAccountName()
  const { busy, run } = useAct(onChanged)
  const [dlg, setDlg] = useState<null | 'owner' | 'invite' | 'ignore'>(null)
  const last = g.posts[0]
  // What is in the library stays there.
  const left = g.posts.filter((p) => p.file.state !== 'saved')
  const skip = () => void run('skip', () => ignoreLoose(left.map((p) => p._id)), t('content.loose.ignored')).then((ok) => ok && setDlg(null))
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
            {left.length ? <AdminButton size="sm" variant="ghost" loading={busy === 'skip'} disabled={busy !== null} onClick={() => (left.length > 1 ? setDlg('ignore') : skip())}>{t('content.loose.ignore')}</AdminButton> : null}
          </div>
        ) : undefined}
      >
        {g.posts.map((post) => <Post key={post._id} post={post}>{post.file.state === 'saved' ? <Kept /> : canUpdate ? <KeepInLibrary post={post} metaOn={metaOn} busy={busy} run={run} onUpload={onUpload} /> : null}</Post>)}
      </Shell>
      {dlg === 'owner' ? <OwnerDialog open card={{ ...last, suggestion: g.suggestion }} busy={busy === 'owner'} onClose={() => setDlg(null)} onSubmit={(partner, remember) => void run('owner', () => setOwner(last._id, partner, remember), t('content.toast.owner')).then((ok) => ok && setDlg(null))} /> : null}
      {dlg === 'invite' ? <InviteDialog g={g} onClose={() => setDlg(null)} /> : null}
      <ConfirmDialog open={dlg === 'ignore'} title={t('content.loose.ignoreTitle', { n: num(left.length) })} lines={[t('content.loose.ignoreText')]} confirmLabel={t('content.loose.ignore')} cancelLabel={t('common.cancel')} busy={busy === 'skip'} onClose={() => setDlg(null)} onConfirm={skip} />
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
