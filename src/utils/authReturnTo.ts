// src/utils/authReturnTo.ts
import { LOGIN_PATH, PAYMENT_PATH } from '../config/routes'
import { STORAGE_KEYS } from '../config/storage'

/**
 * Where to send a shopper after they sign in. Stored in sessionStorage so it
 * survives login → register hops and full-page OAuth redirects.
 */
export function rememberReturnTo(path: string) {
  try {
    sessionStorage.setItem(STORAGE_KEYS.authReturnTo, path)
  } catch {
    // Storage blocked — login still works, it just lands on the default page.
  }
}

export function peekReturnTo(): string | null {
  try {
    return sessionStorage.getItem(STORAGE_KEYS.authReturnTo)
  } catch {
    return null
  }
}

export function consumeReturnTo(): string | null {
  const value = peekReturnTo()
  try {
    sessionStorage.removeItem(STORAGE_KEYS.authReturnTo)
  } catch {
    // ignore
  }
  return value
}

type NavigateFn = (to: string, options?: { state?: unknown; replace?: boolean }) => void

/**
 * Checkout does not need an account. A shopper who has one can sign in from there and comes back;
 * their localStorage cart is merged into the account on login (CartContext).
 */
export function signInFromCheckout(navigate: NavigateFn) {
  rememberReturnTo(PAYMENT_PATH)
  navigate(LOGIN_PATH, { state: { from: PAYMENT_PATH, reason: 'checkout' } })
}
