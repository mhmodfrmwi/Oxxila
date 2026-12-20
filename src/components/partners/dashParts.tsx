// Pieces the dashboard pages share: the stat card, the month chart, the level ring, the withdraw wording.
import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { cn } from '../../lib/cn'
import type { OrderState } from '../../types/partnerDash'
import { monthLabel, num } from '../../utils/partnerDash'
import { Tag } from './ui'

export function Stat({ label, value, note, className }: { label: string; value: ReactNode; note?: ReactNode; className?: string }) {
  return (
    <section className={cn('pp-card', className)}>
      <div className="pp-m pp-s">{label}</div>
      <div className="pp-num">{value}</div>
      {note ? <div className="pp-m text-xs">{note}</div> : null}
    </section>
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
  const top = Math.max(goal ?? 0, ...months.map((m) => m.sales), 1) * 1.1
  const H = 150
  const summary = months.map((m) => `${monthLabel(m.month, i18n.language)} ${num(m.sales)}`).join(t('listSep'))
  return (
    <div role="img" aria-label={summary} className="relative pt-5">
      <div className="relative flex items-end gap-2.5 border-b border-[#e2dbf8] lg:gap-6" style={{ height: H }}>
        {goal ? (
          <div className="absolute inset-x-0 border-t-[1.5px] border-dashed border-[#a796ff]" style={{ bottom: Math.round((goal / top) * H) }}>
            <span className="absolute end-0 bottom-0.5 bg-white ps-1 text-xs font-semibold text-[#4b36c6]">{goalLabel}</span>
          </div>
        ) : null}
        {months.map((m, i) => {
          const last = i === months.length - 1
          return (
            <div key={m.month} className="relative flex flex-1 flex-col items-center">
              <b className={cn('mb-[3px] bg-white px-[3px] text-[12.5px] font-semibold', last ? 'text-[#4b36c6]' : 'text-[#6d688f]')} dir="ltr">{num(m.sales)}</b>
              <div className={cn('w-full max-w-[54px] rounded-t-lg', last ? 'bg-[#6c55f2]' : 'bg-[#d9cffd]')} style={{ height: Math.max(3, Math.round((m.sales / top) * H)) }} />
            </div>
          )
        })}
      </div>
      <div className="flex gap-2.5 pt-[7px] lg:gap-6">
        {months.map((m, i) => (
          <span key={m.month} className={cn('flex-1 text-center text-xs', i === months.length - 1 ? 'font-semibold' : 'pp-m')}>{monthLabel(m.month, i18n.language)}</span>
        ))}
      </div>
    </div>
  )
}

/** The round progress with the commission inside. */
export function Ring({ percent, children, size = 78 }: { percent: number; children: ReactNode; size?: number }) {
  const r = (size - 10) / 2
  const c = 2 * Math.PI * r
  const value = Math.max(0, Math.min(100, percent))
  return (
    <span className="relative inline-flex flex-none items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90 rtl:rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#ece7ff" strokeWidth={9} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#6c55f2" strokeWidth={9} strokeLinecap="round" strokeDasharray={`${(c * value) / 100} ${c}`} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[17px] font-semibold" dir="ltr">{children}</span>
    </span>
  )
}

