// Small shared pieces for the admin partners-hub pages (the partner section kit).
import { ArrowDownRight, ArrowUpRight, ChevronLeft, Loader2 } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import '../../../../styles/partnerAdmin.css'
import { GlassCard } from '../../ui/GlassCard'
import { DataTable as BaseDataTable, type DataTableColumn } from '../../ui/DataTable'
import { StatusBadge as BaseStatusBadge } from '../../ui/StatusBadge'
import { adminPartnerPath } from '../../../../config/routes'
import { usePT, useMoneyFmt } from './hooks'
import { cn } from '../../../../lib/cn'
import { useTranslation } from 'react-i18next'
import { focusRingClasses } from '../../../ui/interactionStyles'

/** Partner name that opens the partner page. */
export function PartnerLink({ id, name, className }: { id: string; name: string; className?: string }) {
  return (
    <Link
      to={adminPartnerPath(id)}
      onClick={(e) => e.stopPropagation()}
      className={cn('font-medium text-primary-text underline-offset-2 hover:text-accent hover:underline', focusRingClasses, className)}
    >
      {name}
    </Link>
  )
}

/** +22% / −5% pill. */
export function Delta({ percent, suffix }: { percent: number | null | undefined; suffix?: string }) {
  const { t } = usePT()
  if (percent === null || percent === undefined) return <span className="text-xs text-primary-text/70">{t('common.noCompare')}</span>
  const up = percent >= 0
  return (
    <span className={cn('inline-flex items-center gap-1 text-xs font-medium', up ? 'text-support-success' : 'text-support-error')}>
      {up ? <ArrowUpRight size={13} aria-hidden /> : <ArrowDownRight size={13} aria-hidden />}
      <span dir="ltr">{up ? '+' : ''}{Math.round(percent)}%</span>
      {suffix && <span className="font-normal text-primary-text/70">{suffix}</span>}
    </span>
  )
}

export function SectionCard({
  title,
  subtitle,
  actions,
  children,
  className,
}: {
  title?: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <GlassCard strong className={cn('flex flex-col gap-4 rounded-[var(--admin-radius-2xl)]', className)}>
      {(title || actions) && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <h2 className="text-base font-bold text-primary-text">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-primary-text/70">{subtitle}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </GlassCard>
  )
}

export function LoadingBlock({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center justify-center py-16 text-primary-text/70', className)} role="status">
      <Loader2 className="animate-spin" size={22} aria-hidden />
    </div>
  )
}

export function ErrorBlock({ onRetry }: { onRetry?: () => void }) {
  const { t } = usePT()
  return (
    <div className="flex flex-col items-center gap-3 py-12 text-center text-sm text-primary-text/60" role="alert">
      {t('common.loadFailed')}
      {onRetry && (
        <button type="button" onClick={onRetry} className={cn('rounded-lg px-3 py-1.5 text-accent hover:underline', focusRingClasses)}>
          {t('common.retry')}
        </button>
      )}
    </div>
  )
}

export type TileTone = 'accent' | 'warning' | 'success' | 'danger' | 'neutral'
const TILE: Record<TileTone, string> = {
  accent: 'bg-accent/12 text-accent',
  warning: 'bg-support-warning/12 text-support-warning',
  success: 'bg-support-success/10 text-support-success',
  danger: 'bg-support-error/10 text-support-error',
  neutral: 'bg-primary-text/[0.07] text-primary-text/70',
}
/** Coloured square behind an icon. */
export const IconTile = ({ tone = 'accent', children, className }: { tone?: TileTone; children: ReactNode; className?: string }) => (
  <span aria-hidden className={cn('flex size-9 shrink-0 items-center justify-center rounded-xl', TILE[tone], className)}>{children}</span>
)

/** Partners who post about us on their own get picked first for the next campaigns. */
export const OWN_POSTS_ACTIVE = 3

/** «5 بوستات من نفسه» for the last 90 days; from OWN_POSTS_ACTIVE up it gets the «متفاعل» badge. */
export function OwnPosts({ value, compact }: { value: number | null | undefined; compact?: boolean }) {
  const { t } = usePT()
  const n = value ?? 0
  if (n === 0) return <span className="text-xs text-primary-text/70">{t('ownPosts.none')}</span>
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5" title={t('ownPosts.hint')}>
      <span className="text-sm tabular-nums text-primary-text">{t(compact ? 'ownPosts.short' : 'ownPosts.count', { count: n })}</span>
      {n >= OWN_POSTS_ACTIVE ? <Pill tone="success">{t('ownPosts.active')}</Pill> : null}
    </span>
  )
}

