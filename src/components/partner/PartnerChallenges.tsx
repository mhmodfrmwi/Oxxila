// src/components/partner/PartnerChallenges.tsx
//
// "Your challenges": the daily challenge as a featured card (ring, order steps, prize medal,
// countdown), every other challenge as a colour-coded card, ladders as a stepper.
import {
  CalendarDays,
  CalendarRange,
  Check,
  Clock,
  Crown,
  Flame,
  Gift,
  ShoppingBag,
  Sun,
  TrendingUp,
  UserPlus,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useId, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../lib/cn'
import type { ChallengeLevel, ChallengeProgress } from '../../types/partner'
import { formatMoney } from '../../utils/formatProductPrice'

// One strong colour per challenge type. Its tint is mixed with the card colour, so the same
// card reads in the light and dark themes.
const HUE: Record<string, string> = {
  day: '#7b65fb',
  week: '#3b6ef5',
  newCustomers: '#0f9b8e',
  month: '#7b65fb',
  exclusive: '#d08300',
}

function hueFor(c: ChallengeProgress) {
  if (c.exclusive) return HUE.exclusive
  if (c.metric === 'newCustomers') return HUE.newCustomers
  return HUE[c.period] ?? HUE.month
}

/** CSS vars for a card: --h (strong colour) and --t (its tint on the current card colour). */
function hueStyle(h: string): CSSProperties {
  return { '--h': h, '--t': `color-mix(in srgb, ${h} 16%, var(--card-background))` } as CSSProperties
}

/** Gold prize pill / text that keep contrast in both themes. */
// Text mixed with the theme's text colour: dark gold on light cards, light gold on dark ones.
const GOLD_TEXT = 'text-[color-mix(in_srgb,#d08300_62%,var(--primary-text))]'
const GOLD_PILL = `bg-[color-mix(in_srgb,#f3b33d_20%,var(--card-background))] ${GOLD_TEXT}`

const ICONS: Record<string, LucideIcon> = {
  exclusive: Crown,
  ladder: TrendingUp,
  newCustomers: UserPlus,
  day: Sun,
  week: CalendarDays,
  other: CalendarRange,
}

function iconKey(c: ChallengeProgress) {
  if (c.exclusive) return 'exclusive'
  if (c.levels.length > 1) return 'ladder'
  if (c.metric === 'newCustomers') return 'newCustomers'
  if (c.period === 'day' || c.period === 'week') return c.period
  return 'other'
}

/** "HH:MM:SS" until `end`, ticking every second. */
function useCountdown(end: string | undefined) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!end) return
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [end])
  if (!end) return ''
  const s = Math.max(0, Math.floor((new Date(end).getTime() - now) / 1000))
  return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((x) => String(x).padStart(2, '0')).join(':')
}

function usePrize() {
  const { t, i18n } = useTranslation('partner')
  const locale = i18n.language
  return {
    /** "+75 ج.م", "+5% عمولة", "+300 نقطة" */
    label: (lv: Pick<ChallengeLevel, 'rewardType' | 'value'>) =>
      lv.rewardType === 'cash'
        ? `+${formatMoney(lv.value, locale)}`
        : lv.rewardType === 'boost'
          ? t('challenges.prize.boost', { value: lv.value })
          : t('challenges.prize.points', { value: lv.value.toLocaleString('en-US') }),
    /** Medal: big number + small unit. */
    medal: (lv: Pick<ChallengeLevel, 'rewardType' | 'value'>) =>
      lv.rewardType === 'cash'
        ? { big: `+${lv.value.toLocaleString('en-US')}`, small: t('challenges.unit.egp') }
        : lv.rewardType === 'boost'
          ? { big: `+${lv.value}%`, small: t('challenges.unit.commission') }
          : { big: `+${lv.value.toLocaleString('en-US')}`, small: t('challenges.unit.points') },
  }
}

