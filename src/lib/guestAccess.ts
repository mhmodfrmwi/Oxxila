// src/lib/guestAccess.ts: keys that open the orders this browser placed without an account. The
// emailed link carries one as `?key=`; it is moved here and out of the address at once, so it never
// reaches browser history, analytics or a shared screenshot.
import { currentRoutePath, toUrlPath } from '../config/languagePath'
import { STORAGE_KEYS } from '../config/storage'
import { TRACK_ORDER_PATH } from '../config/routes'

const MAX_KEYS = 30
type Kind = 'order' | 'payment'
type Entry = [id: string, key: string]

// Also kept in memory, so checkout works where storage is blocked.
let entries: Entry[] | null = null

function read(): Entry[] {
  if (entries) return entries
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEYS.guestKeys) ?? '[]')
    entries = Array.isArray(saved) ? (saved as Entry[]) : []
  } catch {
    entries = []
  }
  return entries
}

export function saveGuestKey(kind: Kind, id: string, key: string) {
  const name = `${kind}:${id}`
  entries = [[name, key] as Entry, ...read().filter(([saved]) => saved !== name)].slice(0, MAX_KEYS)
  try {
    localStorage.setItem(STORAGE_KEYS.guestKeys, JSON.stringify(entries))
  } catch {
    // Storage blocked: the key lives for this visit.
  }
}

export function getGuestKey(kind: Kind, id: string | null | undefined): string | null {
  return read().find(([name]) => name === `${kind}:${id}`)?.[1] ?? null
}

/** Orders placed on this device without an account, newest first. */
export function guestOrderIds(): string[] {
  return read().flatMap(([name]) => (name.startsWith('order:') ? [name.slice('order:'.length)] : []))
}

/** Before React starts: /track/order/<id>?key=… → saved key and a clean address. */
export function captureGuestKeyFromUrl() {
  const id = new RegExp(`^${TRACK_ORDER_PATH}/([a-f\\d]{24})/?$`, 'i').exec(currentRoutePath())?.[1]
  const params = new URLSearchParams(window.location.search)
  const key = params.get('key')
  if (!id || !key) return
  saveGuestKey('order', id, key)
  params.delete('key')
  const rest = params.toString()
  window.history.replaceState({}, document.title, `${toUrlPath(`${TRACK_ORDER_PATH}/${id}`)}${rest ? `?${rest}` : ''}`)
}
