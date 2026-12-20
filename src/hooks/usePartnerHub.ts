import { useCallback, useEffect, useState } from 'react'
import { getPartnerHub } from '../api/partnerHub'
import { useAuth } from '../context/AuthContext'
import type { PartnerHubState } from '../types/partnerHub'

/** Where the signed-in account stands with the partners programme. `null` for visitors. */
export function usePartnerHub() {
  const { isAuthenticated, user } = useAuth()
  const userId = isAuthenticated ? (user?.id ?? null) : null
  const [state, setState] = useState<{ userId: string | null; hub: PartnerHubState | null }>({ userId: null, hub: null })

  const reload = useCallback(async () => {
    if (!userId) return
    try {
      const response = await getPartnerHub()
      setState({ userId, hub: response.data ?? null })
    } catch {
      setState({ userId, hub: null })
    }
  }, [userId])

  useEffect(() => {
    void reload()
  }, [reload])

  const ready = state.userId === userId
  return { hub: ready ? state.hub : null, loading: Boolean(userId) && !ready, reload }
}
