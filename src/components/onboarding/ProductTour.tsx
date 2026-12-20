// src/components/onboarding/ProductTour.tsx
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Sparkles, X } from 'lucide-react'
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router-dom'
import { markRewardsTourSeen } from '../../api/loyalty'
import { ACCOUNT_REWARDS_PATH, PARTNERS_PATH } from '../../config/routes'
import { useAuth } from '../../context/AuthContext'
import { useLoyaltySummary } from '../../hooks/useLoyaltySummary'
import { cn } from '../../lib/cn'
import { REPLAY_TOUR_EVENT } from '../../lib/rewardsTour'
import { WelcomeBonusCounter } from '../loyalty/WelcomeBonusCounter'
import { focusRingClasses } from '../ui/interactionStyles'

interface TourStep {
  id: string
  /** `[data-tour="…"]` target; no target = centered card. */
  target?: string
  /** Navigate here before showing the step. */
  route?: string
}

const STEPS: readonly TourStep[] = [
  { id: 'welcome' },
  { id: 'menu', target: 'account-menu' },
  { id: 'balance', target: 'points-balance', route: ACCOUNT_REWARDS_PATH },
  { id: 'invite', target: 'invite-card', route: ACCOUNT_REWARDS_PATH },
  { id: 'rewards', target: 'rewards-grid', route: ACCOUNT_REWARDS_PATH },
  { id: 'bag', target: 'bag' },
]

const PAD = 8
const CARD_WIDTH = 340
/** Gap between the card and the screen edges / the highlighted element. */
const EDGE = 12
const GAP = 12

/** Layout viewport without scrollbars (innerWidth counts the desktop scrollbar). */
function readViewport() {
  if (typeof document === 'undefined') return { w: 1024, h: 768 }
  const root = document.documentElement
  return { w: root.clientWidth || window.innerWidth, h: root.clientHeight || window.innerHeight }
}

type Rect = { top: number; left: number; width: number; height: number }

function findTarget(target?: string) {
  if (!target) return null
  // Several elements can share a tag (e.g. desktop + mobile); use the first visible one.
  const nodes = Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${target}"]`))
  return nodes.find((node) => node.offsetParent !== null || node.getClientRects().length > 0) ?? null
}

/**
 * First-visit guided tour of the points program: spotlight + tooltip card, RTL-aware,
 * Esc / Skip to close. Shown once (server flag), replayable from the rewards page.
 */
