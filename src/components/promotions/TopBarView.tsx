// src/components/promotions/TopBarView.tsx
//
// The storefront top bar as a pure view: the live store bar and the admin preview both render this.
// Container queries (@container / @3xl:) — not viewport breakpoints — so the admin's phone-width
// preview lays out exactly like a real phone.
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Gift,
  Layers,
  Megaphone,
  Percent,
  Sparkles,
  Tag,
  TicketPercent,
  Truck,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { cn } from '../../lib/cn'
import type { TopBarSettings, TopBarSlideView } from '../../types/topBar'
import { TOP_BAR_THEME_STYLES as THEMES, topBarText, type TopBarText } from '../../utils/topBar'
import { focusRingClasses } from '../ui/interactionStyles'
import { useCountdown } from '../promo-carousel/useCountdown'
import { PromoCountdown } from './PromoCountdown'

const ICONS: Record<TopBarText['icon'], LucideIcon> = {
  manual: Megaphone,
  signup: Sparkles,
  offer: Tag,
  coupon: TicketPercent,
  buyXGetY: Gift,
  bundleDiscount: Layers,
  percentOff: Percent,
  freeShipping: Truck,
}

function SmartLink({ href, preview, className, children }: { href: string; preview?: boolean; className?: string; children: ReactNode }) {
  if (preview) return <span className={className}>{children}</span>
  if (/^https?:\/\//.test(href)) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={className}>
        {children}
      </a>
    )
  }
  return (
    <Link to={href} className={className}>
      {children}
    </Link>
  )
}

function CodeChip({ code, preview }: { code: string; preview?: boolean }) {
  const { t } = useTranslation()
  const [copied, setCopied] = useState(false)
  async function copy() {
    if (preview) return
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      /* clipboard blocked: the code is still visible to type */
    }
  }
  return (
    <button
      type="button"
      onClick={() => void copy()}
      aria-label={copied ? t('topBar.copied') : t('topBar.copyCode', { code })}
      className={cn(
        'group inline-flex items-center gap-1.5 rounded-lg border border-dashed border-white/70 bg-white/12 py-1 pe-1.5 ps-2.5 text-xs font-semibold transition-colors hover:bg-white/20',
        focusRingClasses,
      )}
    >
      <span className="font-mono text-[13px] tracking-[0.12em]" dir="ltr">
        {code}
      </span>
      <span className="inline-flex items-center gap-1 rounded-md bg-white px-1.5 py-0.5 text-[11px] font-bold text-[var(--top-bar-ink)]">
        {copied ? <Check size={12} aria-hidden /> : <Copy size={12} aria-hidden />}
        {copied ? t('topBar.copied') : t('topBar.copy')}
      </span>
    </button>
  )
}

/** Phone countdown: one compact pill. Flex items keep "3 يوم" and the clock in order in RTL. */
function MiniCountdown({ endDate }: { endDate: string }) {
  const { t } = useTranslation()
  const { days, hours, minutes, seconds } = useCountdown(endDate)
  const pad = (v: number) => String(v).padStart(2, '0')
  return (
    <time
      dateTime={endDate}
      role="timer"
      aria-label={t('promotions.endsIn')}
      className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-2 py-1 text-xs font-semibold @3xl:hidden"
    >
      <Clock size={12} aria-hidden />
      {days > 0 ? <span>{t('topBar.days', { count: days })}</span> : null}
      <span dir="ltr" className="font-mono tabular-nums">
        {pad(hours)}:{pad(minutes)}:{pad(seconds)}
      </span>
    </time>
  )
}