/** «5 من 6» with a small bar: how many of the last tasks came on time. */
export function CommitmentBar({ value }: { value: { done: number; total: number } | null | undefined }) {
  const { t } = usePT()
  if (!value) return <span className="text-xs text-primary-text/70">{t('directory.noCommitment')}</span>
  const pct = (value.done / value.total) * 100
  return (
    <span className="flex w-24 flex-col gap-1">
      <span className="text-sm tabular-nums text-primary-text">{t('directory.commitmentOf', { done: value.done, total: value.total })}</span>
      <span className="h-1.5 overflow-hidden rounded-full bg-primary-text/[0.08]">
        <span className={cn('block h-full rounded-full', pct >= 80 ? 'bg-support-success' : pct >= 50 ? 'bg-support-warning' : 'bg-support-error')} style={{ width: `${pct}%` }} />
      </span>
    </span>
  )
}

/** Small label/value pair. */
export function Fact({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="text-xs text-primary-text/70">{label}</span>
      <span className="min-w-0 break-words text-sm font-medium text-primary-text">{children}</span>
    </div>
  )
}

/** A tag (level, kind, count): the same colours as StatusBadge, without the dot. */
export function Pill({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'accent' | 'warning' | 'danger' | 'success' }) {
  const cls = {
    neutral: 'bg-primary-text/[0.06] text-secondary-text ring-primary-text/10',
    accent: 'bg-accent/10 text-accent ring-accent/20',
    warning: 'bg-support-warning/12 text-support-warning ring-support-warning/25',
    danger: 'bg-support-error/10 text-support-error ring-support-error/20',
    success: 'bg-support-success/10 text-support-success ring-support-success/20',
  }[tone]
  return <span className={cn('inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium leading-none ring-1 ring-inset', cls)}>{children}</span>
}

