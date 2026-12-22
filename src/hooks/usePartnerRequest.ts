// src/hooks/usePartnerRequest.ts
import { useCallback, useEffect, useRef, useState } from 'react'
import type { ApiResponse } from '../lib/api'

/**
 * Loads one thing from the API for the partner pages (dashboard and team). The request is cancelled when the page
 * leaves or the deps change; `reload` asks again and keeps the old data on screen meanwhile. `first` is shown until
 * the answer comes.
 */
export function usePartnerRequest<T>(load: (signal: AbortSignal) => Promise<ApiResponse<T>>, deps: readonly unknown[] = [], first?: T) {
  const [data, setData] = useState<T | null>(first ?? null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<unknown>(null)
  const [tick, setTick] = useState(0)
  const loadRef = useRef(load)
  useEffect(() => {
    loadRef.current = load
  })

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    loadRef
      .current(controller.signal)
      .then((response) => {
        if (controller.signal.aborted) return
        setError(null)
        setData(response.data ?? null)
      })
      .catch((e: unknown) => {
        if (!controller.signal.aborted) setError(e ?? new Error('error'))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
    // `deps` is what the caller says the request depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, ...deps])

  const reload = useCallback(() => setTick((n) => n + 1), [])
  return { data, loading, error, reload, setData }
}
