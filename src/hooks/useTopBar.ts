// src/hooks/useTopBar.ts
import { useEffect, useSyncExternalStore } from 'react'
import { getTopBar } from '../api/topBar'
import { STORAGE_KEYS } from '../config/storage'
import type { TopBarPublic } from '../types/topBar'

/**
 * Storefront top bar data, one module-level store: a single request per page load, refreshed
 * on window focus (after 60s) and when the soonest countdown ends.
 */
const EMPTY: TopBarPublic = { settings: { enabled: false, rotateSeconds: 6, dismissible: true }, slides: [] }
/** The server puts the bar's data in the page, so the bar is there from the first paint and pushes nothing down. */
function fromPage(): TopBarPublic | null {
  try {
    const text = document.getElementById('page-top-bar')?.textContent
    return text ? (JSON.parse(text) as TopBarPublic) : null
  } catch {
    return null
  }
}

const KEEP_MS = 24 * 60 * 60_000
/** Cart and checkout come without that data: the bar last seen holds its place until the fresh one is in. */
function fromLastVisit(): TopBarPublic | null {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.topBar) ?? 'null') as { at: number; data: TopBarPublic } | null
    return saved && Date.now() - saved.at < KEEP_MS && Array.isArray(saved.data?.slides) && saved.data.settings ? saved.data : null
  } catch {
    return null
  }
}
function keep(data: TopBarPublic) {
  try {
    localStorage.setItem(STORAGE_KEYS.topBar, JSON.stringify({ at: Date.now(), data }))
  } catch {
    // Storage blocked: the bar then appears when it has loaded.
  }
}

const embedded = fromPage()
if (embedded) keep(embedded)
let snapshot: TopBarPublic = embedded ?? fromLastVisit() ?? EMPTY
let inflight: Promise<void> | null = null
let loadedAt = embedded ? Date.now() : 0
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
      keep(snapshot)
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
    if (embedded) scheduleExpiryRefresh()
    void refresh()
    const onFocus = () => void refresh()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [])
  return data
}
