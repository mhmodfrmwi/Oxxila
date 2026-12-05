// src/hooks/useAdminPendingReturns.ts
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { getAdminReturns } from '../api/admin/returns'
import { isAbortError } from '../lib/isAbortError'
import type { ApiAdminReturn } from '../types/adminReturns'
import { useAdminPermissions } from './useAdminPermissions'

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
  const [state, setState] = useState<PendingReturnsState>({ count: 0, items: [], loading: allowed })

  useEffect(() => {
    function onFocus() {
      setFocusTick((tick) => tick + 1)
    }
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [])

  useEffect(() => {
    if (!allowed) return
    const controller = new AbortController()

    getAdminReturns(
      { refundStatus: 'pending', limit, sort: '-createdAt' },
      { signal: controller.signal },
    )
      .then((response) => {
        const items = response.data ?? []
        setState({
          count: response.pagination?.totalDocuments ?? items.length,
          items,
          loading: false,
        })
      })
      .catch((error) => {
        if (isAbortError(error)) return
        setState((previous) => ({ ...previous, loading: false }))
      })

    return () => controller.abort()
  }, [allowed, limit, pathname, focusTick])

  return { ...state, allowed }
}
