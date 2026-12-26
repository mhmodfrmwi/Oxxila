// Shared pieces for the admin phase-4 pages (campaigns, PR batches, stock).
import { Gift } from 'lucide-react'
import { type ReactNode } from 'react'
import { cn } from '../../../../lib/cn'
import type { BatchStatus, CampaignCard, CampaignStatus } from '../../../../types/partnerWorkAdmin'
import { AdminButton } from '../../ui/AdminButton'
import { Dialog } from '../../ui/Dialog'
import { usePT } from '../hub/hooks'
import { Pill, StatusBadge, type StatusTone } from '../hub/kit'
import { useWork } from './helpers'

const CAMPAIGN_TONE: Record<CampaignStatus, StatusTone> = {
  draft: 'neutral',
  review: 'warn',
  scheduled: 'info',
  open: 'info',
  closed: 'warn',
  running: 'info',
  done: 'ok',
  cancelled: 'danger',
}

export function CampaignStatePill({ status }: { status: CampaignStatus }) {
  const { t } = usePT()
  return <StatusBadge tone={CAMPAIGN_TONE[status]}>{t(`work.campaignState.${status}`)}</StatusBadge>
}

const BATCH_TONE: Record<BatchStatus, StatusTone> = { draft: 'neutral', open: 'info', closed: 'warn', sent: 'warn', done: 'ok' }

export function BatchStatePill({ status }: { status: BatchStatus }) {
  const { t } = usePT()
  return <StatusBadge tone={BATCH_TONE[status]}>{t(`work.batchState.${status}`)}</StatusBadge>
}

