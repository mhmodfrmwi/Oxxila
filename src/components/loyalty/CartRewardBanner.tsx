// src/components/loyalty/CartRewardBanner.tsx
import { motion, useReducedMotion } from 'framer-motion'
import { Gift, Sparkles, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useCart } from '../../context/CartContext'
import { cn } from '../../lib/cn'
import type { CartRewardSummary } from '../../types/loyalty'
import { formatCartPrice } from '../../utils/formatProductPrice'
import { focusRingClasses } from '../ui/interactionStyles'

const CONFETTI = [
  { x: -70, y: -34, r: 18, c: '#fde68a' },
  { x: -36, y: -46, r: -24, c: '#f9a8d4' },
  { x: 0, y: -52, r: 10, c: '#a7f3d0' },
  { x: 38, y: -44, r: -14, c: '#c4b5fd' },
  { x: 74, y: -30, r: 30, c: '#fde68a' },
  { x: 96, y: -10, r: -20, c: '#f9a8d4' },
]

/**
 * Celebratory banner shown in the cart drawer + cart page when the applied coupon came from
 * redeeming points. "Remove" takes the coupon off the bag (the reward stays claimable from
 * My rewards until it expires).
 */
export function CartRewardBanner({ reward, className }: { reward: CartRewardSummary; className?: string }) {
  const { t, i18n } = useTranslation()
  const reduceMotion = useReducedMotion()
  const { removeCoupon, couponLoading } = useCart()
  const [removing, setRemoving] = useState(false)
  const isAr = i18n.language.startsWith('ar')
  const name = isAr ? reward.nameAr : reward.nameEn

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: -8, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', damping: 18, stiffness: 260 }}
      className={cn(
        'relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#7b65fb] via-[#9886ff] to-[#c084fc] p-[1px] shadow-lg',
        className,
      )}
      role="status"
    >
      {!reduceMotion && (
        <span aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 flex justify-center">
          {CONFETTI.map((piece, index) => (
            <motion.span
              key={index}
              className="absolute block h-2 w-1 rounded-sm"
              style={{ background: piece.c }}
              initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
              animate={{ x: piece.x, y: piece.y, opacity: 0, rotate: piece.r * 6 }}
              transition={{ duration: 1.1, delay: 0.15 + index * 0.03, ease: 'easeOut' }}
            />
          ))}
        </span>
      )}
      <div className="relative flex items-center gap-3 rounded-[calc(1rem-1px)] bg-gradient-to-r from-[#2a2147]/95 to-[#1d1836]/95 px-3.5 py-3 text-white">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
          <Gift size={19} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.1em] text-[#c4b5fd]">
            <Sparkles size={12} aria-hidden />
            {t('loyalty.cart.claimed')}
          </p>
          <p className="truncate font-serif text-sm">{name}</p>
          <p className="text-xs text-white/75">
            {reward.savedAmount != null
              ? t('loyalty.cart.saved', { amount: formatCartPrice(reward.savedAmount, i18n.language) })
              : t('loyalty.cart.freeShippingAtCheckout')}
          </p>
        </div>
        <button
          type="button"
          disabled={removing || couponLoading}
          onClick={async () => {
            setRemoving(true)
            try {
              await removeCoupon()
            } catch {
              /* CartContext shows the error */
            } finally {
              setRemoving(false)
            }
          }}
          aria-label={t('loyalty.cart.remove')}
          title={t('loyalty.cart.removeHint')}
          className={cn('flex size-8 shrink-0 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white disabled:opacity-50', focusRingClasses)}
        >
          <X size={15} aria-hidden />
        </button>
      </div>
    </motion.div>
  )
}
