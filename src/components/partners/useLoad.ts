import { useCallback, type SetStateAction } from 'react'
import { useAuth } from '../../context/AuthContext'
import type { ApiResponse } from '../../lib/api'
import { usePartnerRequest } from '../../hooks/usePartnerRequest'
import { forgetRequest, loadPage, savedPage, savePage } from './pageCache'

/**
 * Loads one dashboard page; `failed` stays true while a reload is on its way, so the error screen does not blink.
 * With `page`, the last answer is shown at once the next time the page opens, and read again behind it.
 */
export function useLoad<T>(fetcher: (signal: AbortSignal) => Promise<ApiResponse<T>>, deps: readonly unknown[] = [], page?: string) {
  const { user } = useAuth()
  const key = page && user ? `${user.id}:${page}` : ''
  const { data, error, reload: ask, setData: set } = usePartnerRequest<T>(
    (signal) => (key ? loadPage(key, () => fetcher(signal)) : fetcher(signal)),
    deps,
    key ? savedPage<T>(key) : undefined,
  )
  const reload = useCallback(() => {
    if (key) forgetRequest(key)
    ask()
  }, [key, ask])
  const setData = useCallback((next: SetStateAction<T | null>) => {
    set((now) => {
      const value = typeof next === 'function' ? (next as (d: T | null) => T | null)(now) : next
      if (key) savePage(key, value)
      return value
    })
  }, [key, set])
  return { data, failed: error != null, error, reload, setData }
}
