// src/hooks/useClaimReward.ts
import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { redeemReward } from '../api/loyalty'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import { ApiError } from '../lib/api'
import { refreshLoyaltySummary } from './useLoyaltySummary'

/**
 * "Claim offer": spend points → personal coupon → apply it to the bag → open the cart drawer so the
 * shopper immediately sees the reward banner. If it can't apply yet (empty bag / min order), the
 * coupon is remembered and applies as soon as the bag qualifies.
 */
export function useClaimReward(onClaimed?: () => void) {
  const { t } = useTranslation()
  const toast = useToast()
  const { applyCoupon, refreshCart, openCartDrawer, rememberCoupon } = useCart()
  const [claimingId, setClaimingId] = useState<string | null>(null)
  const [applyingCode, setApplyingCode] = useState<string | null>(null)

  const applyToBag = useCallback(
    async (code: string) => {
      setApplyingCode(code)
      try {
        await refreshCart() // a free-product reward has just added a line server-side
        await applyCoupon(code)
        openCartDrawer()
        return true
      } catch (error) {
        rememberCoupon(code)
        toast.toast({
          title: t('loyalty.claim.savedTitle'),
          description: error instanceof ApiError ? error.message : t('loyalty.claim.savedBody'),
          variant: 'info',
        })
        return false
      } finally {
        setApplyingCode(null)
      }
    },
    [applyCoupon, openCartDrawer, refreshCart, rememberCoupon, t, toast],
  )

  const claim = useCallback(
    async (rewardId: string) => {
      if (claimingId) return
      setClaimingId(rewardId)
      try {
        const response = await redeemReward(rewardId)
        const code = response.data?.coupon.code
        void refreshLoyaltySummary()
        onClaimed?.()
        if (code) await applyToBag(code)
      } catch (error) {
        toast.error(t('loyalty.claim.failed'), error instanceof ApiError ? error.message : undefined)
      } finally {
        setClaimingId(null)
      }
    },
    [applyToBag, claimingId, onClaimed, t, toast],
  )

  return { claim, claimingId, applyToBag, applyingCode }
}
