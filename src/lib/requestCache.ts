// src/lib/requestCache.ts
/**
 * Tiny in-memory cache for admin GET requests.
 * - Identical requests made at the same time share one network call.
 * - The last result is kept, so a page shows it at once and refreshes in the background.
 */

interface Entry<T> {
  data?: T
  savedAt?: number
  pending?: Promise<T>
}

const entries = new Map<string, Entry<unknown>>()

/** Last saved result for `key`, if any. */
export function peekCached<T>(key: string): T | undefined {
  return entries.get(key)?.data as T | undefined
}

/**
 * Loads `key`, reusing a request already in flight, and a saved result younger than `maxAgeMs`.
 */
export function fetchCached<T>(key: string, load: () => Promise<T>, maxAgeMs = 0): Promise<T> {
  const entry = (entries.get(key) ?? {}) as Entry<T>
  if (entry.pending) return entry.pending
  if (maxAgeMs > 0 && entry.savedAt && Date.now() - entry.savedAt < maxAgeMs && entry.data !== undefined) {
    return Promise.resolve(entry.data)
  }
  const pending = load()
    .then((data) => {
      entries.set(key, { data, savedAt: Date.now() })
      return data
    })
    .catch((error) => {
      entries.set(key, { data: entry.data, savedAt: entry.savedAt })
      throw error
    })
  entries.set(key, { ...entry, pending })
  return pending
}

/** Forget saved results whose key starts with `prefix` (e.g. after an edit). */
export function clearCached(prefix: string) {
  for (const key of entries.keys()) if (key.startsWith(prefix)) entries.delete(key)
}
