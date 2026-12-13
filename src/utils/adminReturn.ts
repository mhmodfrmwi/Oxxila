// src/utils/adminReturn.ts
import { ADMIN_DASHBOARD_PATH, ADMIN_PATH } from '../config/routes'
import { STORAGE_KEYS } from '../config/storage'

export function isAdminPath(path: string): boolean {
  return path === ADMIN_PATH || path.startsWith(`${ADMIN_PATH}/`) || path.startsWith(`${ADMIN_PATH}?`)
}

/** Called by the admin layout on every page change, so the storefront can send the admin back. */
export function rememberAdminPath(path: string) {
  if (!isAdminPath(path)) return
  try {
    sessionStorage.setItem(STORAGE_KEYS.adminLastPath, path)
  } catch {
    // Storage blocked — the button falls back to the dashboard home.
  }
}

/** Where the storefront "Dashboard" button goes: the last admin page, else the dashboard home. */
export function adminReturnPath(): string {
  try {
    const saved = sessionStorage.getItem(STORAGE_KEYS.adminLastPath)
    if (saved && isAdminPath(saved)) return saved
  } catch {
    // ignore
  }
  return ADMIN_DASHBOARD_PATH
}

/**
 * OAuth sign-in picks a landing page before the profile (and so the role) is loaded: the token
 * only carries the user id. Remember that page so an admin can be moved to the dashboard once
 * the profile says they are one.
 */
export function markPostLoginLanding(path: string) {
  try {
    sessionStorage.setItem(STORAGE_KEYS.postLoginLanding, path)
  } catch {
    // ignore
  }
}

export function consumePostLoginLanding(): string | null {
  try {
    const value = sessionStorage.getItem(STORAGE_KEYS.postLoginLanding)
    sessionStorage.removeItem(STORAGE_KEYS.postLoginLanding)
    return value
  } catch {
    return null
  }
}
