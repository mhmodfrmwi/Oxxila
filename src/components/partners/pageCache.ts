// What the dashboard pages loaded last, so going back to one shows it at once while it is read again behind.
import type { ApiResponse } from '../../lib/api'

const PREFETCH_KEEP_MS = 3000

const saved = new Map<string, unknown>()
const running = new Map<string, Promise<ApiResponse<unknown>>>()

export const savedPage = <T,>(key: string) => saved.get(key) as T | undefined
export const savePage = (key: string, data: unknown) => {
  if (data != null) saved.set(key, data)
  else saved.delete(key)
}

/** Two asks for the same page at the same time are one request. */
export function loadPage<T>(key: string, load: () => Promise<ApiResponse<T>>): Promise<ApiResponse<T>> {
  const already = running.get(key) as Promise<ApiResponse<T>> | undefined
  if (already) return already
  const request = load().then((response) => {
    // A newer request (after a change) wins over this one.
    if (running.get(key) === request) savePage(key, response.data)
    return response
  })
  running.set(key, request)
  const done = () => {
    if (running.get(key) === request) running.delete(key)
  }
  request.then(done, done)
  return request
}

/** Starts a page's request before the page is on screen; its answer waits a moment for it. */
export function prefetchPage<T>(key: string, load: () => Promise<ApiResponse<T>>) {
  if (running.has(key)) return
  const request = load().then((response) => {
    if (running.get(key) === request) savePage(key, response.data)
    return response
  })
  running.set(key, request)
  const drop = () => {
    if (running.get(key) === request) running.delete(key)
  }
  request.then(() => window.setTimeout(drop, PREFETCH_KEEP_MS), drop)
}

/** Something changed: the next ask must be a fresh one. */
export const forgetRequest = (key: string) => void running.delete(key)