/** Row of "label · value" facts used for the dates strip. */
export function DatesStrip({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-2xl border border-primary-text/10 bg-primary-text/[0.025] p-4 sm:grid-cols-3 lg:grid-cols-5">
      {items.map((i) => (
        <div key={i.label} className="min-w-0">
          <dt className="text-xs text-primary-text/50">{i.label}</dt>
          <dd className="mt-0.5 text-sm font-medium text-primary-text">{i.value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** The coloured band that tells the admin where a campaign/batch stands. */
export function StateStrip({
  tone,
  title,
  text,
  actions,
}: {
  tone: 'success' | 'warning' | 'accent' | 'neutral'
  title: string
  text: ReactNode
  actions?: ReactNode
}) {
  const cls = {
    success: 'border-support-success/30 bg-support-success/[0.07]',
    warning: 'border-support-warning/35 bg-support-warning/[0.08]',
    accent: 'border-accent/30 bg-accent/[0.07]',
    neutral: 'border-primary-text/10 bg-primary-text/[0.04]',
  }[tone]
  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3.5', cls)} role="status">
      <div className="min-w-0">
        <p className="text-sm font-bold text-primary-text">{title}</p>
        <p className="mt-0.5 text-sm text-primary-text/70">{text}</p>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

/** "Are you sure" dialog with a body and two buttons. */
export function ConfirmDialog({
  open,
  title,
  lines,
  confirmLabel,
  cancelLabel,
  danger,
  busy,
  onConfirm,
  onClose,
}: {
  open: boolean
  title: string
  lines: string[]
  confirmLabel: string
  cancelLabel: string
  danger?: boolean
  busy?: boolean
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      title={title}
      footer={
        <>
          <AdminButton variant="secondary" onClick={onClose}>{cancelLabel}</AdminButton>
          <AdminButton variant={danger ? 'danger' : 'primary'} loading={busy} onClick={onConfirm}>{confirmLabel}</AdminButton>
        </>
      }
    >
      <div className="flex flex-col gap-1.5 text-sm text-primary-text/75">
        {lines.map((l) => (
          <p key={l}>{l}</p>
        ))}
      </div>
    </Dialog>
  )
}

export function ProductThumb({ src }: { src?: string | null }) {
  return (
    <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-primary-text/10 bg-surface-muted">
      {src ? <img src={src} alt="" loading="lazy" className="size-full object-cover" /> : <Gift size={17} aria-hidden className="text-primary-text/50" />}
    </span>
  )
}

/** Live line under a product: what opening will hold from the store, or how much is missing. */
export function StockLine({ units, store }: { units: number; store: number }) {
  const { t, num } = useWork()
  const short = units > store
  return (
    <p className={cn('rounded-lg px-3 py-2 text-xs', short ? 'bg-support-error/10 text-support-error' : 'bg-support-success/10 text-support-success')}>
      {short
        ? t('work.product.short', { n: num(units - store), store: num(store) })
        : t('work.product.hold', { units: num(units), store: num(store), rest: num(store - units) })}
    </p>
  )
}

/** The card the partner sees, drawn the way the admin tokens allow. */
export function PartnerCardPreview({ card, className }: { card: CampaignCard; className?: string }) {
  const { t, pick, money, date } = useWork()
  const chip = card.state === 'open' ? t('work.preview.open') : card.state === 'closed' ? t('work.preview.closed') : t('work.preview.running')
  const cash = card.reward?.cash
  const bundle = card.reward?.bundle ?? []
  return (
    <div className={cn('flex flex-col gap-3 rounded-2xl border border-primary-text/10 bg-card p-4', className)}>
      {card.coverImage ? <img src={card.coverImage} alt="" className="h-28 w-full rounded-xl object-cover" /> : null}
      <div className="flex flex-wrap items-center gap-2">
        <Pill tone={card.state === 'closed' ? 'warning' : 'success'}>{chip}</Pill>
        {card.daysLeft != null && card.state === 'open' && <span className="text-xs text-primary-text/55">{t('work.preview.daysLeft', { n: card.daysLeft })}</span>}
      </div>
      <div>
        <p className="text-base font-bold text-primary-text">{pick(card.titleAr, card.titleEn) || t('work.preview.noTitle')}</p>
        {(card.descAr || card.descEn) && <p className="mt-1 text-sm leading-6 text-primary-text/70">{pick(card.descAr, card.descEn)}</p>}
      </div>
      {card.boost ? (
        <p className="text-sm text-primary-text">{t('work.preview.boost', { n: card.boost.extraRate })} · {card.boost.products.map((p) => p.name).join('، ')}</p>
      ) : (
        <ul className="flex flex-col gap-1 text-sm text-primary-text/80">
          {cash ? <li>{t('work.preview.cash', { v: money(cash) })}</li> : null}
          {bundle.map((b) => (
            <li key={b.name}>{b.qty > 1 ? `${b.qty} × ` : ''}{b.name}</li>
          ))}
          {card.reward?.productChoice ? <li>{t('work.preview.productChoice', { n: card.reward.productChoice })}</li> : null}
        </ul>
      )}
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-primary-text/55">
        {card.places ? <span>{t('work.preview.places', { n: card.places })}</span> : null}
        {card.applyUntil ? <span>{t('work.preview.until', { d: date(card.applyUntil) })}</span> : null}
        {card.resultAt ? <span>{t('work.preview.result', { d: date(card.resultAt) })}</span> : null}
      </div>
      <span className="inline-flex h-9 items-center justify-center rounded-xl bg-accent text-sm font-medium text-on-emphasis">{t(card.type === 'batch' ? 'work.preview.ctaBatch' : card.kind === 'boost' ? 'work.preview.ctaBoost' : 'work.preview.cta')}</span>
    </div>
  )
}

/** "4/5" coloured by how much was delivered on time; "—" when the partner has no finished task yet. */
export function CommitmentText({ value }: { value?: { done: number; total: number } | null }) {
  if (!value || !value.total) return <span className="text-primary-text/40">—</span>
  const ratio = value.done / value.total
  return (
    <span dir="ltr" className={cn('font-semibold', ratio >= 0.8 ? 'text-support-success' : ratio >= 0.5 ? 'text-support-warning' : 'text-support-error')}>
      {value.done}/{value.total}
    </span>
  )
}
