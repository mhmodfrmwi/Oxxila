// The top of a campaign page: who it is, how far it got, what to do next, and its numbers.
import { Check, ChevronDown, Loader2, MoreHorizontal, type LucideIcon } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { cn } from '../../../../lib/cn'
import type { CampaignFull } from '../../../../types/partnerWorkAdmin'
import { focusRingClasses } from '../../../ui/interactionStyles'
import { AdminMenuItem } from '../../ui/adminMenu'
import { adminMenuPanelAnchorClass, useAdminMenuDismiss } from '../../ui/adminMenuStyles'
import { AdminButton } from '../../ui/AdminButton'
import { GlassCard } from '../../ui/GlassCard'
import { campaignSteps, currentStep, hasBundle, tasksOf, type StepKey } from './campaignProgress'
import { CAMPAIGN_TYPES } from './campaignTypes'
import { useWork } from './helpers'

/** Cover, else the product's picture, else the icon of its kind. */
export function CampaignThumb({ c }: { c: CampaignFull }) {
  const first = c.kind === 'boost' ? c.boost?.products?.[0] : c.reward?.bundle?.[0]?.product
  const image = c.coverImage || (first && typeof first !== 'string' ? first.image : null)
  const kind = CAMPAIGN_TYPES.find((x) => x.key === c.kind)!
  const Icon = kind.icon
  return (
    <span className={cn('flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl sm:size-[72px]', image ? 'border border-primary-text/10 bg-surface-muted' : kind.tile)}>
      {image ? <img src={image} alt="" className="size-full object-cover" /> : <Icon size={26} aria-hidden />}
    </span>
  )
}

export interface MoreAction {
  key: string
  label: string
  icon: LucideIcon
  danger?: boolean
  run: () => void
}

/** `plain` is the small dots of a card or a row; its label then names what it is about. */
export function MoreMenu({ items, label, busy, plain }: { items: MoreAction[]; label?: string; busy?: boolean; plain?: boolean }) {
  const { t } = useWork()
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  useAdminMenuDismiss(open, setOpen, root)
  const button = { 'aria-label': label ?? t('work.actions.more'), 'aria-haspopup': 'menu' as const, 'aria-expanded': open, disabled: busy, onClick: () => setOpen((v) => !v) }
  if (items.length === 0) return null
  return (
    <div ref={root} className={cn('relative', open ? 'z-30' : 'z-10')}>
      {plain ? (
        <button type="button" {...button} className={cn('flex size-9 items-center justify-center rounded-full text-primary-text/60 transition-colors hover:bg-primary-text/[0.08] hover:text-primary-text disabled:opacity-60', focusRingClasses)}>
          {busy ? <Loader2 size={17} className="animate-spin" aria-hidden /> : <MoreHorizontal size={18} aria-hidden />}
        </button>
      ) : (
        <AdminButton variant="secondary" {...button}>
          <MoreHorizontal size={18} aria-hidden />
        </AdminButton>
      )}
      {open && (
        <div role="menu" className={adminMenuPanelAnchorClass}>
          {items.map((a) => (
            <AdminMenuItem key={a.key} role="menuitem" icon={<a.icon size={16} aria-hidden />} variant={a.danger ? 'danger' : 'default'} onClick={() => { setOpen(false); a.run() }}>
              {a.label}
            </AdminMenuItem>
          ))}
        </div>
      )}
    </div>
  )
}

