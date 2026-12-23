import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { getPaymentSessionStatus } from '../api/orders'
import { CART_PATH, HOME_PATH, LOGIN_PATH, CHECKOUT_PATH, orderConfirmationPath } from '../config/routes'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { getGuestKey, saveGuestKey } from '../lib/guestAccess'
import type { ApiOrder } from '../types/order'
import {
  clearPaymentSessionId,
  isPaymobPaymentFailed,
  resolvePaymentSessionIdFromCallback,
  storePaymentSessionId,
} from '../utils/paymentSessionStorage'

const POLL_INTERVAL_MS = 3000
const MAX_ATTEMPTS = 20
/** Brief "payment confirmed" beat, then the confirmation page. */
const SUCCESS_REDIRECT_MS = 1200

/** `refunded`: paid, but the last pieces sold before the payment came in, so the money went back. */
export type PaymentCallbackStatus = 'loading' | 'success' | 'failed' | 'refunded'

function resolveOrderId(order: ApiOrder | string | undefined): string | null {
  if (!order) return null
  if (typeof order === 'string') return order.trim() || null
  return order._id ?? null
}

export function usePaymentCallbackPage() {
  const [searchParams] = useSearchParams()
  const sessionId = useMemo(
    () => resolvePaymentSessionIdFromCallback(searchParams),
    [searchParams],
  )
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const { refreshCart } = useCart()
  const isGuestPayment = Boolean(getGuestKey('payment', sessionId))
  const canView = isAuthenticated || isGuestPayment

  const [status, setStatus] = useState<PaymentCallbackStatus>(() => {
    if (!sessionId) return 'failed'
    if (isPaymobPaymentFailed(searchParams)) return 'failed'
    return 'loading'
  })
  const [orderId, setOrderId] = useState<string | null>(null)
  const [totalPrice, setTotalPrice] = useState<number | null>(null)

  useEffect(() => {
    if (!sessionId || !canView) return

    let cancelled = false
    let attempts = 0
    let timer: ReturnType<typeof setTimeout> | undefined

    async function poll() {
      if (cancelled) return

      attempts += 1

      try {
        const response = await getPaymentSessionStatus(sessionId)
        if (cancelled) return

        const data = response.data
        if (!data) {
          if (attempts >= MAX_ATTEMPTS) {
            setStatus('failed')
            return
          }
          timer = setTimeout(poll, POLL_INTERVAL_MS)
          return
        }

        if (typeof data.totalPrice === 'number') {
          setTotalPrice(data.totalPrice)
        }

        if (data.status === 'completed') {
          const resolvedOrderId = resolveOrderId(data.order)
          if (resolvedOrderId) {
            setOrderId(resolvedOrderId)
            setStatus('success')
            clearPaymentSessionId()
            if (data.orderKey) saveGuestKey('order', resolvedOrderId, data.orderKey)
            else void refreshCart()
            timer = setTimeout(() => {
              if (!cancelled) {
                navigate(orderConfirmationPath(resolvedOrderId), {
                  replace: true,
                  state: isGuestPayment ? { bagOrdered: true } : null,
                })
              }
            }, SUCCESS_REDIRECT_MS)
            return
          }
          // completed but order not populated yet — keep polling briefly
        }

        if (data.status === 'refunded' || data.refundReason === 'out_of_stock_refund_failed') {
          clearPaymentSessionId()
          setStatus('refunded')
          void refreshCart()
          return
        }

        if (data.status === 'failed' || data.status === 'expired') {
          clearPaymentSessionId()
          setStatus('failed')
          return
        }

        if (attempts >= MAX_ATTEMPTS) {
          clearPaymentSessionId()
          setStatus('failed')
          return
        }

        timer = setTimeout(poll, POLL_INTERVAL_MS)
      } catch {
        if (cancelled) return

        if (attempts >= MAX_ATTEMPTS) {
          setStatus('failed')
          return
        }

        timer = setTimeout(poll, POLL_INTERVAL_MS)
      }
    }

    void poll()

    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
    }
  }, [sessionId, canView, isGuestPayment, navigate, refreshCart, searchParams])

  useEffect(() => {
    const paymobSessionId = searchParams.get('paymentSessionId')?.trim()
    if (paymobSessionId) {
      storePaymentSessionId(paymobSessionId)
    }
  }, [searchParams])

  function handleRetry() {
    // After a sold-out refund the bag has changed, so send people to review it first.
    navigate(status === 'refunded' ? CART_PATH : CHECKOUT_PATH)
  }

  function handleGoHome() {
    navigate(HOME_PATH, { replace: true })
  }

  return {
    canView,
    loginPath: LOGIN_PATH,
    sessionId,
    status,
    orderId,
    totalPrice,
    handleRetry,
    handleGoHome,
  }
}
