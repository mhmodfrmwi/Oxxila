// src/hooks/useTrackOrderPage.ts
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router-dom'
import { getMe } from '../api/auth'
import { cancelMyOrder, getMyOrder } from '../api/orders'
import { getMyReturns, type ReturnRequest } from '../api/returns'
import { LOGIN_PATH, returnRequestPath, SHOP_PATH } from '../config/routes'
import { useAuth } from '../context/AuthContext'
import { ApiError } from '../lib/api'
import { getGuestKey } from '../lib/guestAccess'
import type { ApiOrder } from '../types/order'
import { canCancelOrder, canReturnOrder } from '../utils/orderTracking'
import { getReturnOrderId } from '../utils/returnTracking'

export function useTrackOrderPage() {
  const { t } = useTranslation()
  const { orderId = '' } = useParams<{ orderId: string }>()
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  // Placed without an account: opened with the key kept in this browser.
  const isGuestOrder = Boolean(getGuestKey('order', orderId))
  const canView = isAuthenticated || isGuestOrder

  const [order, setOrder] = useState<ApiOrder | null>(null)
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [loading, setLoading] = useState(true)
  const [cancelling, setCancelling] = useState(false)
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false)
  /** Newest return request already filed for this order (swaps Return → View return). */
  const [existingReturn, setExistingReturn] = useState<ReturnRequest | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  useEffect(() => {
    if (!canView || !orderId) return

    let cancelled = false

    async function load() {
      await Promise.resolve()
      if (cancelled) return

      setLoading(true)
      setError(null)

      try {
        const [orderResponse, profileResponse, returnsResponse] = await Promise.all([
          getMyOrder(orderId),
          isGuestOrder ? null : getMe(),
          isGuestOrder ? null : getMyReturns({ limit: 50 }).catch(() => null),
        ])
        if (cancelled) return

        const loadedOrder = orderResponse.data
        if (!loadedOrder) {
          throw new ApiError('Order not found', 404)
        }

        setOrder(loadedOrder)
        const returnsForOrder = (returnsResponse?.data ?? [])
          .filter((entry) => getReturnOrderId(entry) === loadedOrder._id)
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        setExistingReturn(returnsForOrder[0] ?? null)
        const profile = profileResponse?.data as { name?: string; phone?: string } | undefined
        setCustomerName(profile?.name ?? loadedOrder.customerName ?? '')
        setCustomerPhone(profile?.phone ?? '')
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : t('checkout.track.loadError'))
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()

    return () => {
      cancelled = true
    }
  }, [canView, isGuestOrder, orderId, t])

  /** Confirmed from CancelMyOrderDialog; errors surface in the dialog and above the actions. */
  async function handleCancelOrder(reason?: string) {
    if (!order || !canCancelOrder(order)) return

    setActionError(null)
    setCancelling(true)

    try {
      const response = await cancelMyOrder(order._id, reason)
      if (response.data) setOrder(response.data)
      setCancelDialogOpen(false)
    } catch (err) {
      const message = err instanceof ApiError ? err.message : t('checkout.track.cancelError')
      setActionError(message)
      throw err
    } finally {
      setCancelling(false)
    }
  }

  function handleReturnOrder() {
    if (order) navigate(returnRequestPath(order._id))
  }

  function handleContinueShopping() {
    navigate(SHOP_PATH)
  }

  return {
    canView,
    isGuestOrder,
    loginPath: LOGIN_PATH,
    orderId,
    order,
    customerName,
    customerPhone,
    loading,
    cancelling,
    error,
    actionError,
    canCancel: order ? canCancelOrder(order) : false,
    canReturn: order ? canReturnOrder(order) : false,
    existingReturn,
    cancelDialogOpen,
    openCancelDialog: () => setCancelDialogOpen(true),
    closeCancelDialog: () => {
      if (!cancelling) setCancelDialogOpen(false)
    },
    handleCancelOrder,
    handleReturnOrder,
    handleContinueShopping,
  }
}