/** Pill-style switch between a few options (period, template, ...). */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  disabled,
}: {
  value: T
  onChange: (v: T) => void
  options: readonly { value: T; label: ReactNode }[]
  label: string
  disabled?: boolean
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex w-fit rounded-xl border border-primary-text/10 bg-primary-text/[0.04] p-0.5">
      {options.map((o) => {
        const on = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={disabled}
            onClick={() => onChange(o.value)}
            className={cn(
              'h-8 whitespace-nowrap rounded-[10px] px-3 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
              focusRingClasses,
              on ? 'bg-accent text-on-emphasis shadow-sm' : 'text-primary-text/60 hover:text-primary-text',
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Page header, KPI cards, status badge, task rows, tables, daily bars */
/* ------------------------------------------------------------------ */

/** «برنامج الشركاء › الشركاء › اسم الصفحة». */
export function Crumbs({ title, crumbs }: { title: string; crumbs?: { label: string; to?: string }[] }) {
  const { t } = usePT()
  const trail = [{ label: t('common.crumbRoot') }, ...(crumbs ?? [])]
  return (
    <nav aria-label="breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-secondary-text">
      {trail.map((c, i) => (
        <span key={i} className="inline-flex items-center gap-1.5">
          {c.to ? <Link to={c.to} className={cn('hover:text-accent hover:underline', focusRingClasses)}>{c.label}</Link> : <span>{c.label}</span>}
          <ChevronLeft size={13} aria-hidden className="ltr:rotate-180" />
        </span>
      ))}
      <b className="font-medium text-primary-text" aria-current="page">{title}</b>
    </nav>
  )
}

/** Breadcrumb + title + subtitle + actions: the top of every partner admin page. */
export function AdminPageHeader({
  title,
  subtitle,
  actions,
  crumbs,
  className,
}: {
  title: string
  subtitle?: string
  actions?: ReactNode
  /** Steps between the section and the page title, e.g. [{ label: 'الشركاء', to: '/admin/partners/list' }]. */
  crumbs?: { label: string; to?: string }[]
  className?: string
}) {
  return (
    <header className={cn('flex w-full flex-col gap-2', className)}>
      <Crumbs title={title} crumbs={crumbs} />
      <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 shrink flex-col gap-[var(--admin-title-subtitle-gap)]">
          <h1 className="admin-page-title">{title}</h1>
          {subtitle && <p className="admin-page-subtitle">{subtitle}</p>}
        </div>
        {actions && <div className="flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto sm:justify-end">{actions}</div>}
      </div>
    </header>
  )
}

/**
 * Number card: small icon + label, big value, one note line.
 * `empty` shows one small grey sentence instead of a big "—" when there is nothing to show yet.
 */
export function KpiCard({
  label,
  icon,
  value,
  note,
  empty,
  className,
}: {
  label: ReactNode
  icon?: ReactNode
  value?: ReactNode
  note?: ReactNode
  empty?: ReactNode
  className?: string
}) {
  return (
    <GlassCard padding="none" strong className={cn('flex min-w-0 flex-col gap-1 p-4', className)}>
      <p className="flex items-center gap-2 text-sm text-secondary-text">
        {icon && <span aria-hidden className="flex shrink-0 text-accent">{icon}</span>}
        <span className="min-w-0 truncate">{label}</span>
      </p>
      {empty ? (
        <p className="pt-2 text-sm font-medium text-secondary-text" data-empty>{empty}</p>
      ) : (
        <>
          <p className="truncate text-2xl font-semibold leading-snug tabular-nums text-primary-text">{value}</p>
          {note && <p className="text-xs text-secondary-text">{note}</p>}
        </>
      )}
    </GlassCard>
  )
}

export type StatusTone = 'ok' | 'warn' | 'danger' | 'info' | 'neutral'
const STATUS_TONE = { ok: 'success', warn: 'warning', danger: 'danger', info: 'accent', neutral: 'neutral' } as const

/**
 * The one status pill of the partner section.
 * ok = delivered / available / accepted, warn = on the way / in review / waiting,
 * danger = cancelled / rejected / late, info = new / open, neutral = draft.
 */
export function StatusBadge({ tone = 'neutral', children, className }: { tone?: StatusTone; children: ReactNode; className?: string }) {
  return <BaseStatusBadge tone={STATUS_TONE[tone]} className={className}>{children}</BaseStatusBadge>
}

/** A row in a to-do list: icon, title, sub line, chevron. A link, never an input-looking box. */
export function TaskRow({
  to,
  icon,
  title,
  sub,
  late,
  onClick,
}: {
  to?: string
  icon: ReactNode
  title: ReactNode
  sub?: ReactNode
  /** The sub line is about something overdue: shown in the danger colour. */
  late?: boolean
  onClick?: () => void
}) {
  const body = (
    <>
      <IconTile tone="accent" className="size-8">{icon}</IconTile>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-semibold text-primary-text">{title}</span>
        {sub && <span className={cn('text-xs', late ? 'font-medium text-support-error' : 'text-secondary-text')}>{sub}</span>}
      </span>
      <ChevronLeft size={16} aria-hidden className="shrink-0 text-secondary-text ltr:rotate-180" />
    </>
  )
  const cls = cn('flex w-full items-center gap-3 rounded-lg px-1 py-2.5 text-start transition-colors hover:bg-primary-text/[0.04]', focusRingClasses)
  return to ? (
    <Link to={to} className={cls}>{body}</Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>{body}</button>
  )
}

/** Rows kept in a list that is divided by thin lines (use around TaskRow). */
export function TaskList({ children }: { children: ReactNode }) {
  return <div className="flex flex-col divide-y divide-primary-text/[0.07]">{children}</div>
}

/**
 * The partner admin table: the admin DataTable plus client-side paging (10 per page) and a "1–10 من 30" counter.
 * Pass `pagination` (or `pageSize={0}`) when the page already pages on the server.
 */
export function DataTable<T>({
  rows,
  pageSize = 10,
  flat = false,
  className,
  pagination,
  ...rest
}: Omit<React.ComponentProps<typeof BaseDataTable<T>>, 'rows' | 'footer'> & {
  rows: readonly T[]
  pageSize?: number
  /** Drop the card frame when the table already sits inside a SectionCard. */
  flat?: boolean
}) {
  const { t } = usePT()
  const [page, setPage] = useState(1)
  const total = rows.length
  const client = pageSize > 0 && pagination === undefined
  const pages = client ? Math.max(1, Math.ceil(total / pageSize)) : 1
  const current = Math.min(page, pages)
  useEffect(() => {
    if (page > pages) setPage(pages)
  }, [page, pages])
  const from = (current - 1) * pageSize
  const slice = client ? rows.slice(from, from + pageSize) : rows
  const fmt = new Intl.NumberFormat('en-US')
  return (
    <BaseDataTable<T>
      {...rest}
      className={cn(flat && 'pa-flat', className)}
      rows={slice}
      pagination={
        pagination ?? (client && total > pageSize
          ? {
              page: current,
              totalPages: pages,
              onPageChange: setPage,
              summary: t('common.range', { from: fmt.format(from + 1), to: fmt.format(from + slice.length), total: fmt.format(total) }),
            }
          : undefined)
      }
    />
  )
}

export interface BarPoint {
  /** Anything `new Date()` understands (a day). */
  date: string
  value: number
}

/**
 * Daily sales as honest bars: one colour, a zero day is an empty slot, the highest day is labelled in clear space above it.
 */
export function DailyBars({ points, unit, format }: { points: BarPoint[]; unit?: string; format?: (n: number) => string }) {
  const { i18n } = useTranslation()
  const moneyFmt = useMoneyFmt()
  const money = format ?? moneyFmt
  const loc = i18n.language === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB'
  const day = (iso: string) => new Date(iso).toLocaleDateString(loc, { day: 'numeric', month: 'short', timeZone: 'Africa/Cairo' })
  const max = Math.max(0, ...points.map((p) => p.value))
  const peak = max > 0 ? points.findIndex((p) => p.value === max) : -1
  const mid = Math.floor((points.length - 1) / 2)
  return (
    <div>
      <div className="pa-bars" role="img" aria-label={points.map((p) => `${day(p.date)} ${money(p.value)}`).join(', ')} style={{ marginTop: 22 }}>
        {points.map((p, i) => (
          <i
            key={p.date}
            className={p.value > 0 ? undefined : 'pa-zero'}
            style={p.value > 0 ? { height: `${Math.max(2, (p.value / max) * 100)}%` } : { height: '2px' }}
            title={`${day(p.date)}${unit ? ` · ${unit}` : ''} · ${money(p.value)}`}
          >
            {i === peak && <b className="pa-peak">{money(p.value)}</b>}
          </i>
        ))}
      </div>
      {points.length > 1 && (
        <div className="flex justify-between pt-1.5 text-xs text-secondary-text" aria-hidden>
          <span>{day(points[0].date)}</span>
          {points.length > 4 && <span>{day(points[mid].date)}</span>}
          <span>{day(points[points.length - 1].date)}</span>
        </div>
      )}
    </div>
  )
}

/** A card with a title and the daily bars inside. */
export function ChartCard({ title, subtitle, points, empty }: { title: ReactNode; subtitle?: ReactNode; points: BarPoint[]; empty: ReactNode }) {
  return (
    <SectionCard title={title} subtitle={subtitle}>
      {points.some((p) => p.value > 0) ? <DailyBars points={points} /> : <p className="rounded-xl bg-primary-text/[0.04] px-4 py-6 text-center text-sm text-secondary-text">{empty}</p>}
    </SectionCard>
  )
}

export type { DataTableColumn }