function useTimeLeft() {
  const { t, i18n } = useTranslation('partner')
  const [now] = useState(() => Date.now())
  return (c: ChallengeProgress) => {
    if (c.upcoming) {
      return t('challenges.startsOn', {
        date: new Date(c.startsAt).toLocaleDateString(i18n.language, { day: 'numeric', month: 'long' }),
      })
    }
    const ms = new Date(c.endsAt).getTime() - now
    const days = Math.ceil(ms / 86_400_000)
    if (days <= 1) return t('challenges.endsToday')
    return t('challenges.daysLeft', { count: days })
  }
}

function unitFor(c: ChallengeProgress, t: (k: string) => string) {
  return c.metric === 'newCustomers' ? t('challenges.metric.newCustomers') : c.metric === 'sales' ? t('challenges.metric.sales') : t('challenges.metric.orders')
}

function AwardPill({ level, className }: { level: ChallengeLevel; className?: string }) {
  const { t } = useTranslation('partner')
  const prize = usePrize()
  const status = level.award?.status
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[13px] font-bold',
        status === 'confirmed'
          ? 'bg-support-success/12 text-support-success'
          : status === 'pending'
            ? cn(GOLD_PILL, 'ring-1 ring-[#f3b33d]/50')
            : GOLD_PILL,
        className,
      )}
    >
      {status === 'confirmed' ? <Check size={14} aria-hidden /> : <Gift size={14} aria-hidden />}
      {prize.label(level)}
      {status === 'pending' && <span className="font-medium">· {t('challenges.award.pending')}</span>}
    </span>
  )
}

