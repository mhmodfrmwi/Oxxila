// The PR products page: one section per place the units went to (campaigns, pitch an idea, gifts), and the store.
import { Package, Send, type LucideIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '../../../../lib/cn'
import type { ProductRef, StockGift, StockProduct, StockUseLine } from '../../../../types/partnerWorkAdmin'
import { AdminButton } from '../../ui/AdminButton'
import { PartnerLink, Pill, SectionCard } from '../hub/kit'
import { useWork } from './helpers'

/** Cards shown before "show all". */
const FIRST = 6

function Thumb({ src }: { src?: string | null }) {
  const [broken, setBroken] = useState(false)
  return src && !broken ? (
    <img src={src} alt="" loading="lazy" onError={() => setBroken(true)} className="size-10 shrink-0 rounded-lg bg-primary-text/[0.05] object-cover" />
  ) : (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-text/[0.06] text-primary-text/40" aria-hidden>
      <Package size={17} />
    </span>
  )
}

/** A titled section with its own totals; long lists start short. `all` shows every card (while searching). */
export function UseSection<T extends { _id: string; held: number; sent: number }>({ icon: Icon, tile, title, help, rows, all, empty, action, children }: {
  icon: LucideIcon
  tile: string
  title: string
  help: string
  rows: T[]
  all: boolean
  empty: string
  action?: ReactNode
  children: (row: T) => ReactNode
}) {
  const { t, num } = useWork()
  const [open, setOpen] = useState(false)
  const shown = all || open ? rows : rows.slice(0, FIRST)
  const held = rows.reduce((n, r) => n + r.held, 0)
  const sent = rows.reduce((n, r) => n + r.sent, 0)
  return (
    <SectionCard>
      <div className="flex flex-wrap items-center gap-3">
        <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-xl', tile)}><Icon size={20} aria-hidden /></span>
        <div className="min-w-0 flex-1 basis-52">
          <h2 className="text-base font-bold text-primary-text">
            {title} {rows.length > 0 && <span className="font-normal tabular-nums text-primary-text/55">({num(rows.length)})</span>}
          </h2>
          <p className="text-sm text-primary-text/65">{help}</p>
        </div>
        {rows.length > 0 && (
          <div className="flex flex-wrap gap-1.5 tabular-nums">
            <Pill tone={held > 0 ? 'warning' : 'neutral'}>{t('work.pr.heldN', { n: num(held) })}</Pill>
            <Pill tone={sent > 0 ? 'success' : 'neutral'}>{t('work.pr.sentN', { n: num(sent) })}</Pill>
          </div>
        )}
        {action}
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-primary-text/60">{empty}</p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{shown.map(children)}</div>
      )}
      {shown.length < rows.length && (
        <div><AdminButton variant="secondary" size="sm" onClick={() => setOpen(true)}>{t('work.pr.showAll', { n: num(rows.length) })}</AdminButton></div>
      )}
    </SectionCard>
  )
}

function Lines({ lines }: { lines: StockUseLine[] }) {
  const { t, pick, num } = useWork()
  return (
    <ul className="flex flex-col gap-2">
      {lines.map((l) => {
        const name = pick(l.product.nameAr, l.product.nameEn)
        return (
          <li key={l.product._id} className="flex min-w-0 items-center gap-2.5">
            <Thumb src={l.product.image} />
            <span dir="auto" title={name} className="line-clamp-2 min-w-0 flex-1 text-start text-sm leading-5 text-primary-text/85">{name}</span>
            <span dir="ltr" className="shrink-0 text-sm font-semibold tabular-nums text-primary-text">{t('work.pr.qty', { n: num(l.held + l.sent) })}</span>
          </li>
        )
      })}
    </ul>
  )
}

const cardClass = 'relative flex min-w-0 flex-col gap-3 rounded-2xl border border-primary-text/10 bg-card p-4'