export function ProductTour() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { isAuthenticated } = useAuth()
  const { summary } = useLoyaltySummary()
  const reduceMotion = useReducedMotion()
  const titleId = useId()
  const cardRef = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(false)
  const [index, setIndex] = useState(0)
  const [rect, setRect] = useState<Rect | null>(null)
  const [viewport, setViewport] = useState(readViewport)
  const [cardH, setCardH] = useState(220)
  const autoStartedRef = useRef(false)

  const step = STEPS[index]
  const offStore = pathname.startsWith('/admin') || pathname.startsWith(PARTNERS_PATH)

  // Auto-start once for accounts that never saw it.
  useEffect(() => {
    if (autoStartedRef.current || offStore || !isAuthenticated || !summary) return
    if (summary.rewardsTourSeenAt) return
    autoStartedRef.current = true
    const timer = window.setTimeout(() => {
      setIndex(0)
      setActive(true)
    }, 900)
    return () => window.clearTimeout(timer)
  }, [isAuthenticated, offStore, summary])

  useEffect(() => {
    function replay() {
      setIndex(0)
      setActive(true)
    }
    window.addEventListener(REPLAY_TOUR_EVENT, replay)
    return () => window.removeEventListener(REPLAY_TOUR_EVENT, replay)
  }, [])

  const finish = useCallback(() => {
    setActive(false)
    setRect(null)
    void markRewardsTourSeen()
  }, [])

  // Go to the step's page first.
  useEffect(() => {
    if (!active || offStore || !step.route || pathname === step.route) return
    navigate(step.route)
  }, [active, navigate, offStore, pathname, step.route])

  // Track the target's position (it may mount a moment after navigation).
  useLayoutEffect(() => {
    if (!active) return
    let frame = 0
    let tries = 0
    let scrolled = false
    const measure = () => {
      const node = findTarget(step.target)
      if (!node) {
        setRect(null)
        // The step's page may still be loading its data (~8s of frames before giving up).
        if (step.target && tries++ < 480) frame = window.requestAnimationFrame(measure)
        return
      }
      if (!scrolled) {
        scrolled = true
        node.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' })
      }
      const box = node.getBoundingClientRect()
      setRect({ top: box.top - PAD, left: box.left - PAD, width: box.width + PAD * 2, height: box.height + PAD * 2 })
    }
    measure()
    const onChange = () => {
      const node = findTarget(step.target)
      if (!node) return
      const box = node.getBoundingClientRect()
      setRect({ top: box.top - PAD, left: box.left - PAD, width: box.width + PAD * 2, height: box.height + PAD * 2 })
    }
    window.addEventListener('resize', onChange)
    window.addEventListener('scroll', onChange, true)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('resize', onChange)
      window.removeEventListener('scroll', onChange, true)
    }
  }, [active, index, pathname, reduceMotion, step.target])

  // Re-place on resize / rotation, also for steps without a target.
  useEffect(() => {
    if (!active) return
    const onResize = () => setViewport(readViewport())
    onResize()
    window.addEventListener('resize', onResize)
    window.addEventListener('orientationchange', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      window.removeEventListener('orientationchange', onResize)
    }
  }, [active])

  // Real card height (it differs per step and per screen width) for the placement below.
  // The card remounts each step (AnimatePresence), so watch whichever node is current.
  const [cardNode, setCardNode] = useState<HTMLDivElement | null>(null)
  const setCardRef = useCallback((node: HTMLDivElement | null) => {
    cardRef.current = node
    setCardNode(node)
  }, [])
  useLayoutEffect(() => {
    if (!cardNode) return
    const update = () => setCardH(cardNode.offsetHeight || 220)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(cardNode)
    return () => observer.disconnect()
  }, [cardNode])

  useEffect(() => {
    if (!active) return
    cardRef.current?.focus()
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') finish()
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        const rtl = document.documentElement.dir === 'rtl'
        const forward = (event.key === 'ArrowRight') !== rtl
        setIndex((current) => Math.min(STEPS.length - 1, Math.max(0, current + (forward ? 1 : -1))))
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [active, finish, index])

  if (!active || offStore) return null

  const isLast = index === STEPS.length - 1
  const { w: viewportW, h: viewportH } = viewport
  const cardW = Math.min(CARD_WIDTH, viewportW - EDGE * 2)
  const maxCardH = viewportH - EDGE * 2
  const height = Math.min(cardH, maxCardH)
  let cardStyle: CSSProperties
  if (rect) {
    // Below the target if it fits, else above, else (target taller than the screen) the side
    // with more room — always clamped so the whole card stays on screen.
    const spaceBelow = viewportH - (rect.top + rect.height) - GAP - EDGE
    const spaceAbove = rect.top - GAP - EDGE
    let top: number
    if (height <= spaceBelow) top = rect.top + rect.height + GAP
    else if (height <= spaceAbove) top = rect.top - GAP - height
    else top = spaceBelow >= spaceAbove ? viewportH - EDGE - height : EDGE
    top = Math.min(Math.max(EDGE, top), viewportH - EDGE - height)
    const left = Math.min(Math.max(EDGE, rect.left + rect.width / 2 - cardW / 2), viewportW - cardW - EDGE)
    cardStyle = { top, left, width: cardW, maxHeight: maxCardH, overflowY: 'auto' }
  } else {
    // Centred by the flex wrapper below — not with a CSS transform, which framer-motion
    // overwrites while it animates `y` (that pushed the card half off small screens).
    cardStyle = { width: cardW, maxHeight: maxCardH, overflowY: 'auto' }
  }

  const bonus = summary?.balance ?? 0
  const welcomeBonus = summary?.welcomeBonus ?? 0

  return (
    <div className="fixed inset-0 z-[90]" aria-live="polite">
      {/* Spotlight: a transparent hole with a giant shadow dims everything else. */}
      {rect ? (
        <div
          aria-hidden
          className="pointer-events-none absolute rounded-2xl ring-2 ring-[#a78bfa] transition-all duration-300"
          style={{ ...rect, boxShadow: '0 0 0 9999px rgba(10, 8, 25, 0.62)' }}
        />
      ) : (
        <div aria-hidden className="absolute inset-0 bg-[rgba(10,8,25,0.62)]" />
      )}

      <div className={rect ? undefined : 'pointer-events-none absolute inset-0 flex items-center justify-center p-3'}>
      <AnimatePresence mode="wait">
        <motion.div
          key={step.id}
          ref={setCardRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          initial={reduceMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
          transition={{ duration: 0.18 }}
          className={cn(
            'rounded-3xl border border-white/10 bg-card p-5 shadow-2xl outline-none',
            rect ? 'absolute' : 'pointer-events-auto relative',
          )}
          style={cardStyle}
        >
          <div className="flex items-start justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/10 px-2.5 py-1 text-[11px] font-semibold text-accent">
              <Sparkles size={12} aria-hidden />
              {t('loyalty.tour.badge', { current: index + 1, total: STEPS.length })}
            </span>
            <button
              type="button"
              onClick={finish}
              aria-label={t('loyalty.tour.skip')}
              className={cn('flex size-8 items-center justify-center rounded-full text-secondary-text hover:bg-input', focusRingClasses)}
            >
              <X size={15} aria-hidden />
            </button>
          </div>
          <h2 id={titleId} className="mt-3 font-display text-lg text-primary-text">
            {t(`loyalty.tour.steps.${step.id}.title`)}
          </h2>
          <p className="mt-1.5 text-sm leading-6 text-secondary-text">
            {t(`loyalty.tour.steps.${step.id}.body`, { points: bonus })}
          </p>
          {step.id === 'welcome' && welcomeBonus > 0 ? <WelcomeBonusCounter points={welcomeBonus} className="mt-4" /> : null}

          <div className="mt-4 flex items-center justify-between gap-3">
            <div className="flex gap-1.5" aria-hidden>
              {STEPS.map((item, dot) => (
                <span key={item.id} className={cn('h-1.5 rounded-full transition-all', dot === index ? 'w-5 bg-button-primary' : 'w-1.5 bg-border-subtle')} />
              ))}
            </div>
            <div className="flex gap-2">
              {index > 0 && (
                <button
                  type="button"
                  onClick={() => setIndex((current) => current - 1)}
                  className={cn('rounded-full px-3.5 py-2 text-sm text-secondary-text hover:bg-input', focusRingClasses)}
                >
                  {t('loyalty.tour.back')}
                </button>
              )}
              <button
                type="button"
                onClick={() => (isLast ? finish() : setIndex((current) => current + 1))}
                className={cn('rounded-full bg-button-primary px-4 py-2 text-sm text-on-emphasis hover:bg-button-primary-hover', focusRingClasses)}
              >
                {isLast ? t('loyalty.tour.done') : index === 0 ? t('loyalty.tour.start') : t('loyalty.tour.next')}
              </button>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
      </div>
    </div>
  )
}