function SlideBody({ slide, preview }: { slide: TopBarSlideView; preview?: boolean }) {
  const { t, i18n } = useTranslation()
  const text = topBarText(slide, t, i18n.language)
  const Icon = ICONS[text.icon]
  const showCountdown = slide.countdown && Boolean(slide.endsAt)
  const cta =
    slide.href && text.cta ? (
      <SmartLink
        href={slide.href}
        preview={preview}
        className={cn(
          'shrink-0 items-center gap-1 rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-[var(--top-bar-ink)] shadow-sm transition-transform hover:scale-[1.03]',
          // Phones: the copy button is the action on a coupon slide; keeps it to two rows.
          text.code ? 'hidden @3xl:inline-flex' : 'inline-flex',
          focusRingClasses,
        )}
      >
        {text.cta}
        <ChevronRight size={14} className="rtl:-scale-x-100" aria-hidden />
      </SmartLink>
    ) : null
  const title =
    slide.href && !text.cta ? (
      <SmartLink href={slide.href} preview={preview} className={cn('underline decoration-white/50 underline-offset-4 hover:decoration-white', focusRingClasses)}>
        {text.title}
      </SmartLink>
    ) : (
      text.title
    )

  return (
    <div className="flex flex-col items-center gap-2 text-center @3xl:flex-row @3xl:justify-center @3xl:gap-4 @3xl:text-start">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="grid size-7 shrink-0 place-items-center rounded-xl bg-white/16 ring-1 ring-white/30 @3xl:size-8">
          <Icon size={16} strokeWidth={2} aria-hidden />
        </span>
        <p className="min-w-0 leading-snug">
          <strong className="text-[14px] font-extrabold tracking-tight @3xl:text-[15px]">{title}</strong>
          {text.subtitle ? <span className="ms-2 hidden text-[13px] font-medium text-white/88 @xl:inline">· {text.subtitle}</span> : null}
        </p>
      </div>
      {text.code || showCountdown || cta ? (
        <div className="flex flex-wrap items-center justify-center gap-2 @3xl:gap-3">
          {text.code ? <CodeChip code={text.code} preview={preview} /> : null}
          {showCountdown ? (
            <span className="inline-flex items-center gap-2">
              <span className="hidden text-[11px] font-medium text-white/80 @3xl:inline">{t('promotions.endsIn')}</span>
              <span className="hidden @3xl:inline-flex">
                <PromoCountdown endDate={slide.endsAt!} />
              </span>
              <MiniCountdown endDate={slide.endsAt!} />
            </span>
          ) : null}
          {cta}
        </div>
      ) : null}
    </div>
  )
}

export interface TopBarViewProps {
  slides: TopBarSlideView[]
  settings: TopBarSettings
  /** Admin preview: links don't navigate, nothing is remembered. */
  preview?: boolean
  /** Pin one slide (admin drawer preview) — no rotation. */
  pinnedId?: string | null
  onDismiss?: () => void
}

/** One colour for every slide (the brand violet): calmer than a different colour per slide. */
const THEME = THEMES.violet

