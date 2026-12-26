// Cards of the campaigns page. The whole card opens the campaign; what waits on the team is the line at its foot.
import { ArrowLeft, CalendarClock, CircleAlert, Copy, Lock, LockOpen, Package, Pencil, Play, Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { adminBatchPath, adminCampaignEditPath, adminCampaignPath } from '../../../../config/routes'
import { cn } from '../../../../lib/cn'
import type { BatchListItem, CampaignListItem } from '../../../../types/partnerWorkAdmin'
import { focusRingClasses } from '../../../ui/interactionStyles'
import { adminButtonClasses } from '../../ui/adminButtonStyles'
import { MoreMenu, type MoreAction } from './CampaignTop'
import { CAMPAIGN_TYPES, examplesOf, newCampaignPath, type CampaignType } from './campaignTypes'
import { useWork } from './helpers'
import { BatchStatePill, CampaignStatePill } from './shared'

const DAY = 86_400_000

interface Picture {
  id: string
  name: string
  image?: string | null
  n?: number
}

/** The cover, else pictures of its products, else the icon of its kind on its colour. */
export function Cover({ type, className, cover, products }: { type: CampaignType; cover?: string | null; products: Picture[]; className?: string }) {
  const { icon: Icon, tile } = CAMPAIGN_TYPES.find((x) => x.key === type)!
  const pictures = products.filter((p) => p.image)
  if (cover) return <img src={cover} alt="" loading="lazy" className={cn('aspect-[2/1] w-full rounded-t-2xl bg-surface-muted object-cover', className)} />
  return (
    <div className={cn('flex aspect-[2/1] items-center justify-center gap-2.5 rounded-t-2xl', tile, className)}>
      {pictures.length === 0 ? (
        <Icon size={36} strokeWidth={1.6} aria-hidden />
      ) : (
        pictures.slice(0, 3).map((p, i) => (
          <span key={p.id} className="relative size-[88px] overflow-hidden rounded-xl bg-white p-1 shadow-sm">
            <img src={p.image!} alt={p.name} loading="lazy" className="size-full object-contain" />
            {(p.n ?? 1) > 1 && <b className="absolute bottom-0 end-0 rounded-ss-lg bg-black/60 px-1.5 text-[11px] leading-5 text-white">×{p.n}</b>}
            {i === 2 && pictures.length > 3 && <b className="absolute inset-0 flex items-center justify-center bg-black/50 text-sm text-white">+{pictures.length - 2}</b>}
          </span>
        ))
      )}
    </div>
  )
}

function Bar({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs tabular-nums text-primary-text/70">{label}</span>
      <div className="h-1.5 overflow-hidden rounded-full bg-primary-text/10" aria-hidden>
        <div className={cn('h-full rounded-full', pct === 100 ? 'bg-support-success' : 'bg-accent')} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

interface CardProps {
  to: string
  type: CampaignType
  title: string
  state: ReactNode
  cover?: string | null
  products: Picture[]
  menu?: ReactNode
  /** Something the team has to do. */
  todo?: string | null
  children: ReactNode
}

/** A card with its picture on top; the whole of it is the link. */
export function WorkCard({ to, type, title, state, cover, products, menu, todo, children }: CardProps) {
  return (
    <article className="relative flex min-w-0 flex-col rounded-2xl border border-primary-text/10 bg-card transition-[border-color,box-shadow] hover:border-accent/40 hover:shadow-[0_8px_24px_rgba(84,63,160,0.08)] has-[[aria-expanded=true]]:z-30">
      <Cover type={type} cover={cover} products={products} />
      {menu && <div className="absolute end-2.5 top-2.5 rounded-full bg-card/90">{menu}</div>}
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="min-w-0 text-base font-bold leading-6">
            <Link to={to} className={cn('rounded text-primary-text after:absolute after:inset-0 after:rounded-2xl', focusRingClasses)}>{title}</Link>
          </h3>
          <span className="shrink-0">{state}</span>
        </div>
        {children}
      </div>
      {todo && (
        <p className="flex items-center gap-2 rounded-b-2xl border-t border-support-warning/25 bg-support-warning/[0.09] px-4 py-2.5 text-sm font-medium text-support-warning">
          <CircleAlert size={15} aria-hidden className="shrink-0" />
          <span className="min-w-0 flex-1">{todo}</span>
          <ArrowLeft size={15} aria-hidden className="shrink-0 ltr:rotate-180" />
        </p>
      )}
    </article>
  )
}

/** «المطلوب» / «بياخد» lines. */
function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <p className="text-sm leading-6 text-primary-text">
      <span className="text-primary-text/60">{label}: </span>
      {children}
    </p>
  )
}

const Foot = ({ children }: { children: ReactNode }) => <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-primary-text/70 empty:hidden">{children}</div>
const When = ({ children }: { children: ReactNode }) => <span className="inline-flex items-center gap-1"><CalendarClock size={13} aria-hidden /> {children}</span>

/** "4 days left" / "last day" / "6 days late". */
function useDeadline(now: number) {
  const { t } = useWork()
  return (iso: string | null | undefined, kind: 'apply' | 'result' | 'end'): { text: string; late: boolean } | null => {
    if (!iso) return null
    const ms = new Date(iso).getTime() - now
    const days = Math.max(1, Math.ceil(Math.abs(ms) / DAY))
    if (ms < 0) return kind === 'result' ? { text: t('work.types.resultLate', { n: days }), late: true } : null
    return { text: t(ms <= DAY ? `work.types.${kind}Soon` : `work.types.${kind}In`, { n: days }), late: false }
  }
}

export interface CampaignActions {
  busy: string | null
  canUpdate: boolean
  canCreate: boolean
  /** Without it, opening a campaign asks for the approval. */
  canApprove: boolean
  onOpen: (c: CampaignListItem) => void
  onReopen: (c: CampaignListItem) => void
  onClose: (c: CampaignListItem) => void
  onCopy: (c: CampaignListItem) => void
}

export function CampaignCard({ c, now, actions }: { c: CampaignListItem; now: number; actions: CampaignActions }) {
  const { t, pick, money, num, date } = useWork()
  const navigate = useNavigate()
  const deadline = useDeadline(now)
  const { busy, canUpdate, canApprove, canCreate } = actions
  const places = c.places ?? 0
  const tasks = c.tasks ?? { total: 0, done: 0, review: 0, late: 0 }
  const choosing = c.status === 'open' || c.status === 'closed'
  const over = c.status === 'done' || c.status === 'cancelled'
  const boost = c.kind === 'boost'
  const title = pick(c.titleAr, c.titleEn)

  let need = ''
  if (c.kind === 'content' && c.need?.content) need = t('work.types.needContent', { types: c.need.content.types.map((x) => t(`work.contentType.${x}`)).join(' + '), n: num(c.need.content.count) })
  if (c.kind === 'sales' && c.need?.sales) need = t(`work.types.need_${c.need.sales.metric}`, { target: num(c.need.sales.target), days: num(c.need.sales.days) })
  if (boost) need = t('work.types.needBoost', { n: num(c.boost?.extraRate ?? c.need?.boost?.extraRate ?? 0) })
  const gives = [
    ...(c.reward?.cash ? [money(c.reward.cash)] : []),
    ...(c.reward?.bundle ?? []).filter((b) => b.product).map((b) => `${b.qty > 1 ? `${num(b.qty)} × ` : ''}${pick(b.product.nameAr, b.product.nameEn)}`),
  ].join(' + ')

  const result = choosing ? deadline(c.resultAt, 'result') : null
  const when = boost ? deadline(c.endsAt, 'end') : c.status === 'open' ? deadline(c.applyUntil, 'apply') : result
  const products = (boost ? (c.boost?.products ?? []).map((product) => ({ product, qty: 1 })) : (c.reward?.bundle ?? []))
    .filter((b) => b.product)
    .map((b) => ({ id: b.product._id, name: pick(b.product.nameAr, b.product.nameEn), image: b.product.image, n: b.qty }))

  const todo = ((): string | null => {
    if (c.status === 'scheduled') return t('work.todo.opensOn', { d: date(c.openAt, true) })
    if (c.status === 'review') return t(canApprove ? 'work.todo.approve' : 'work.todo.waitApproval')
    if (choosing && c.counts.undecided > 0) return t('work.todo.choose', { count: c.counts.undecided, n: num(c.counts.undecided) })
    if (choosing && result?.late) return result.text
    if (choosing && c.counts.accepted > 0) return t('work.todo.send')
    if (c.status !== 'running' || boost) return null
    if (tasks.review > 0) return t('work.todo.review', { count: tasks.review, n: num(tasks.review) })
    if (tasks.late > 0) return t('work.todo.late', { count: tasks.late, n: num(tasks.late) })
    return tasks.total > 0 && tasks.done >= tasks.total ? t('work.todo.finish') : null
  })()

  const items: MoreAction[] = [
    ...(canUpdate && ['draft', 'open', 'closed'].includes(c.status) ? [{ key: 'edit', label: t('work.actions.edit'), icon: Pencil, run: () => void navigate(adminCampaignEditPath(c._id)) }] : []),
    ...(canUpdate && c.status === 'draft' ? [{ key: 'open', label: t(!canApprove ? 'work.approval.ask' : boost ? 'work.card.startBoost' : 'work.card.open'), icon: Play, run: () => actions.onOpen(c) }] : []),
    ...(canUpdate && c.status === 'open' ? [{ key: 'close', label: t('work.card.close'), icon: Lock, run: () => actions.onClose(c) }] : []),
    ...(canUpdate && c.status === 'closed' ? [{ key: 'reopen', label: t('work.card.reopen'), icon: LockOpen, run: () => actions.onReopen(c) }] : []),
    ...(canCreate ? [{ key: 'clone', label: t('work.actions.clone'), icon: Copy, run: () => actions.onCopy(c) }] : []),
  ]

  return (
    <WorkCard
      to={adminCampaignPath(c._id)}
      type={c.kind}
      title={title}
      state={<CampaignStatePill status={c.status} />}
      cover={c.coverImage}
      products={products}
      todo={todo}
      menu={items.length > 0 && <MoreMenu plain items={items} busy={busy?.startsWith(c._id)} label={t('work.actions.moreFor', { name: title })} />}
    >
      <div>
        <Line label={t(boost ? 'work.types.lineBoost' : 'work.types.lineNeed')}>{need}</Line>
        {gives && <Line label={t(c.kind === 'sales' ? 'work.types.lineReach' : 'work.types.lineGives')}>{gives}</Line>}
      </div>
      {choosing && <Bar value={c.status === 'open' ? c.counts.applied : c.counts.accepted} max={places} label={t(c.status === 'open' ? 'work.card.applicants' : 'work.types.chosen', { n: num(c.status === 'open' ? c.counts.applied : c.counts.accepted), places: num(places) })} />}
      {(c.status === 'running' || c.status === 'done') && !boost && <Bar value={tasks.done} max={tasks.total} label={t(c.kind === 'sales' ? 'work.types.reached' : 'work.types.delivered', { n: num(tasks.done), total: num(tasks.total) })} />}
      {boost && c.boost?.budget != null && <Bar value={c.boost.used ?? 0} max={c.boost.budget} label={t('work.types.budget', { used: money(c.boost.used ?? 0), budget: money(c.boost.budget) })} />}
      <Foot>
        {over && c.doneAt && <When>{t(c.status === 'cancelled' ? 'work.types.cancelledOn' : 'work.types.doneOn', { d: date(c.doneAt) })}</When>}
        {over && (boost ? c.boost?.used : c.paid) !== undefined && <span>{t('work.types.spent', { v: money((boost ? c.boost?.used : c.paid) ?? 0) })}</span>}
        {!over && when && !when.late && <When>{when.text}</When>}
        {(c.held ?? 0) > 0 && <span className="inline-flex items-center gap-1"><Package size={13} aria-hidden /> {t('work.types.held', { n: num(c.held ?? 0) })}</span>}
      </Foot>
    </WorkCard>
  )
}

export function PitchCard({ b, now }: { b: BatchListItem; now: number }) {
  const { t, pick, num, date } = useWork()
  const deadline = useDeadline(now)
  const choosing = b.status === 'open' || b.status === 'closed'
  const result = choosing ? deadline(b.resultAt, 'result') : null
  const when = b.status === 'open' ? deadline(b.closesAt, 'apply') : result
  return (
    <WorkCard
      to={adminBatchPath(b._id)}
      type="pitch"
      title={pick(b.titleAr, b.titleEn)}
      state={<BatchStatePill status={b.status} />}
      cover={b.coverImage}
      products={(b.products ?? []).map((p) => ({ id: p._id, name: pick(p.nameAr, p.nameEn), image: p.image, n: p.units }))}
      todo={choosing && b.counts.undecided > 0 ? t('work.todo.ideas', { count: b.counts.undecided, n: num(b.counts.undecided) }) : result?.late ? result.text : null}
    >
      <div>
        <Line label={t('work.types.lineNeed')}>{t('work.types.needPitch')}</Line>
        <Line label={t('work.types.applied')}>{t('work.types.ideas', { n: num(b.counts.requests), units: num(b.units) })}</Line>
      </div>
      <Foot>
        {b.status === 'done' && b.doneAt && <When>{t('work.types.doneOn', { d: date(b.doneAt) })}</When>}
        {when && !when.late && <When>{when.text}</When>}
      </Foot>
    </WorkCard>
  )
}

/** A kind with nothing running: what it is, and the quickest ways to start one. */
export function EmptyTypeCard({ type }: { type: CampaignType }) {
  const { t } = useWork()
  const { icon: Icon, tile } = CAMPAIGN_TYPES.find((x) => x.key === type)!
  return (
    <article className="flex min-w-0 flex-col items-start gap-3 rounded-2xl border border-dashed border-primary-text/20 p-5">
      <span className={cn('flex size-11 items-center justify-center rounded-xl', tile)}><Icon size={21} aria-hidden /></span>
      <div>
        <h3 className="text-base font-bold text-primary-text">{t(`work.types.name_${type}`)}</h3>
        <p className="mt-0.5 text-sm leading-6 text-primary-text/70">{t(`work.types.help_${type}`)}</p>
      </div>
      <Examples type={type} />
      <Link to={newCampaignPath(type)} className={cn(adminButtonClasses({ size: 'sm', variant: 'secondary' }), 'mt-auto')}><Plus size={14} aria-hidden /> {t(type === 'pitch' ? 'work.types.firstPitch' : 'work.types.first')}</Link>
    </article>
  )
}

/** Ready examples that fill the form. */
export function Examples({ type, onPick }: { type: CampaignType; onPick?: () => void }) {
  const { t } = useWork()
  const list = examplesOf(type)
  if (list.length === 0) return null
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-xs text-primary-text/60">{t('work.types.startFrom')}</span>
      {list.map((x) => (
        <Link key={x} to={newCampaignPath(type, x)} onClick={onPick} className={cn('rounded-full bg-primary-text/[0.06] px-2.5 py-1 text-xs text-primary-text/80 transition-colors hover:bg-accent/10 hover:text-accent', focusRingClasses)}>
          {t(`work.types.ex_${x}`)}
        </Link>
      ))}
    </div>
  )
}
