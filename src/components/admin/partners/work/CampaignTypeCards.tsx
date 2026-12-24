// Cards of the admin campaigns page: a campaign (its look depends on the kind) and a "pitch an idea" offer.
import { CalendarClock, Gift, Package } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '../../../../lib/cn'
import { adminBatchPath, adminCampaignEditPath, adminCampaignPath } from '../../../../config/routes'
import type { BatchListItem, CampaignListItem } from '../../../../types/partnerWorkAdmin'
import { AdminButton } from '../../ui/AdminButton'
import { adminButtonClasses } from '../../ui/adminButtonStyles'
import { Pill } from '../hub/kit'
import { useWork } from './helpers'
import { BatchStatePill, CampaignStatePill } from './shared'

const DAY = 86_400_000

function Shell({ attention, children }: { attention: boolean; children: ReactNode }) {
  return (
    <article className={cn('flex min-w-0 flex-col gap-3 rounded-2xl border bg-card p-4', attention ? 'border-support-warning/50' : 'border-primary-text/10')}>
      {children}
    </article>
  )
}

function Bar({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs text-primary-text/65">{label}</span>
      <div className="h-1.5 overflow-hidden rounded-full bg-primary-text/10" aria-hidden>
        <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

function Thumbs({ items }: { items: { id: string; name: string; image?: string | null; n?: number }[] }) {
  if (items.length === 0) return null
  return (
    <ul className="flex flex-wrap items-center gap-2">
      {items.slice(0, 5).map((p) => (
        <li key={p.id} title={p.name} className="relative flex size-11 items-center justify-center overflow-hidden rounded-lg border border-primary-text/10 bg-surface-muted">
          {p.image ? <img src={p.image} alt={p.name} loading="lazy" className="size-full object-cover" /> : <Gift size={16} className="text-primary-text/40" aria-label={p.name} />}
          {(p.n ?? 1) > 1 && <span className="absolute bottom-0 end-0 rounded-ss bg-primary-text/70 px-1 text-[10px] leading-4 text-background">{p.n}</span>}
        </li>
      ))}
      {items.length > 5 && <li className="text-xs text-primary-text/55">+{items.length - 5}</li>}
    </ul>
  )
}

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

function When({ d }: { d: { text: string; late: boolean } | null }) {
  if (!d) return null
  return (
    <span className={cn('inline-flex items-center gap-1 text-xs', d.late ? 'font-medium text-support-warning' : 'text-primary-text/65')}>
      <CalendarClock size={13} aria-hidden /> {d.text}
    </span>
  )
}

export interface CampaignActions {
  busy: string | null
  canUpdate: boolean
  /** Without it, opening a campaign asks for the approval. */
  canApprove: boolean
  onOpen: (c: CampaignListItem) => void
  onReopen: (c: CampaignListItem) => void
  onClose: (c: CampaignListItem) => void
}

export function CampaignTypeCard({ c, now, actions }: { c: CampaignListItem; now: number; actions: CampaignActions }) {
  const { t, pick, money, num } = useWork()
  const deadline = useDeadline(now)
  const { busy, canUpdate } = actions
  const places = c.places ?? 0
  const tasks = c.tasks ?? { total: 0, done: 0 }
  const choosing = c.status === 'open' || c.status === 'closed'

  let need = ''
  if (c.kind === 'content' && c.need?.content) need = t('work.types.needContent', { types: c.need.content.types.map((x) => t(`work.contentType.${x}`)).join(' + '), n: num(c.need.content.count) })
  if (c.kind === 'sales' && c.need?.sales) need = t(`work.types.need_${c.need.sales.metric}`, { target: num(c.need.sales.target), days: num(c.need.sales.days) })
  if (c.kind === 'boost') need = t('work.types.needBoost', { n: num(c.boost?.extraRate ?? c.need?.boost?.extraRate ?? 0) })

  const gives = [
    ...(c.reward?.cash ? [money(c.reward.cash)] : []),
    ...(c.reward?.bundle ?? []).filter((b) => b.product).map((b) => `${b.qty > 1 ? `${num(b.qty)} × ` : ''}${pick(b.product.nameAr, b.product.nameEn)}`),
  ].join(' + ')

  const result = choosing ? deadline(c.resultAt, 'result') : null
  const waiting = (choosing && c.counts.undecided > 0 && c.status === 'closed') || Boolean(result?.late)
  const when = result?.late ? result : c.kind === 'boost' ? deadline(c.endsAt, 'end') : c.status === 'open' ? deadline(c.applyUntil, 'apply') : c.status === 'closed' ? result : null
  const thumbs = (c.kind === 'boost' ? (c.boost?.products ?? []).map((p) => ({ product: p, qty: 1 })) : c.reward?.bundle ?? [])
    .filter((b) => b.product)
    .map((b) => ({ id: b.product._id, name: pick(b.product.nameAr, b.product.nameEn), image: b.product.image, n: b.qty }))

  return (
    <Shell attention={waiting || c.status === 'review'}>
      <div className="flex items-start justify-between gap-2">
        <h3 className="min-w-0 text-base font-bold text-primary-text">{pick(c.titleAr, c.titleEn)}</h3>
        <CampaignStatePill status={c.status} />
      </div>
      <p className="text-lg font-bold leading-tight text-primary-text">{need}</p>
      {gives && <p className="text-sm text-primary-text/70">{t(c.kind === 'sales' ? 'work.types.givesOnReach' : 'work.types.gives', { what: gives })}</p>}
      <Thumbs items={thumbs} />
      {choosing && <Bar value={c.status === 'open' ? c.counts.applied : c.counts.accepted} max={places} label={t(c.status === 'open' ? 'work.card.applicants' : 'work.types.chosen', { n: num(c.status === 'open' ? c.counts.applied : c.counts.accepted), places: num(places) })} />}
      {(c.status === 'running' || c.status === 'done') && c.kind !== 'boost' && (
        <Bar value={tasks.done} max={tasks.total} label={t(c.kind === 'sales' ? 'work.types.reached' : 'work.types.delivered', { n: num(tasks.done), total: num(tasks.total) })} />
      )}
      {c.kind === 'boost' && c.boost?.budget != null && (
        <Bar value={c.boost.used ?? 0} max={c.boost.budget} label={t('work.types.budget', { used: money(c.boost.used ?? 0), budget: money(c.boost.budget) })} />
      )}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <When d={when} />
        {(c.held ?? 0) > 0 && (
          <span className="inline-flex items-center gap-1 text-xs text-primary-text/65"><Package size={13} aria-hidden /> {t('work.types.held', { n: num(c.held ?? 0) })}</span>
        )}
        {c.status === 'closed' && c.counts.undecided > 0 && <Pill tone="warning">{t('work.card.undecided', { n: num(c.counts.undecided) })}</Pill>}
      </div>
      <div className="mt-auto flex flex-wrap gap-2 pt-1">
        {c.status === 'draft' && canUpdate ? (
          <>
            <Link to={adminCampaignEditPath(c._id)} className={adminButtonClasses({ size: 'sm' })}>{t('work.card.continue')}</Link>
            <AdminButton size="sm" variant="secondary" loading={busy === `${c._id}:open`} onClick={() => actions.onOpen(c)}>{t(!actions.canApprove ? 'work.approval.ask' : c.kind === 'boost' ? 'work.card.startBoost' : 'work.card.open')}</AdminButton>
          </>
        ) : choosing && c.counts.applied > 0 ? (
          <Link to={adminCampaignPath(c._id)} className={adminButtonClasses({ size: 'sm' })}>{t(c.counts.undecided > 0 ? 'work.card.pick' : 'work.types.sendResults')}</Link>
        ) : (
          <Link to={adminCampaignPath(c._id)} className={adminButtonClasses({ size: 'sm', variant: 'secondary' })}>{t(choosing ? 'work.types.invite' : 'work.card.view')}</Link>
        )}
        {canUpdate && c.status === 'open' && <AdminButton size="sm" variant="ghost" onClick={() => actions.onClose(c)}>{t('work.card.close')}</AdminButton>}
        {canUpdate && c.status === 'closed' && (
          <AdminButton size="sm" variant="ghost" loading={busy === `${c._id}:reopen`} onClick={() => actions.onReopen(c)}>{t('work.card.reopen')}</AdminButton>
        )}
      </div>
    </Shell>
  )
}

export function PitchTypeCard({ b, now }: { b: BatchListItem; now: number }) {
  const { t, pick, num } = useWork()
  const deadline = useDeadline(now)
  const choosing = b.status === 'open' || b.status === 'closed'
  const result = choosing ? deadline(b.resultAt, 'result') : null
  const waiting = (b.status === 'closed' && b.counts.undecided > 0) || Boolean(result?.late)
  const when = result?.late ? result : b.status === 'open' ? deadline(b.closesAt, 'apply') : result
  return (
    <Shell attention={waiting}>
      <div className="flex items-start justify-between gap-2">
        <h3 className="min-w-0 text-base font-bold text-primary-text">{pick(b.titleAr, b.titleEn)}</h3>
        <BatchStatePill status={b.status} />
      </div>
      <Thumbs items={(b.products ?? []).map((p) => ({ id: p._id, name: pick(p.nameAr, p.nameEn), image: p.image, n: p.units }))} />
      <p className="text-sm text-primary-text/70">{t('work.types.ideas', { n: num(b.counts.requests), units: num(b.units) })}</p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <When d={when} />
        {b.status === 'closed' && b.counts.undecided > 0 && <Pill tone="warning">{t('work.card.undecided', { n: num(b.counts.undecided) })}</Pill>}
      </div>
      <div className="mt-auto flex flex-wrap gap-2 pt-1">
        <Link to={adminBatchPath(b._id)} className={adminButtonClasses({ size: 'sm', variant: choosing && b.counts.requests > 0 ? 'primary' : 'secondary' })}>
          {t(choosing && b.counts.requests > 0 ? 'work.pitch.pick' : 'work.card.view')}
        </Link>
      </div>
    </Shell>
  )
}