export function TopBarView({ slides, settings, preview, pinnedId, onDismiss }: TopBarViewProps) {
  const { t, i18n } = useTranslation()
  const reduceMotion = useReducedMotion()
  const [index, setIndex] = useState(0)
  // +1 = moved forward, -1 = back: the slide enters from the side it's coming from.
  const [direction, setDirection] = useState(1)
  const [paused, setPaused] = useState(false)
  const touchX = useRef<number | null>(null)
  const count = slides.length
  const isRtl = i18n.dir(i18n.language) === 'rtl'
  const rotating = count > 1 && !pinnedId
  const seconds = Math.max(3, settings.rotateSeconds)

  useEffect(() => {
    if (!rotating || paused) return
    const timer = window.setTimeout(() => {
      setDirection(1)
      setIndex((i) => (i + 1) % count)
    }, seconds * 1000)
    return () => window.clearTimeout(timer)
  }, [count, index, paused, rotating, seconds])

  if (count === 0) return null
  const pinned = pinnedId ? slides.findIndex((s) => s._id === pinnedId) : -1
  const current = pinned >= 0 ? pinned : index % count
  const slide = slides[current]!
  const goTo = (next: number, dir: number) => {
    setDirection(dir)
    setIndex((next + count) % count)
  }
  const go = (step: number) => goTo(current + step, step)
  // Forward = towards the reading direction's end.
  const shift = (dir: number) => (isRtl ? -dir : dir) * 20

  const dots = (size: 'sm' | 'md') =>
    slides.map((s, i) => {
      const active = i === current
      return (
        <button
          key={s._id}
          type="button"
          onClick={() => goTo(i, i > current ? 1 : -1)}
          aria-label={t('promotions.showOffer', { current: i + 1, total: count })}
          aria-current={active ? 'true' : undefined}
          className={cn('grid place-items-center rounded-full', size === 'md' ? 'h-6 px-1' : 'h-4 px-0.5', focusRingClasses)}
        >
          <span
            className={cn(
              'relative block overflow-hidden rounded-full transition-all duration-300 ease-out',
              size === 'md' ? 'h-1.5' : 'h-[5px]',
              active ? (size === 'md' ? 'w-6 bg-white/30' : 'w-5 bg-white/30') : size === 'md' ? 'w-1.5 bg-white/45 hover:bg-white/80' : 'w-[5px] bg-white/45',
            )}
          >
            {active ? (
              <span
                key={`${s._id}-${index}`}
                className="top-bar-progress absolute inset-0 rounded-full bg-white"
                style={{ animationDuration: `${seconds}s`, animationPlayState: paused ? 'paused' : 'running' }}
              />
            ) : null}
          </span>
        </button>
      )
    })

  const arrow = (step: 1 | -1) => (
    <button
      type="button"
      onClick={() => go(step)}
      aria-label={step === 1 ? t('topBar.next') : t('topBar.prev')}
      className={cn('grid size-7 place-items-center rounded-full text-white/85 transition-colors hover:bg-white/15 hover:text-white', focusRingClasses)}
    >
      {step === 1 ? <ChevronRight size={15} className="rtl:-scale-x-100" aria-hidden /> : <ChevronLeft size={15} className="rtl:-scale-x-100" aria-hidden />}
    </button>
  )

  // Desktop controls; an invisible twin on the other side keeps the slide truly centred.
  const controls = (ghost = false) =>
    rotating || settings.dismissible ? (
          <div className={cn('hidden shrink-0 items-center gap-1 @3xl:flex', ghost && 'invisible')} aria-hidden={ghost || undefined} inert={ghost || undefined}>
            {rotating ? (
              <div className="flex items-center rounded-full bg-black/15 p-0.5 ring-1 ring-white/10">
                {arrow(-1)}
                <div className="flex items-center">{dots('md')}</div>
                {arrow(1)}
              </div>
            ) : null}
            {settings.dismissible ? (
              <button
                type="button"
                onClick={onDismiss}
                aria-label={t('promotions.dismiss')}
                className={cn('grid size-8 place-items-center rounded-full text-white/85 hover:bg-white/15 hover:text-white', focusRingClasses)}
              >
                <X size={16} aria-hidden />
              </button>
            ) : null}
          </div>
    ) : null

  return (
    <div
      role="region"
      aria-label={t('promotions.barAria')}
      aria-roledescription="carousel"
      className="@container relative overflow-hidden text-white"
      style={{ background: THEME.bg, '--top-bar-ink': THEME.ink } as CSSProperties}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onTouchStart={(e) => {
        touchX.current = e.touches[0]?.clientX ?? null
      }}
      onTouchEnd={(e) => {
        if (touchX.current == null || !rotating) return
        const dx = (e.changedTouches[0]?.clientX ?? touchX.current) - touchX.current
        touchX.current = null
        if (Math.abs(dx) > 40) go((dx < 0) !== isRtl ? 1 : -1)
      }}
    >
      <span aria-hidden className="top-bar-shine pointer-events-none absolute inset-y-0 start-0 w-1/4 bg-gradient-to-r from-transparent via-white/10 to-transparent" />

      <div
        className={cn(
          'container-content relative flex min-h-[52px] items-center gap-3 py-2 ps-3 pe-10 @3xl:min-h-[48px] @3xl:pe-3',
          rotating && 'pb-5 @3xl:pb-2',
        )}
      >
        {controls(true)}
        <div className="relative min-w-0 flex-1 overflow-hidden" aria-live={paused ? 'polite' : 'off'}>
          <AnimatePresence mode="wait" initial={false} custom={direction}>
            <motion.div
              key={slide._id}
              custom={direction}
              variants={{
                enter: (dir: number) => (reduceMotion ? { opacity: 0 } : { opacity: 0, x: shift(dir) }),
                center: { opacity: 1, x: 0 },
                exit: (dir: number) => (reduceMotion ? { opacity: 0 } : { opacity: 0, x: shift(-dir) }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              <SlideBody slide={slide} preview={preview} />
            </motion.div>
          </AnimatePresence>
        </div>

        {controls()}

        {/* Phones: close at the corner, dots centred under the slide */}
        {settings.dismissible ? (
          <button
            type="button"
            onClick={onDismiss}
            aria-label={t('promotions.dismiss')}
            className={cn('absolute end-1.5 top-1.5 grid size-8 place-items-center rounded-full hover:bg-white/15 @3xl:hidden', focusRingClasses)}
          >
            <X size={16} aria-hidden />
          </button>
        ) : null}
        {rotating ? <div className="absolute inset-x-0 bottom-1 flex justify-center @3xl:hidden">{dots('sm')}</div> : null}
      </div>
    </div>
  )
}
