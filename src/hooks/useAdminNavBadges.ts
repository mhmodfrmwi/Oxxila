// src/hooks/useAdminNavBadges.ts
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { countPartnerApplications } from '../api/partnerHub'
import type { AdminNavBadge } from '../components/admin/config/adminNav'
import { clearCached, fetchCached, peekCached } from '../lib/requestCache'
import { useAdminPendingReturns } from './useAdminPendingReturns'
import { useAdminPermissions } from './useAdminPermissions'

const KEY = 'admin-pending-applications'
const MAX_AGE_MS = 15_000
const CHANGED = 'partner-applications-changed'

/** Call after answering an application, so the count next to the menu is right at once. */
export function refreshPendingApplications() {
  clearCached(KEY)
  window.dispatchEvent(new Event(CHANGED))
}

/** Partner applications waiting for an answer; refetched on navigation and window focus. */
function usePendingApplications() {
  const { can } = useAdminPermissions()
  const allowed = can('partners', 'read')
  const { pathname } = useLocation()
  const [tick, setTick] = useState(0)
  const [count, setCount] = useState(() => peekCached<number>(KEY) ?? 0)

  useEffect(() => {
    const again = () => setTick((n) => n + 1)
    window.addEventListener('focus', again)
    window.addEventListener(CHANGED, again)
    return () => {
      window.removeEventListener('focus', again)
      window.removeEventListener(CHANGED, again)
    }
  }, [])

  useEffect(() => {
    if (!allowed) return
    let active = true
    fetchCached(KEY, async () => (await countPartnerApplications()).data?.pending ?? 0, MAX_AGE_MS)
      .then((next) => active && setCount(next))
      .catch(() => {})
    return () => {
      active = false
    }
  }, [allowed, pathname, tick])

  return count
}

/** Counts shown next to items in the admin menu and its tabs. */
export function useAdminNavBadges() {
  const { count: pendingReturns } = useAdminPendingReturns()
  const pendingApplications = usePendingApplications()
  const counts: Record<AdminNavBadge, number> = { pendingReturns, pendingApplications }
  return (badge?: AdminNavBadge) => (badge ? counts[badge] : 0)
}
