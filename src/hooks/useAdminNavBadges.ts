// src/hooks/useAdminNavBadges.ts
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { apiRequest } from '../lib/api'
import { countRiskCases } from '../api/partners'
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

/** One count for people who can read partners; refetched on navigation and window focus. */
function usePartnersCount(key: string, load: () => Promise<number>) {
  const { can } = useAdminPermissions()
  const allowed = can('partners', 'read')
  const { pathname } = useLocation()
  const [tick, setTick] = useState(0)
  const [count, setCount] = useState(() => peekCached<number>(key) ?? 0)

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
    fetchCached(key, load, MAX_AGE_MS)
      .then((next) => active && setCount(next))
      .catch(() => {})
    return () => {
      active = false
    }
  }, [allowed, pathname, tick, key, load])

  return count
}

const loadApplications = async () => (await countPartnerApplications()).data?.pending ?? 0
const loadRisk = async () => (await countRiskCases()).data?.count ?? 0

type ContentBadges = { review: number; loose: number; unowned: number; deliveries: number; uploads: number }
const CONTENT_KEY = 'admin-content-badges'
const NO_CONTENT: ContentBadges = { review: 0, loose: 0, unowned: 0, deliveries: 0, uploads: 0 }

/** Call after a content action, so the counts next to the menu are right at once. */
export function refreshContentBadges() {
  clearCached(CONTENT_KEY)
  window.dispatchEvent(new Event(CHANGED))
}

/** Phase 5: content to review, deliveries needing the team (problems + late), upload tasks. */
function useContentBadges() {
  const { can } = useAdminPermissions()
  const allowed = can('partnerContent', 'read')
  const { pathname } = useLocation()
  const [tick, setTick] = useState(0)
  const [counts, setCounts] = useState<ContentBadges>(() => peekCached<ContentBadges>(CONTENT_KEY) ?? NO_CONTENT)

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
    fetchCached(
      CONTENT_KEY,
      async () => {
        const res = await apiRequest<ContentBadges>('/partners/content/badges', { auth: true })
        return { ...NO_CONTENT, ...(res.data ?? {}) }
      },
      MAX_AGE_MS,
    )
      .then((next) => active && setCounts(next))
      .catch(() => {})
    return () => {
      active = false
    }
  }, [allowed, pathname, tick])

  return counts
}

const RISK_KEY = 'admin-partner-risk'

/** Call after deciding a case, so the count next to the menu is right at once. */
export function refreshRiskBadge() {
  clearCached(RISK_KEY)
  window.dispatchEvent(new Event(CHANGED))
}

/** Counts shown next to items in the admin menu and its tabs. */
export function useAdminNavBadges() {
  const { count: pendingReturns } = useAdminPendingReturns()
  const pendingApplications = usePartnersCount(KEY, loadApplications)
  const partnerRisk = usePartnersCount(RISK_KEY, loadRisk)
  const content = useContentBadges()
  const counts: Record<AdminNavBadge, number> = {
    pendingReturns,
    pendingApplications,
    // The videos still missing are a part of the review page.
    contentReview: content.review + content.uploads,
    contentLoose: content.loose,
    contentUnowned: content.unowned,
    contentDeliveries: content.deliveries,
    partnerRisk,
  }
  return (badge?: AdminNavBadge) => (badge ? counts[badge] : 0)
}