export function TodayCard({ c }: { c: ChallengeProgress }) {
  const { t, i18n } = useTranslation('partner')
  const isAr = i18n.language.startsWith('ar')
  const gradId = useId().replace(/:/g, '')
  const level = c.levels[0]
  const goal = level.target
  const count = Math.min(c.progress, goal)
  const done = c.progress >= goal
  const left = goal - c.progress
  const clock = useCountdown(c.endsAt)
  const prize = usePrize()
  const medal = prize.medal(level)
  const steps = c.metric !== 'sales' && goal <= 8
  return (
    <div className="relative mt-5 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 overflow-hidden rounded-[22px] border border-[color-mix(in_srgb,var(--accent)_25%,var(--border-subtle))] bg-[linear-gradient(135deg,color-mix(in_srgb,var(--accent)_18%,var(--card-background)),color-mix(in_srgb,var(--accent)_6%,var(--card-background))_55%,var(--card-background))] p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-6 sm:p-5">
      <span aria-hidden className="pointer-events-none absolute -end-16 -top-16 size-44 rounded-full bg-[radial-gradient(circle,rgb(123_101_251/0.13),transparent_70%)]" />
      <div className="relative size-[84px] shrink-0 sm:size-[104px]" role="img" aria-label={t('challenges.today.progressAria', { count, goal })}>
        <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#a48cff" />
              <stop offset="1" stopColor="#7b65fb" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="42" fill="none" style={{ stroke: 'color-mix(in srgb, var(--accent) 20%, var(--card-background))' }} strokeWidth="9" />
          <circle
            cx="50"
            cy="50"
            r="42"
            fill="none"
            stroke={done ? '#3fbf86' : `url(#${gradId})`}
            strokeWidth="9"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray={`${(count / goal) * 100} 100`}
            className="transition-[stroke-dasharray] duration-700 motion-reduce:transition-none"
          />
        </svg>
        <span className="absolute inset-0 flex flex-col items-center justify-center leading-tight">
          <b className="text-2xl font-extrabold tabular-nums text-primary-text sm:text-3xl" dir="ltr">
            {c.metric === 'sales' ? Math.round((count / goal) * 100) + '%' : count}
          </b>
          <span className="text-[11px] text-secondary-text sm:text-xs">
            {c.metric === 'sales' ? t('challenges.today.ofTarget') : t('challenges.today.of', { goal })}
          </span>
        </span>
      </div>

      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-card px-2.5 py-0.5 text-xs font-semibold text-accent">
            <Sun size={14} aria-hidden />
            {t('challenges.today.tag')}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-card px-2.5 py-0.5 text-xs text-secondary-text">
            <Clock size={14} aria-hidden />
            {t('challenges.today.endsIn')}
            <b className="font-semibold tabular-nums text-primary-text" dir="ltr">
              {clock}
            </b>
          </span>
        </div>
        <h3 className="mt-2 text-lg font-bold text-primary-text sm:text-xl">
          {done
            ? t('challenges.today.done')
            : c.metric === 'sales'
              ? t('challenges.today.leftSales', { amount: formatMoney(left, i18n.language), prize: prize.label(level) })
              : t('challenges.today.left', { count: left, prize: prize.label(level) })}
        </h3>
        <p className="mt-0.5 truncate text-xs text-secondary-text">{isAr ? c.nameAr : c.nameEn}</p>
        {steps && (
          <div className="mt-3 flex flex-wrap gap-2">
            {Array.from({ length: goal }, (_, i) => (
              <span
                key={i}
                className={cn(
                  'inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[13px]',
                  i < c.progress
                    ? 'bg-accent text-white'
                    : 'border-[1.5px] border-dashed border-[color-mix(in_srgb,var(--accent)_40%,var(--card-background))] bg-card/70 text-secondary-text',
                )}
              >
                {i < c.progress ? <Check size={14} aria-hidden /> : <ShoppingBag size={14} aria-hidden />}
                {t('challenges.today.step', { n: i + 1 })}
              </span>
            ))}
          </div>
        )}
      </div>

      <div
        className={cn(
          'col-span-2 flex items-baseline gap-1.5 justify-self-start rounded-2xl px-4 py-2 sm:col-span-1 sm:size-[92px] sm:flex-col sm:items-center sm:justify-center sm:justify-self-auto sm:gap-0 sm:rounded-full sm:p-0 sm:text-center',
          done
            ? 'bg-[radial-gradient(circle_at_30%_25%,#eafff4,#8fe0b9_60%,#3fbf86)] text-[#0b4d33]'
            : 'bg-[radial-gradient(circle_at_30%_25%,#fff6dd,#ffd77a_55%,#f3b33d)] text-[#5a3a00] shadow-[0_10px_20px_-10px_#e0a020]',
        )}
      >
        {done ? (
          <>
            <Check size={24} aria-hidden className="sm:mx-auto" />
            <small className="text-xs font-semibold">
              {level.award?.status === 'confirmed' ? t('challenges.award.paid') : t('challenges.award.pending')}
            </small>
          </>
        ) : (
          <>
            <b className="text-2xl font-extrabold leading-none" dir="ltr">
              {medal.big}
            </b>
            <small className="text-xs font-semibold">{medal.small}</small>
          </>
        )}
      </div>
    </div>
  )
}

