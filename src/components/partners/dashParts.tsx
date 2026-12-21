// Pieces the dashboard pages share: the stat card, the month chart, the tier icon, the panel.
import { ChevronLeft, Gem, Medal, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { cn } from '../../lib/cn'
import type { OrderState } from '../../types/partnerDash'
import { monthLabel, num } from '../../utils/partnerDash'
import { Tag } from './ui'

/** One of the old subject tones; they all draw in the brand colour now, kept so existing callers keep compiling. */
export type Tone = 't-v' | 't-ok' | 't-wa' | 't-ro' | 't-gr'

/** A number with its label: a plain card, the icon (if any) on a neutral tile. */
export function Stat({ label, value, note, icon: Icon, className }: { label: string; value: ReactNode; note?: ReactNode; icon?: LucideIcon; className?: string }) {
  return (
    <section className={cn('pp-card', Icon && 'flex items-center gap-3 max-lg:items-start max-lg:flex-col max-lg:gap-2', className)}>
      {Icon ? <span className="pp-ti"><Icon size={19} strokeWidth={1.8} aria-hidden /></span> : null}
      <div className="min-w-0">
        <div className="pp-m pp-s">{label}</div>
        <div className="pp-num">{value}</div>
        {note ? <div className="pp-m pp-s">{note}</div> : null}
      </div>
    </section>
  )
}

/** Each level's metal: bronze, silver, gold, diamond. Unknown keys take the colour of their place. */
const TIER_COLORS: Record<string, string> = { basic: '#b07a4a', bronze: '#b07a4a', silver: '#8c8c9a', gold: '#d4a017', diamond: '#38bdf8' }
const BY_PLACE = ['#b07a4a', '#8c8c9a', '#d4a017', '#38bdf8']

function tierColor(key: string | undefined | null, index = 0) {
  return (key && TIER_COLORS[key]) || BY_PLACE[Math.min(Math.max(index, 0), BY_PLACE.length - 1)]
}

/** The level's medal (a gem for diamond), in its metal colour on a soft disc. */
export function TierIcon({ tierKey, index = 0, size = 40, plain, className }: { tierKey?: string | null; index?: number; size?: number; plain?: boolean; className?: string }) {
  const color = tierColor(tierKey, index)
  const Icon = tierKey === 'diamond' || (!tierKey && index >= 3) ? Gem : Medal
  const glyph = <Icon size={plain ? size : Math.round(size * 0.55)} strokeWidth={1.9} aria-hidden style={{ color }} />
  if (plain) return <span className={cn('inline-flex flex-none', className)}>{glyph}</span>
  return (
    <span className={cn('inline-flex flex-none items-center justify-center rounded-full', className)} style={{ width: size, height: size, background: `color-mix(in srgb, ${color} 16%, var(--pp-card))` }}>
      {glyph}
    </span>
  )
}

/** A card with a title on one side and a link or a count on the other. */
export function Panel({ title, side, children, flat, className }: { title: string; side?: ReactNode; children: ReactNode; flat?: boolean; className?: string }) {
  return (
    <section className={cn('pp-card', flat && 'flat', className)}>
      <div className={cn('flex flex-wrap items-center justify-between gap-2.5', flat ? 'px-4 pt-3.5 pb-1 lg:px-5 lg:pt-4 lg:pb-3' : 'mb-3')}>
        <h2 className="pp-h2">{title}</h2>
        {side}
      </div>
      {children}
    </section>
  )
}

export function MoreLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="pp-uline">{children}<ChevronLeft size={15} strokeWidth={2.2} aria-hidden className="ltr:-scale-x-100" /></Link>
  )
}

export function OrderStateTag({ state }: { state: OrderState }) {
  const { t } = useTranslation('hub')
  return <Tag tone={state === 'available' ? 'ok' : state === 'cancelled' ? 'gr' : undefined}>{t(`pMoney.state.${state}`)}</Tag>
}

/** Five months of delivered sales; the dashed line is the next level's number. */
export function MonthChart({ months, goal, goalLabel }: { months: { month: string; sales: number }[]; goal?: number | null; goalLabel?: string }) {
  const { t, i18n } = useTranslation('hub')
  const top = Math.max(goal ?? 0, ...months.map((m) => m.sales), 1) * 1.18
  const H = 168
  const summary = months.map((m) => `${monthLabel(m.month, i18n.language)} ${num(m.sales)}`).join(t('listSep'))
  return (
    <div role="img" aria-label={summary} className="relative pt-1">
      <div className="mb-3 flex h-4 items-center justify-end gap-2 text-[13px] font-semibold text-[var(--pp-link)]">
        {goal ? <><span className="w-6 border-t-[1.5px] border-dashed border-[var(--pp-link)]" aria-hidden />{goalLabel}</> : null}
      </div>
      <div className="relative flex items-end gap-2.5 border-b border-[var(--pp-edge)] lg:gap-6" style={{ height: H }}>
        {goal ? (
          <div className="absolute inset-x-0 border-t-[1.5px] border-dashed border-[var(--pp-dash)]" style={{ bottom: Math.round((goal / top) * H) }}>
          </div>
        ) : null}
        {months.map((m, i) => {
          const last = i === months.length - 1
          return (
            <div key={m.month} className="relative flex flex-1 flex-col items-center">
              <b className={cn('mb-[3px] bg-[var(--pp-card)] px-[3px] text-[13px] font-semibold', last ? 'text-[var(--pp-link)]' : 'text-[var(--pp-mute)]')} dir="ltr">{num(m.sales)}</b>
              <div className={cn('w-full max-w-[56px] rounded-t-[var(--pp-r1)]', last ? 'bg-[var(--pp-brand)]' : 'bg-[var(--pp-tint2)]')} style={{ height: Math.max(3, Math.round((m.sales / top) * H)) }} />
            </div>
          )
        })}
      </div>
      <div className="flex gap-2.5 pt-[7px] lg:gap-6">
        {months.map((m, i) => (
          <span key={m.month} className={cn('flex-1 text-center text-[13px]', i === months.length - 1 ? 'font-semibold' : 'pp-m')}>{monthLabel(m.month, i18n.language)}</span>
        ))}
      </div>
    </div>
  )
}
