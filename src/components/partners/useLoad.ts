import type { ApiResponse } from '../../lib/api'
import { usePartnerRequest } from '../../hooks/usePartnerRequest'

/** Loads one dashboard page; `failed` stays true while a reload is on its way, so the error screen does not blink. */
export function useLoad<T>(fetcher: (signal: AbortSignal) => Promise<ApiResponse<T>>, deps: readonly unknown[] = []) {
  const { data, error, reload, setData } = usePartnerRequest(fetcher, deps)
  return { data, failed: error != null, error, reload, setData }
}