export function LadderCard({ c, style }: { c: ChallengeProgress; style: CSSProperties }) {
  const { t, i18n } = useTranslation('partner')
  const isAr = i18n.language.startsWith('ar')
  const prize = usePrize()
  const timeLeft = useTimeLeft()
  const n = c.levels.length
  const next = c.levels.find((lv) => c.progress < lv.target)
  let fill = 100
  let prev = 0
  for (let i = 0; i < n; i += 1) {
    const target = c.levels[i].target
    if (c.progress < target) {
      fill = ((i + (c.progress - prev) / (target - prev)) / n) * 100
      break
    }
    prev = target
  }
  const boostNow = c.levels.filter((lv) => lv.rewardType === 'boost' && c.progress >= lv.target).reduce((s, lv) => s + lv.value, 0)
  const unit = unitFor(c, t)
  return (
    <div style={style} className="col-span-full grid gap-4 rounded-[20px] border border-border-subtle bg-card p-4 transition-shadow hover:shadow-[0_8px_22px_-16px_var(--h)]">
      <CardTop c={c} sub={timeLeft(c)} />
      <ol className="relative grid pt-1" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        <span aria-hidden className="absolute inset-x-0 top-[22px] h-1.5 rounded-full bg-[var(--t)] sm:top-[23px]">
          <span
            className="block h-full rounded-full bg-gradient-to-r from-[#a48cff] to-[#7b65fb] transition-[width] duration-700 rtl:bg-gradient-to-l motion-reduce:transition-none"
            style={{ width: `${fill}%` }}
          />
        </span>
        {c.levels.map((lv, i) => {
          const reached = c.progress >= lv.target
          const isNext = lv === next
          return (
            <li key={i} className="relative grid justify-items-end gap-1 text-end text-xs text-secondary-text">
              <span
                className={cn(
                  'relative z-[1] grid size-9 place-items-center rounded-full border-2 text-[13px] font-bold sm:size-10',
                  reached
                    ? 'border-accent bg-accent text-white'
                    : isNext
                      ? 'border-accent bg-card text-accent shadow-[0_0_0_5px_var(--t)]'
                      : 'border-[color-mix(in_srgb,var(--h)_30%,var(--card-background))] bg-card text-secondary-text',
                )}
              >
                {reached ? <Check size={18} aria-hidden /> : <span dir="ltr">{lv.target}</span>}
              </span>
              <b className="text-[13px] text-primary-text">{prize.label(lv)}</b>
              <span>
                {lv.target} {unit}
              </span>
              {lv.award?.status === 'pending' && <span className={GOLD_TEXT}>{t('challenges.award.pending')}</span>}
            </li>
          )
        })}
      </ol>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-input/60 px-3.5 py-2.5 text-[13.5px] text-secondary-text">
        <span>
          <b className="tabular-nums text-primary-text">{c.progress}</b> {t('challenges.ladder.soFar', { unit })}
          {boostNow > 0 && (
            <span className="font-semibold text-support-success"> · {t('challenges.ladder.boostNow', { value: boostNow })}</span>
          )}
        </span>
        <span>
          {next ? (
            <>
              {t('challenges.ladder.left', { count: next.target - c.progress, unit })}{' '}
              <span className={cn('inline-flex rounded-full px-2.5 py-0.5 font-bold', GOLD_PILL)}>{prize.label(next)}</span>
            </>
          ) : (
            t('challenges.ladder.allDone')
          )}
        </span>
      </div>
      <span className="sr-only">{isAr ? c.nameAr : c.nameEn}</span>
    </div>
  )
}

function CardTop({ c, sub }: { c: ChallengeProgress; sub: string }) {
  const { t, i18n } = useTranslation('partner')
  const isAr = i18n.language.startsWith('ar')
  const Icon = ICONS[iconKey(c)]
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--t)] text-[var(--h)]">
        <Icon size={20} aria-hidden />
      </span>
      <div className="min-w-0">
        <b className="block truncate text-[15px] text-primary-text">{isAr ? c.nameAr : c.nameEn}</b>
        <span className="text-xs text-secondary-text">{sub}</span>
      </div>
      {c.exclusive && (
        <span className={cn('ms-auto inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold', GOLD_PILL)}>
          <Crown size={13} aria-hidden />
          {t('challenges.exclusive')}
        </span>
      )}
    </div>
  )
}

