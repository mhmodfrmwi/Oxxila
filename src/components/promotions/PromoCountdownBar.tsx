// src/components/promotions/PromoCountdownBar.tsx
import { Gift, Truck, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useActivePromotions } from '../../hooks/useActivePromotions'
import { cn } from '../../lib/cn'
import { usePromotionRuleLabel } from '../../hooks/usePromotionRuleLabel'
import { focusRingClasses } from '../ui/interactionStyles'
import { PromoCountdown } from './PromoCountdown'

const DISMISS_KEY = 'oxxila-promo-bar-dismissed'

function readDismissed(): string {
  try {
    return sessionStorage.getItem(DISMISS_KEY) ?? ''
  } catch {
    return ''
  }
}

/**
 * Slim flash-sale bar under the header: promotion name + rule + live countdown.
 * Dismissible for the session (re-appears when a different promotion goes live).
 */
export function PromoCountdownBar() {
  const { t, i18n } = useTranslation()
  const { promotions } = useActivePromotions()
  const ruleLabel = usePromotionRuleLabel()
  const [dismissed, setDismissed] = useState(readDismissed)
  const isAr = i18n.language.startsWith('ar')

  // Ending soonest first — that's the urgent one.
  const promo = [...promotions].sort(
    (a, b) => new Date(a.endDate).getTime() - new Date(b.endDate).getTime(),
  )[0]
  if (!promo || dismissed === promo._id) return null

  const Icon = promo.type === 'buyXGetY' ? Gift : Truck
  const extra = promotions.length > 1 ? promotions.length - 1 : 0

  return (
    <div
      role="region"
      aria-label={t('promotions.barAria')}
      className="bg-gradient-to-r from-[#7b65fb] via-[#9886ff] to-[#7b65fb] text-white"
    >
      <div className="container-content flex flex-wrap items-center justify-center gap-x-4 gap-y-2 py-2 pe-10 text-sm relative">
        <span className="inline-flex items-center gap-2">
          <Icon size={18} strokeWidth={1.7} aria-hidden />
          <strong className="font-semibold">{isAr ? promo.nameAr : promo.nameEn}</strong>
          <span className="hidden opacity-85 sm:inline">· {ruleLabel(promo)}</span>
          {extra > 0 && (
            <span className="rounded-full bg-white/20 px-2 py-0.5 text-[11px]">
              {t('promotions.more', { count: extra })}
            </span>
          )}
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="text-xs opacity-85">{t('promotions.endsIn')}</span>
          <PromoCountdown endDate={promo.endDate} />
        </span>
        <button
          type="button"
          onClick={() => {
            setDismissed(promo._id)
            try {
              sessionStorage.setItem(DISMISS_KEY, promo._id)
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
