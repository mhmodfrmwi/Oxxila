// src/hooks/useRewardLabel.ts
import { useTranslation } from 'react-i18next'
import type { ApiReward } from '../types/loyalty'
import { formatCartPrice } from '../utils/formatProductPrice'

function productName(product: ApiReward['product'], isAr: boolean) {
  if (!product) return ''
  return (isAr ? product.nameAr : product.nameEn) || product.name
}

/** Short rule line such as "50 EGP off your order" (used when a reward has no description). */
export function useRewardLabel() {
  const { t, i18n } = useTranslation()
  const locale = i18n.language
  const isAr = locale.startsWith('ar')
  return (reward: Pick<ApiReward, 'type' | 'value'> & { product?: ApiReward['product'] }) => {
    switch (reward.type) {
      case 'fixed':
        return t('loyalty.rewardRule.fixed', { amount: formatCartPrice(reward.value, locale) })
      case 'percentage':
        return t('loyalty.rewardRule.percentage', { value: reward.value })
      case 'freeShipping':
        return t('loyalty.rewardRule.freeShipping')
      default:
        return t('loyalty.rewardRule.freeProduct', { product: productName(reward.product ?? null, isAr) })
    }
  }
}

