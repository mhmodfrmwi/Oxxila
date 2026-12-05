// src/lib/invite.ts — remembers the invite code from `?ref=` for signup attribution.
const INVITE_KEY = 'oxxila-invite-ref'
const DISMISS_KEY = 'oxxila-invite-banner-dismissed'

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