export function ChallengeCard({ c }: { c: ChallengeProgress }) {
  const { t, i18n } = useTranslation('partner')
  const locale = i18n.language
  const timeLeft = useTimeLeft()
  const style = hueStyle(hueFor(c))
  if (c.levels.length > 1) return <LadderCard c={c} style={style} />
  const level = c.levels[0]
  const done = c.progress >= level.target
  const pct = Math.min(c.progress / level.target, 1) * 100
  const fmt = (v: number) => (c.metric === 'sales' ? formatMoney(v, locale) : v.toLocaleString('en-US'))
  return (
    <div
      style={style}
      className={cn(
        'grid gap-3 rounded-[20px] border border-border-subtle bg-card p-4 transition-shadow hover:shadow-[0_8px_22px_-16px_var(--h)]',
        c.upcoming && 'col-span-full border-dashed bg-[linear-gradient(to_bottom,color-mix(in_srgb,#f3b33d_12%,var(--card-background)),var(--card-background))]',
      )}
    >
      <CardTop c={c} sub={timeLeft(c)} />
      <div className="flex items-baseline gap-1.5">
        <b className="text-3xl font-extrabold leading-none tabular-nums text-primary-text" dir="ltr">
          {fmt(c.progress)}
        </b>
        <span className="text-sm text-secondary-text">
          {t('challenges.card.of', { goal: fmt(level.target), unit: c.metric === 'sales' ? '' : unitFor(c, t) })}
        </span>
      </div>
      <div
        className="h-2.5 overflow-hidden rounded-full bg-[var(--t)]"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={level.target}
        aria-valuenow={Math.min(c.progress, level.target)}
      >
        <span
          className="block h-full rounded-full bg-[var(--h)] transition-[width] duration-700 motion-reduce:transition-none"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-secondary-text">
          {done ? t('challenges.card.done') : c.upcoming ? t('challenges.card.opensItself') : t('challenges.card.left', { value: fmt(level.target - c.progress) })}
        </span>
        <AwardPill level={level} />
      </div>
    </div>
  )
}

export function PartnerChallenges({
  challenges,
  earned,
  wonThisMonth,
}: {
  challenges: ChallengeProgress[]
  earned: number
  wonThisMonth: number
}) {
  const { t, i18n } = useTranslation('partner')
  const locale = i18n.language
  const today = challenges.find((c) => c.period === 'day' && c.levels.length === 1 && !c.upcoming)
  const rest = challenges
    .filter((c) => c !== today)
    .sort((a, b) => Number(a.upcoming) - Number(b.upcoming) || Number(a.levels.length > 1) - Number(b.levels.length > 1))

  return (
    <section
      id="partner-challenges"
      aria-labelledby="partner-challenges-title"
      className="scroll-mt-24 rounded-[26px] border border-border-subtle bg-card p-4 shadow-[0_1px_2px_rgb(46_43_85/0.04),0_12px_32px_-18px_rgb(91_71_214/0.25)] sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-2xl bg-gradient-to-br from-[#ffb547] to-[#ff7a45] text-white shadow-[0_6px_14px_-6px_#ff7a45]">
            <Flame size={22} aria-hidden />
          </span>
          <div>
            <h2 id="partner-challenges-title" className="text-xl font-bold text-primary-text">
              {t('challenges.title')}
            </h2>
            <p className="text-sm text-secondary-text">{t('challenges.subtitle')}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="rounded-2xl bg-input/60 px-3.5 py-2 leading-tight">
            <small className="block text-xs text-secondary-text">{t('challenges.stats.earned')}</small>
            <b className="tabular-nums text-primary-text">{formatMoney(earned, locale)}</b>
          </div>
          <div className="rounded-2xl bg-input/60 px-3.5 py-2 leading-tight">
            <small className="block text-xs text-secondary-text">{t('challenges.stats.won')}</small>
            <b className="tabular-nums text-primary-text">{t('challenges.stats.wonCount', { count: wonThisMonth })}</b>
          </div>
        </div>
      </div>

      {challenges.length === 0 ? (
        <p className="mt-5 rounded-2xl border border-dashed border-border-subtle p-6 text-center text-sm text-secondary-text">
          {t('challenges.empty')}
        </p>
      ) : (
        <>
          {today && <TodayCard c={today} />}
          {rest.length > 0 && (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {rest.map((c) => (
                <ChallengeCard key={c._id} c={c} />
              ))}
            </div>
          )}
        </>
      )}
      <p className="mt-4 text-xs text-secondary-text">{t('challenges.rule')}</p>
    </section>
  )
}

/** One challenge drawn the way the partner sees it (used by the admin live preview). */
export function ChallengePreviewCard({ c }: { c: ChallengeProgress }) {
  if (c.period === 'day' && c.levels.length === 1 && !c.upcoming) return <TodayCard c={c} />
  return <ChallengeCard c={c} />
}
