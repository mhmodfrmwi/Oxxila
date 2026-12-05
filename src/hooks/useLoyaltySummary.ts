// src/hooks/useLoyaltySummary.ts
import { useEffect, useSyncExternalStore } from 'react'
import { getMyLoyaltySummary } from '../api/loyalty'
import { useAuth } from '../context/AuthContext'
import type { LoyaltySummary } from '../types/loyalty'

/**
 * Points balance for the header strip / sidebar / tour — one shared store so every consumer
 * makes a single request. Refreshes on focus and when `refreshLoyaltySummary()` is called
 * (after a redemption or an order).
 */
let snapshot: LoyaltySummary | null = null
let ownerKey: string | null = null
let inflight: Promise<void> | null = null
let loadedAt = 0
const listeners = new Set<() => void>()
const STALE_MS = 30_000

function emit() {
  for (const listener of listeners) listener()
}

async function load(force = false) {
  if (inflight) return inflight
  if (!force && snapshot && Date.now() - loadedAt < STALE_MS) return
  inflight = getMyLoyaltySummary()
    .then((response) => {
      snapshot = response.data ?? null
      loadedAt = Date.now()
      emit()
    })
    .catch(() => {
      /* decorative — the rewards page shows real errors */
    })
    .finally(() => {
      inflight = null
    })
  return inflight
}

/** Force a refetch (e.g. after claiming a reward). */
export function refreshLoyaltySummary() {
  return load(true)
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useLoyaltySummary() {
  const { isAuthenticated, user } = useAuth()
  const userKey = isAuthenticated ? (user?.id ?? 'me') : null
  const summary = useSyncExternalStore(subscribe, () => snapshot, () => snapshot)

  useEffect(() => {
    if (!userKey) {
      if (snapshot) {
        snapshot = null
        ownerKey = null
        emit()
      }
      return
    }
    if (ownerKey !== userKey) {
      ownerKey = userKey
      snapshot = null
      void load(true)
    } else {
      void load()
    }
    const onFocus = () => void load()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [userKey])

  return { summary: userKey ? summary : null, refresh: refreshLoyaltySummary }
}
