// src/lib/invite.ts — remembers the invite code from `?ref=` for signup attribution, and where its link was shared (`?via=`).
import { STORAGE_KEYS } from '../config/storage'

const INVITE_KEY = 'oxxila-invite-ref'
const DISMISS_KEY = 'oxxila-invite-banner-dismissed'
const COUNTED_KEY = 'oxxila-invite-counted'
/** An order counts for a source for this long after its link was opened. */
const SOURCE_DAYS = 30

/** Same ids as the backend's constants/shareSources.js. */
export const SHARE_SOURCES = ['wa', 'ig', 'fb', 'tt', 'tg', 'qr'] as const
export type ShareSource = (typeof SHARE_SOURCES)[number]

/** The partner's link; `via` marks where they are about to share it. */
export const shareLink = (code: string, via?: ShareSource) => `${window.location.origin}/?ref=${encodeURIComponent(code)}${via ? `&via=${via}` : ''}`

export const asShareSource = (value: string | null): ShareSource | null => SHARE_SOURCES.find((x) => x === value) ?? null

/** The last link wins: one without a source clears the one before it. */
export function saveInviteSource(code: string, via: ShareSource | null) {
  try {
    if (via) localStorage.setItem(STORAGE_KEYS.inviteSource, JSON.stringify({ code, via, at: Date.now() }))
    else localStorage.removeItem(STORAGE_KEYS.inviteSource)
  } catch {
    /* storage blocked */
  }
}

/** Sent with the order; the server uses it only when the order has the same code. */
export function readInviteSource(): { code: string; via: ShareSource } | undefined {
  try {
    const kept = JSON.parse(localStorage.getItem(STORAGE_KEYS.inviteSource) ?? 'null') as { code?: string; via?: string; at?: number } | null
    const via = asShareSource(kept?.via ?? null)
    if (!kept?.code || !via || Date.now() - (kept.at ?? 0) > SOURCE_DAYS * 86_400_000) return undefined
    return { code: kept.code, via }
  } catch {
    return undefined
  }
}

/** True once per session for each link: opening it again, or refreshing, is not another visit. */
export function isNewVisit(code: string, via: ShareSource | null) {
  try {
    const key = `${code}:${via ?? ''}`
    const counted = JSON.parse(sessionStorage.getItem(COUNTED_KEY) ?? '[]') as string[]
    if (counted.includes(key)) return false
    sessionStorage.setItem(COUNTED_KEY, JSON.stringify([...counted, key]))
    return true
  } catch {
    return false
  }
}

export function saveInviteRef(code: string) {
  try {
    sessionStorage.setItem(INVITE_KEY, code.trim().toUpperCase())
  } catch {
    /* storage blocked */
  }
}

export function readInviteRef(): string | null {
  try {
    return sessionStorage.getItem(INVITE_KEY)
  } catch {
    return null
  }
}

export function isInviteBannerDismissed(code: string) {
  try {
    return sessionStorage.getItem(DISMISS_KEY) === code
  } catch {
    return false
  }
}

export function dismissInviteBanner(code: string) {
  try {
    sessionStorage.setItem(DISMISS_KEY, code)
  } catch {
    /* storage blocked */
  }
}
