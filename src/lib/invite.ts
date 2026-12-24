// src/lib/invite.ts — remembers the invite code from `?ref=` for signup attribution, and which visitor opened it.
import { STORAGE_KEYS } from '../config/storage'

const INVITE_KEY = 'oxxila-invite-ref'
const DISMISS_KEY = 'oxxila-invite-banner-dismissed'

/** Same ids as the backend's constants/shareSources.js. */
export const SHARE_SOURCES = ['wa', 'ig', 'fb', 'tt', 'tg', 'qr'] as const
export type ShareSource = (typeof SHARE_SOURCES)[number]

/** The partner's link; `via` marks where they are about to share it. */
export const shareLink = (code: string, via?: ShareSource) => `${window.location.origin}/?ref=${encodeURIComponent(code)}${via ? `&via=${via}` : ''}`

export const asShareSource = (value: string | null): ShareSource | null => SHARE_SOURCES.find((x) => x === value) ?? null

/** Without storage the visitor is remembered until the page is closed or reloaded. */
let visitor: string | null = null

function keptVisitor() {
  try {
    visitor ??= localStorage.getItem(STORAGE_KEYS.visitor)
  } catch {
    /* storage blocked */
  }
  return visitor
}

/** A random number for this browser, made the first time a partner's link is opened. It says nothing about the person. */
export function visitorId(): string {
  const kept = keptVisitor()
  if (kept) return kept
  const made = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('')
  visitor = made
  try {
    localStorage.setItem(STORAGE_KEYS.visitor, made)
  } catch {
    /* storage blocked */
  }
  return made
}

/** Sent with the order: the server looks up which partner's link this visitor opened, and when. */
export function readVisitor(): { visitor: string } | undefined {
  const kept = keptVisitor()
  return kept ? { visitor: kept } : undefined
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
