import { useCallback, useEffect, useState } from 'react'
import { getPartnerHub } from '../api/partnerHub'
import { useAuth } from '../context/AuthContext'
import type { PartnerHubState } from '../types/partnerHub'

const CHANGED = 'oxxila:partner-hub-changed'
/** After applying or changing the application: every part of the page that shows it reads it again. */
export const announcePartnerHubChange = () => window.dispatchEvent(new Event(CHANGED))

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
    const again = () => void reload()
    window.addEventListener(CHANGED, again)
    return () => window.removeEventListener(CHANGED, again)
  }, [reload])

  const ready = state.userId === userId
  return { hub: ready ? state.hub : null, loading: Boolean(userId) && !ready, reload }
}
