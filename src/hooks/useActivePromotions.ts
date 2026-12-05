// src/hooks/useActivePromotions.ts
import { useEffect, useSyncExternalStore } from 'react'
import { getActivePromotions } from '../api/promotions'
import type { ApiPromotion } from '../types/promotions'

/**
 * Live store promotions, shared by every consumer (countdown bar, cart drawer, cart page) through
 * one module-level store: a single request per page load, refreshed on window focus and when
 * the soonest promotion ends.
 */
let snapshot: ApiPromotion[] = []
let inflight: Promise<void> | null = null
let loadedAt = 0
let expiryTimer: number | undefined
const listeners = new Set<() => void>()

const STALE_MS = 60_000

function emit() {
  for (const listener of listeners) listener()
}

function scheduleExpiryRefresh() {
  window.clearTimeout(expiryTimer)
  const soonest = Math.min(...snapshot.map((promo) => new Date(promo.endDate).getTime()))
  if (!Number.isFinite(soonest)) return
  const delay = Math.max(1000, soonest - Date.now() + 500)
  // setTimeout caps at ~24.8 days; longer promos just refresh on focus/navigation.
  if (delay < 2_000_000_000) expiryTimer = window.setTimeout(() => void refresh(true), delay)
}

async function refresh(force = false) {
  if (inflight) return inflight
  if (!force && Date.now() - loadedAt < STALE_MS) return
  inflight = getActivePromotions()
    .then((response) => {
      snapshot = response.data ?? []
      loadedAt = Date.now()
      scheduleExpiryRefresh()
      emit()
    })
    .catch(() => {
      /* promotions are decorative on the client — totals come from the cart API */
    })
    .finally(() => {
      inflight = null
    })
  return inflight
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useActivePromotions() {
  const promotions = useSyncExternalStore(subscribe, () => snapshot, () => snapshot)

  useEffect(() => {
    void refresh()
    const onFocus = () => void refresh()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [])

  return {
    promotions,
    buyXGetY: promotions.find((promo) => promo.type === 'buyXGetY') ?? null,
    freeShipping: promotions.find((promo) => promo.type === 'freeShipping') ?? null,
  }
}
