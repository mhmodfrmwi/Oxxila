// src/hooks/useTopBar.ts
import { useEffect, useSyncExternalStore } from 'react'
import { getTopBar } from '../api/topBar'
import type { TopBarPublic } from '../types/topBar'

/**
 * Storefront top bar data, one module-level store: a single request per page load, refreshed
 * on window focus (after 60s) and when the soonest countdown ends.
 */
const EMPTY: TopBarPublic = { settings: { enabled: false, rotateSeconds: 6, dismissible: true }, slides: [] }
let snapshot: TopBarPublic = EMPTY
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
  const soonest = Math.min(...snapshot.slides.filter((s) => s.endsAt).map((s) => new Date(s.endsAt!).getTime()))
  if (!Number.isFinite(soonest)) return
  const delay = Math.max(1000, soonest - Date.now() + 500)
  if (delay < 2_000_000_000) expiryTimer = window.setTimeout(() => void refresh(true), delay)
}

async function refresh(force = false) {
  if (inflight) return inflight
  if (!force && Date.now() - loadedAt < STALE_MS) return
  inflight = getTopBar()
    .then((response) => {
      snapshot = response.data ?? EMPTY
      loadedAt = Date.now()
      scheduleExpiryRefresh()
      emit()
    })
    .catch(() => {
      /* decorative: no bar on failure */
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

export function useTopBar() {
  const data = useSyncExternalStore(subscribe, () => snapshot, () => snapshot)
  useEffect(() => {
    void refresh()
    const onFocus = () => void refresh()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [])
  return data
}
