// src/hooks/useOrderConfirmationPage.ts
import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { getMe } from '../api/auth'
import { getMyOrder } from '../api/orders'
import { LOGIN_PATH, SHOP_PATH, trackOrderPath } from '../config/routes'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { ApiError } from '../lib/api'
import { getGuestKey } from '../lib/guestAccess'
import { trackPurchase } from '../lib/tracking'
import type { ApiOrder } from '../types/order'

export function useOrderConfirmationPage() {
  const { orderId: routeOrderId } = useParams<{ orderId: string }>()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { isAuthenticated } = useAuth()
  const { refreshCart, finishGuestCart } = useCart()

  const orderId = routeOrderId ?? searchParams.get('orderId') ?? ''

  // Placed without an account: opened with the key kept in this browser.
  const isGuestOrder = Boolean(getGuestKey('order', orderId))
  const canView = isAuthenticated || isGuestOrder

  const [order, setOrder] = useState<ApiOrder | null>(null)
  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!canView || !orderId) return

    let cancelled = false

    async function load() {
      await Promise.resolve()
      if (cancelled) return

      setLoading(true)
      setError(null)

      try {
        const [orderResponse, profileResponse] = await Promise.all([
          getMyOrder(orderId),
          isGuestOrder ? null : getMe(),
        ])
        if (cancelled) return

        const loadedOrder = orderResponse.data
        if (!loadedOrder) {
          throw new ApiError('Order not found', 404)
        }

        setOrder(loadedOrder)
        trackPurchase(loadedOrder)
        setCustomerName(profileResponse?.data?.name ?? loadedOrder.customerName ?? '')
        setCustomerEmail(profileResponse?.data?.email ?? loadedOrder.guest?.email ?? '')
        if (!isGuestOrder) void refreshCart()
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Unable to load order confirmation.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()

    return () => {
      cancelled = true
    }
  }, [canView, isGuestOrder, orderId, refreshCart])

  // Straight from a guest checkout: the bag became this order. The mark is dropped at once, so
  // opening this page again later does not empty a new bag.
  const bagOrdered = Boolean((location.state as { bagOrdered?: boolean } | null)?.bagOrdered)
  useEffect(() => {
    if (!bagOrdered) return
    finishGuestCart()
    navigate(location.pathname, { replace: true })
  }, [bagOrdered, finishGuestCart, location.pathname, navigate])

  function handleContinueShopping() {
    navigate(SHOP_PATH)
  }

  function handleTrackOrder() {
    if (!orderId) return
    navigate(trackOrderPath(orderId))
  }

  return {
    canView,
    isGuestOrder,
    loginPath: LOGIN_PATH,
    orderId,
    order,
    customerName,
    customerEmail,
    loading,
    error,
    handleContinueShopping,
    handleTrackOrder,
  }
}
