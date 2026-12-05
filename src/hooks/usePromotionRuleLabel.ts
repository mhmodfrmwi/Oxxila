// src/hooks/usePromotionRuleLabel.ts
import { useTranslation } from 'react-i18next'
import type { ApiPromotion } from '../types/promotions'
import { formatCartPrice } from '../utils/formatProductPrice'

/** Short shopper-facing rule, e.g. "Buy 2, get 1 free" / "Free shipping over 500 EGP". */
export function usePromotionRuleLabel() {
  const { t, i18n } = useTranslation()
  return (promo: ApiPromotion) =>
    promo.type === 'buyXGetY'
      ? t('promotions.rule.buyXGetY', { buy: promo.buyQuantity, free: promo.freeQuantity })
      : t('promotions.rule.freeShipping', {
          amount: formatCartPrice(promo.minSubtotal ?? 0, i18n.language),
        })
}

