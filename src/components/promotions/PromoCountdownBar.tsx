// src/components/promotions/PromoCountdownBar.tsx
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Gift, Sparkles, Truck, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useSignupPerks } from '../../hooks/useSignupPerks'
import { useActivePromotions } from '../../hooks/useActivePromotions'
import { cn } from '../../lib/cn'
import { usePromotionRuleLabel } from '../../hooks/usePromotionRuleLabel'
import { focusRingClasses } from '../ui/interactionStyles'
import { PromoCountdown } from './PromoCountdown'

const DISMISS_KEY = 'oxxila-promo-bar-dismissed'
/** How long each offer stays before the next one slides in. */
const ROTATE_MS = 5000
/** Slide id for the guest-only "sign up and get points" message. */
const SIGNUP_SLIDE = 'signup-perks'

function readDismissed(): string {
  try {
    return sessionStorage.getItem(DISMISS_KEY) ?? ''
  } catch {
    return ''
  }
}

/**
 * Slim flash-sale bar under the header: promotion name + rule + live countdown.
 * Several live offers take turns every few seconds (paused on hover / focus, dots to pick one).
 * Dismissible for the session (re-appears when the set of offers changes).
 */
export function PromoCountdownBar() {
  const { t, i18n } = useTranslation()
  const { promotions } = useActivePromotions()
  const ruleLabel = usePromotionRuleLabel()
  const reduceMotion = useReducedMotion()
  const [dismissed, setDismissed] = useState(readDismissed)
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const isAr = i18n.language.startsWith('ar')
  const { isAuthenticated } = useAuth()
  const { points: signupPoints } = useSignupPerks()
  const { pathname } = useLocation()
  // Not on the sign-in / sign-up pages themselves — they already say it.
  const onAuthPage = pathname.startsWith('/register') || pathname.startsWith('/login')
  const showSignup = !isAuthenticated && signupPoints > 0 && !onAuthPage

  // Hidden-from-bar promotions still apply in the cart; the bar only announces the rest.
  // Ending soonest first — that's the urgent one.
  const shown = useMemo(
    () =>
      promotions
        .filter((item) => item.showBanner !== false)
        .sort((a, b) => new Date(a.endDate).getTime() - new Date(b.endDate).getTime()),
    [promotions],
  )
  // Guests also see the welcome-points offer as one of the slides (first, so it is seen early).
  const slideIds = useMemo(
    () => [...(showSignup ? [SIGNUP_SLIDE] : []), ...shown.map((item) => item._id)],
    [showSignup, shown],
  )
  const setKey = slideIds.join(',')
  const count = slideIds.length

  useEffect(() => {
    if (count < 2 || paused) return
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % count), ROTATE_MS)
    return () => window.clearInterval(timer)
  }, [count, paused])

  if (count === 0 || dismissed === setKey) return null

  const slideId = slideIds[index % count]!
  const promo = shown.find((item) => item._id === slideId)
  const Icon = promo?.type === 'buyXGetY' ? Gift : Truck

  return (
    <div
      role="region"
      aria-label={t('promotions.barAria')}
      className="bg-gradient-to-r from-[#7b65fb] via-[#9886ff] to-[#7b65fb] text-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="container-content relative overflow-hidden py-2 pe-10 ps-10 text-sm">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={slideId}
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -10 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2"
          >
            {promo ? (
              <>
                <span className="inline-flex items-center gap-2">
                  <Icon size={18} strokeWidth={1.7} aria-hidden />
                  <strong className="font-semibold">{isAr ? promo.nameAr : promo.nameEn}</strong>
                  <span className="hidden opacity-85 sm:inline">· {ruleLabel(promo)}</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="text-xs opacity-85">{t('promotions.endsIn')}</span>
                  <PromoCountdown endDate={promo.endDate} />
                </span>
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-2">
                  <Sparkles size={18} strokeWidth={1.7} aria-hidden />
                  <strong className="font-semibold">{t('promotions.signupTitle', { count: signupPoints })}</strong>
                  <span className="hidden opacity-85 sm:inline">· {t('promotions.signupBody')}</span>
                </span>
                <Link
                  to="/register"
                  className={cn(
                    'inline-flex items-center rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#6b55f0] hover:bg-white/90',
                    focusRingClasses,
                  )}
                >
                  {t('promotions.signupCta')}
                </Link>
              </>
            )}
          </motion.div>
        </AnimatePresence>

        {count > 1 ? (
          <div className="mt-1.5 flex justify-center gap-1.5">
            {slideIds.map((id, dot) => (
              <button
                key={id}
                type="button"
                onClick={() => setIndex(dot)}
                aria-label={t('promotions.showOffer', { current: dot + 1, total: count })}
                aria-current={dot === index % count ? 'true' : undefined}
                className={cn(
                  'h-1.5 rounded-full transition-all',
                  dot === index % count ? 'w-4 bg-white' : 'w-1.5 bg-white/45 hover:bg-white/70',
                  focusRingClasses,
                )}
              />
            ))}
          </div>
        ) : null}

        <button
          type="button"
          onClick={() => {
            setDismissed(setKey)
            try {
              sessionStorage.setItem(DISMISS_KEY, setKey)
            } catch {
              /* storage blocked — dismiss for this render only */
            }
          }}
          aria-label={t('promotions.dismiss')}
          className={cn(
            'absolute end-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full hover:bg-white/15',
            focusRingClasses,
          )}
        >
          <X size={16} aria-hidden />
        </button>
      </div>
    </div>
  )
}
