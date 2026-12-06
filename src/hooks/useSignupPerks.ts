// src/hooks/useSignupPerks.ts
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getSignupPerks } from '../api/loyalty'
import type { SignupPerks } from '../types/loyalty'
import { formatCartPrice } from '../utils/formatProductPrice'

/** One request per page load, shared by the top bar and the auth pages. */
let cached: Promise<SignupPerks | null> | null = null

function loadPerks() {
  cached ??= getSignupPerks()
    .then((response) => response.data ?? null)
    .catch(() => {
      cached = null
      return null
    })
  return cached
}

/**
 * What a new customer gets for signing up. `points` is 0 when the program is off,
 * so callers can simply hide their perk UI.
 */
export function useSignupPerks() {
  const { i18n } = useTranslation()
  const [perks, setPerks] = useState<SignupPerks | null>(null)

  useEffect(() => {
    let alive = true
    void loadPerks().then((value) => {
      if (alive) setPerks(value)
    })
    return () => {
      alive = false
    }
  }, [])

  const enabled = Boolean(perks?.enabled)
  const inviteDiscount =
    enabled && perks && perks.referralDiscountValue > 0
      ? perks.referralDiscountType === 'percentage'
        ? `${perks.referralDiscountValue}%`
        : formatCartPrice(perks.referralDiscountValue, i18n.language)
      : null

  return {
    loaded: perks !== null,
    points: enabled ? perks?.signupBonusPoints ?? 0 : 0,
    /** "10%" or "50 EGP" — what an invite code takes off the first order. */
    inviteDiscount,
  }
}
