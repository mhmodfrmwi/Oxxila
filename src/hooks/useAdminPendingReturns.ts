// src/hooks/useAdminPendingReturns.ts
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { getAdminReturns } from '../api/admin/returns'
import { fetchCached, peekCached } from '../lib/requestCache'
import type { ApiAdminReturn } from '../types/adminReturns'
import { useAdminPermissions } from './useAdminPermissions'

const PENDING_RETURNS_MAX_AGE_MS = 15_000

interface PendingReturnsState {
  count: number
  items: ApiAdminReturn[]
  loading: boolean
}

/**
 * Pending (awaiting review) return requests for the admin shell — sidebar badge + overview card.
 * Skips the request entirely without `returns.read`; refetches on navigation and window focus
 * so the count settles after an admin approves/rejects on the returns page.
 */
export function useAdminPendingReturns(limit = 1) {
  const { can } = useAdminPermissions()
  const allowed = can('returns', 'read')
  const { pathname } = useLocation()
  const [focusTick, setFocusTick] = useState(0)
  const cacheKey = `admin-pending-returns:${limit}`
  const [state, setState] = useState<PendingReturnsState>(
    () => peekCached<PendingReturnsState>(cacheKey) ?? { count: 0, items: [], loading: allowed },
  )

  useEffect(() => {
    function onFocus() {
      setFocusTick((tick) => tick + 1)
    }
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [])

  useEffect(() => {
    if (!allowed) return
    let active = true
    // Sidebar badge, attention strip and overview card share one request; a result
    // younger than a few seconds is reused instead of asking again on every navigation.
    fetchCached(
      cacheKey,
      async () => {
        const response = await getAdminReturns({ refundStatus: 'pending', limit, sort: '-createdAt' })
        const items = response.data ?? []
        return { count: response.pagination?.totalDocuments ?? items.length, items, loading: false }
      },
      PENDING_RETURNS_MAX_AGE_MS,
    )
      .then((next) => {
        if (active) setState(next)
      })
      .catch(() => {
        if (active) setState((previous) => ({ ...previous, loading: false }))
      })
    return () => {
      active = false
    }
  }, [allowed, cacheKey, limit, pathname, focusTick])

  return { ...state, allowed }
}