/** A campaign or batch: its products, then how many were set aside for it, sent, and still to send. */
export function UseCard({ to, title, status, kind, row }: { to: string; title: string; status: ReactNode; kind?: string; row: { held: number; sent: number; lines: StockUseLine[] } }) {
  const { t, num } = useWork()
  const total = row.held + row.sent
  const facts = [
    { label: t('work.pr.total'), value: total, cls: 'text-primary-text' },
    { label: t('work.pr.out'), value: row.sent, cls: 'text-support-success' },
    { label: t('work.pr.left'), value: row.held, cls: row.held > 0 ? 'text-support-warning' : 'text-primary-text/55' },
  ]
  return (
    <article className={cn(cardClass, 'transition-colors focus-within:border-accent hover:border-accent/50')}>
      <div className="flex items-start justify-between gap-2">
        <h3 className="min-w-0 text-sm font-bold leading-6 text-primary-text">
          {/* The whole card is the link. */}
          <Link to={to} className="outline-none after:absolute after:inset-0 after:rounded-2xl">{title}</Link>
          {kind && <span className="block text-xs font-normal leading-4 text-primary-text/60">{kind}</span>}
        </h3>
        <span className="shrink-0">{status}</span>
      </div>
      <Lines lines={row.lines} />
      <div className="mt-auto flex flex-col gap-2 border-t border-primary-text/10 pt-3">
        <dl className="grid grid-cols-3 gap-2">
          {facts.map((f) => (
            <div key={f.label} className="min-w-0">
              <dt className="text-xs text-primary-text/60">{f.label}</dt>
              <dd className={cn('m-0 text-lg font-bold leading-6 tabular-nums', f.cls)}>{num(f.value)}</dd>
            </div>
          ))}
        </dl>
        <div className="h-1.5 overflow-hidden rounded-full bg-primary-text/10" aria-hidden>
          <div className="h-full rounded-full bg-support-success" style={{ width: `${total ? (row.sent / total) * 100 : 0}%` }} />
        </div>
      </div>
    </article>
  )
}

export function GiftCard({ gift: g }: { gift: StockGift }) {
  const { t, date } = useWork()
  const status = g.order?.status
  return (
    <article className={cardClass}>
      <div className="flex items-start justify-between gap-2">
        <h3 className="min-w-0 text-sm font-bold leading-6 text-primary-text">
          {g.partner._id ? <PartnerLink id={g.partner._id} name={g.partner.name} /> : '—'}
          <span className="block text-xs font-normal leading-4 text-primary-text/60">{t('work.pr.sentOn', { d: date(g.createdAt) })}</span>
        </h3>
        <span className="shrink-0">
          {g.receivedAt ? (
            <Pill tone="success">{t('work.pr.received', { d: date(g.receivedAt) })}</Pill>
          ) : g.needsAddress ? (
            <Pill tone="warning">{t('work.pr.needsAddress')}</Pill>
          ) : (
            <Pill tone="accent">{status ? t(`work.given.orderStatus.${status}`, { defaultValue: status }) : t('work.given.preparing')}</Pill>
          )}
        </span>
      </div>
      <Lines lines={g.lines} />
      {!g.receivedAt && g.order?.trackingNo && <p className="text-xs text-primary-text/60">{t('work.given.onTheWay', { no: g.order.trackingNo })}</p>}
    </article>
  )
}

/** The products partners get, with what the store still has of each. */
export function StoreList({ rows, onSend }: { rows: StockProduct[]; onSend?: (product: ProductRef) => void }) {
  const { t, pick, num } = useWork()
  return (
    <SectionCard>
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/12 text-sky-500"><Package size={20} aria-hidden /></span>
        <div className="min-w-0">
          <h2 className="text-base font-bold text-primary-text">{t('work.pr.products')} <span className="font-normal tabular-nums text-primary-text/55">({num(rows.length)})</span></h2>
          <p className="text-sm text-primary-text/65">{t('work.pr.productsHelp')}</p>
        </div>
      </div>
      <ul className="flex flex-col divide-y divide-primary-text/10">
        {rows.map((r) => {
          const name = pick(r.product.nameAr, r.product.nameEn)
          return (
            <li key={r.product._id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0">
              <div className="flex min-w-0 flex-1 basis-60 items-center gap-2.5">
                <Thumb src={r.product.image} />
                <span dir="auto" title={name} className="line-clamp-2 min-w-0 text-start text-sm font-medium leading-5 text-primary-text">{name}</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm tabular-nums text-primary-text/70">
                <span>{t('work.pr.heldN', { n: num(r.reserved) })}</span>
                <span>{t('work.pr.sentN', { n: num(r.sent) })}</span>
                <span className={cn('font-semibold', r.store > 0 ? 'text-support-success' : 'text-support-warning')}>{t('work.pr.inStore', { n: num(r.store) })}</span>
              </div>
              {onSend && r.store > 0 && (
                <AdminButton variant="secondary" size="sm" onClick={() => onSend({ ...r.product, prLeft: r.store })}>
                  <Send size={13} aria-hidden /> {t('work.pr.sendFrom')}
                </AdminButton>
              )}
            </li>
          )
        })}
      </ul>
    </SectionCard>
  )
}
