import type { ApiCart } from '../types/cart'
import type { ApiResponse } from './api'

declare global {
  interface Window {
    /** Set by src/boot/earlyCart.js: the guest cart's prices, asked for before the app started. */
    __earlyCart?: { items: string; cart: ApiCart | null; answer: Promise<ApiResponse<ApiCart> | null> }
  }
}

const MAX_WAIT_MS = 1000

/** Waits a moment for the early prices, so the cart opens with its lines and not with a skeleton. */
export const earlyCartReady = () =>
  window.__earlyCart && Promise.race([window.__earlyCart.answer, new Promise((resolve) => setTimeout(resolve, MAX_WAIT_MS))])

const forItems = (items: unknown) => (window.__earlyCart?.items === JSON.stringify(items) ? window.__earlyCart : undefined)

/** The priced cart, when it is already here and for exactly these lines. */
export const peekEarlyCart = (items: unknown) => forItems(items)?.cart ?? null

/** Hands the early answer over once; every later question goes to the API. */
export function takeEarlyCart(items: unknown) {
  const early = forItems(items)
  delete window.__earlyCart
  return early?.answer
}
