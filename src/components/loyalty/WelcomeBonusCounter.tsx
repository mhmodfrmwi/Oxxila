// src/components/loyalty/WelcomeBonusCounter.tsx
import { animate, motion, useReducedMotion } from 'framer-motion'
import { Gift } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../lib/cn'

interface WelcomeBonusCounterProps {
  points: number
  /** Wait before counting (lets the card finish entering). */
  delayMs?: number
  className?: string
}

/** "Welcome bonus +50" row whose number counts up from 0, then pops once. */
export function WelcomeBonusCounter({ points, delayMs = 350, className }: WelcomeBonusCounterProps) {
  const { t } = useTranslation()
  const reduceMotion = useReducedMotion()
  const [value, setValue] = useState(reduceMotion ? points : 0)
  const [done, setDone] = useState(Boolean(reduceMotion))

  useEffect(() => {
    if (reduceMotion) {
      setValue(points)
      setDone(true)
      return
    }
    setValue(0)
    setDone(false)
    let controls: ReturnType<typeof animate> | null = null
    const timer = window.setTimeout(() => {
      controls = animate(0, points, {
        duration: Math.min(1.6, 0.6 + points / 150),
        ease: [0.16, 1, 0.3, 1],
        onUpdate: (latest) => setValue(Math.round(latest)),
        onComplete: () => setDone(true),
      })
    }, delayMs)
    return () => {
      window.clearTimeout(timer)
      controls?.stop()
    }
  }, [delayMs, points, reduceMotion])

  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-2xl border border-border-subtle bg-input/60 px-3.5 py-3',
        className,
      )}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/12 text-accent">
        <Gift size={18} aria-hidden />
      </span>
      <span className="min-w-0 flex-1 truncate text-sm text-primary-text">{t('loyalty.kinds.signup_bonus')}</span>
      {/* Screen readers get the final amount once, not every frame. */}
      <span className="sr-only">{t('loyalty.tour.welcomeBonusAria', { points })}</span>
      <motion.span
        aria-hidden
        dir="ltr"
        className="text-2xl font-extrabold tabular-nums text-accent"
        animate={done && !reduceMotion ? { scale: [1, 1.18, 1] } : { scale: 1 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
      >
        +{value}
      </motion.span>
    </div>
  )
}
