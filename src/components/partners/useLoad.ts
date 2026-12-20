import { useCallback, useEffect, useRef, useState } from 'react'
import type { ApiResponse } from '../../lib/api'

/** Loads one dashboard page; `reload` fetches it again and keeps the old data on screen meanwhile. */
export function useLoad<T>(fetcher: () => Promise<ApiResponse<T>>, deps: readonly unknown[] = []) {
  const [data, setData] = useState<T | null>(null)
  const [failed, setFailed] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [tick, setTick] = useState(0)
  const ref = useRef(fetcher)
  useEffect(() => {
    ref.current = fetcher
  })

  useEffect(() => {
    let active = true
    ref.current()
      .then((response) => {
        if (!active) return
        setFailed(false)
        setError(null)
        setData(response.data ?? null)
      })
      .catch((e: unknown) => {
        if (!active) return
        setError(e)
        setFailed(true)
      })
    return () => {
      active = false
    }
    // `deps` is what the caller says the request depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, ...deps])

  const reload = useCallback(() => setTick((n) => n + 1), [])
  return { data, failed, error, reload, setData }
}
