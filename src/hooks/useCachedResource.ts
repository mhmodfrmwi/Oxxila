// src/hooks/useCachedResource.ts
import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchCached, peekCached } from '../lib/requestCache'

export interface CachedResourceState<T> {
  data: T | null
  /** True only while there is nothing to show yet. */
  loading: boolean
  error: string | null
}

/**
 * Loads a resource through the shared request cache: a saved result shows at once
 * (no skeleton) and is refreshed in the background; identical requests are merged.
 */
export function useCachedResource<T>(
  key: string | null,
  load: () => Promise<T>,
  toError: (error: unknown) => string,
) {
  const initial = key ? peekCached<T>(key) : undefined
  const [state, setState] = useState<CachedResourceState<T>>({
    data: initial ?? null,
    loading: Boolean(key) && initial === undefined,
    error: null,
  })
  const [reloadToken, setReloadToken] = useState(0)
  const loadRef = useRef(load)
  const toErrorRef = useRef(toError)
  useEffect(() => {
    loadRef.current = load
    toErrorRef.current = toError
  })

  const reload = useCallback(() => setReloadToken((token) => token + 1), [])

  useEffect(() => {
    if (!key) return
    let active = true
    const saved = peekCached<T>(key)
    setState({ data: saved ?? null, loading: saved === undefined, error: null })
    fetchCached(key, () => loadRef.current())
      .then((data) => {
        if (active) setState({ data, loading: false, error: null })
      })
      .catch((error) => {
        if (!active) return
        setState((previous) => ({
          data: previous.data,
          loading: false,
          error: previous.data ? null : toErrorRef.current(error),
        }))
      })
    return () => {
      active = false
    }
  }, [key, reloadToken])

  return { ...state, reload }
}