/** The path, then the next step under it: what is waiting, and one main button. */
export function CampaignPath({ c, title, text, actions }: { c: CampaignFull; title: string; text?: string; actions?: ReactNode }) {
  const { t, date, num } = useWork()
  const steps = campaignSteps(c)
  const at = currentStep(c)
  const x = tasksOf(c)
  const running = c.status === 'running'
  const note = (k: StepKey): string => {
    switch (k) {
      case 'apply': return date(c.applyUntil)
      case 'result': return date(c.resultAt)
      case 'ship': return running && x.total ? t('work.path.received', { n: num(x.received), total: num(x.total) }) : date(c.shipAt)
      case 'content': return running && x.total ? t('work.path.delivered', { n: num(x.done), total: num(x.total) }) : t('work.dates.contentValue', { n: c.content?.deliverDays ?? 14 })
      case 'selling': return running && x.total ? t('work.path.reached', { n: num(x.done), total: num(x.total) }) : t('work.dates.salesWindowValue', { n: c.sales?.days ?? 0 })
      case 'reward': return t(c.kind === 'content' ? 'work.dates.rewardContent' : 'work.dates.rewardSales')
      case 'start': return date(c.startsAt)
      case 'end': return date(c.endsAt)
    }
  }
  const tone = (i: number) => (i < at ? 'bg-support-success' : i === at ? 'bg-accent' : 'bg-primary-text/15')
  return (
    <GlassCard strong className="flex flex-col gap-4 rounded-[var(--admin-radius-2xl)]">
      {/* Phones: thin bars and the name of the current step. */}
      <div className="flex flex-col gap-2 sm:hidden">
        <div className="flex gap-1" aria-hidden>
          {steps.map((k, i) => <span key={k} className={cn('h-1.5 flex-1 rounded-full', tone(i))} />)}
        </div>
        {at >= 0 && at < steps.length ? (
          <p className="text-xs text-primary-text/70">{t('work.path.stepOf', { n: at + 1, total: steps.length, name: t(`work.path.${steps[at]!}`) })} · {note(steps[at]!)}</p>
        ) : null}
      </div>
      <ol className="hidden gap-2 sm:flex">
        {steps.map((k, i) => (
          <li key={k} aria-current={i === at ? 'step' : undefined} className="flex min-w-0 flex-1 flex-col gap-1.5">
            <span className={cn('h-1.5 rounded-full', tone(i))} aria-hidden />
            <span className={cn('flex items-center gap-1 text-sm', i === at ? 'font-bold text-accent' : 'font-medium text-primary-text')}>
              {i < at ? <Check size={14} aria-hidden className="shrink-0 text-support-success" /> : null}
              {t(`work.path.${k}`)}
            </span>
            <span className="text-xs text-primary-text/70">{note(k)}</span>
          </li>
        ))}
      </ol>
      <div className="flex flex-col gap-3 border-t border-primary-text/10 pt-4 sm:flex-row sm:items-center sm:justify-between" role="status">
        <div className="min-w-0">
          <p className="text-base font-bold text-primary-text">{title}</p>
          {text ? <p className="mt-0.5 text-sm text-primary-text/70">{text}</p> : null}
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap gap-2 max-sm:[&>*]:flex-1">{actions}</div> : null}
      </div>
    </GlassCard>
  )
}

export function CampaignNumbers({ c }: { c: CampaignFull }) {
  const { t, num, money } = useWork()
  const x = tasksOf(c)
  const tiles: [string, string][] = []
  if (c.kind === 'boost') {
    tiles.push([`+${c.boost?.extraRate ?? 0}%`, t('work.form.extraRate')], [num(c.boost?.products?.length ?? 0), t('work.boost.products')])
    if (c.boost?.used !== undefined) tiles.push([money(c.boost.used), t('work.boost.used')], [c.boost.budget != null ? money(c.boost.budget) : t('work.card.noBudget'), t('work.nums.budget')])
  } else if (c.status === 'running' || c.status === 'done') {
    tiles.push([`${num(x.total)} / ${num(c.places ?? 0)}`, t('work.nums.accepted')])
    if (hasBundle(c)) tiles.push([`${num(x.received)} / ${num(x.total)}`, t('work.nums.received')])
    tiles.push([`${num(x.done)} / ${num(x.total)}`, t(c.kind === 'content' ? 'work.nums.delivered' : 'work.nums.reached')])
    if (c.reward?.cash) tiles.push([money(c.reward.cash * x.total), t('work.nums.rewards')])
  } else {
    tiles.push([num(c.counts.applied), t('work.nums.applied')], [`${num(c.counts.accepted)} / ${num(c.places ?? 0)}`, t('work.nums.chosen')])
    if (hasBundle(c)) tiles.push([num(c.held ?? 0), t('work.nums.held')])
    if (c.cost?.max) tiles.push([money(c.cost.max), t('work.nums.max')])
  }
  if (c.kind !== 'boost' && c.budget) {
    const parts = [c.budget.cash != null ? money(c.budget.cash) : '', c.budget.units != null ? t('work.budget.pieces', { n: num(c.budget.units) }) : ''].filter(Boolean)
    tiles.push([parts.join(' + ') || t('work.budget.none'), t('work.nums.budget')])
  }
  return (
    <dl className={cn('grid grid-cols-2 gap-3', tiles.length > 4 ? 'lg:grid-cols-5' : tiles.length > 3 ? 'lg:grid-cols-4' : tiles.length === 3 && 'sm:grid-cols-3')}>
      {tiles.map(([value, label], i) => (
        <div key={label} className={cn('flex flex-col-reverse rounded-2xl border border-primary-text/10 bg-card px-4 py-3', tiles.length === 3 && i === 2 && 'col-span-2 sm:col-span-1')}>
          <dt className="text-xs text-primary-text/70">{label}</dt>
          <dd className="text-lg font-bold tabular-nums text-primary-text"><bdi dir={value.includes(' / ') ? 'ltr' : undefined}>{value}</bdi></dd>
        </div>
      ))}
    </dl>
  )
}

/** A card that opens on tap, for what is looked at now and then. */
export function FoldCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="group rounded-[var(--admin-radius-2xl)] border border-primary-text/10 bg-card">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-[inherit] px-5 py-4 text-sm font-bold text-primary-text focus-visible:outline-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown size={17} aria-hidden className="shrink-0 text-primary-text/60 transition-transform group-open:rotate-180" />
      </summary>
      <div className="px-5 pb-5">{children}</div>
    </details>
  )
}
