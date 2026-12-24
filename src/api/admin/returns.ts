// src/api/admin/returns.ts
import { apiRequest } from '../../lib/api'
import { clearCached } from '../../lib/requestCache'
import type {
  AdminReturnReason,
  AdminReturnsListParams,
  ApiAdminReturn,
  ApiRefundReturnResult,
  ApiScheduleBostaReturnResult,
  UpdateReturnStatusPayload,
} from '../../types/adminReturns'

function toQuery(params: AdminReturnsListParams): string {
  const search = new URLSearchParams()
  const entries: Array<[string, string | number | undefined]> = [
    ['page', params.page],
    ['limit', params.limit],
    ['sort', params.sort],
    ['refundStatus', params.refundStatus],
    ['order', params.order],
  ]
  for (const [key, value] of entries) {
    if (value === undefined || value === '') continue
    search.set(key, String(value))
  }
  const query = search.toString()
  return query ? `?${query}` : ''
}

/** GET /api/v1/returns — admin return requests list. */
/** A status change can move a return out of "pending": drop the cached badge count. */
const clearPendingReturnsCache = () => clearCached('admin-pending-returns')

export function getAdminReturns(
  params: AdminReturnsListParams = {},
  options?: { signal?: AbortSignal },
) {
  return apiRequest<ApiAdminReturn[]>(`/returns${toQuery(params)}`, {
    method: 'GET',
    auth: true,
    signal: options?.signal,
  })
}

/** POST /api/v1/returns/record — goods that already came back; works for orders placed without an account. */
export const recordAdminReturn = (body: { order: string; items: { orderItemId: string; quantity: number }[]; reason: AdminReturnReason; note?: string }) =>
  apiRequest<ApiAdminReturn>('/returns/record', { method: 'POST', auth: true, body })

/** GET /api/v1/returns/:id — admin return request detail. */
export function getAdminReturn(returnId: string, options?: { signal?: AbortSignal }) {
  return apiRequest<ApiAdminReturn>(`/returns/${encodeURIComponent(returnId)}`, {
    method: 'GET',
    auth: true,
    signal: options?.signal,
  })
}

/** PATCH /api/v1/returns/:id/status — approve/reject/advance a return request. */
export function updateAdminReturnStatus(
  returnId: string,
  payload: UpdateReturnStatusPayload,
  options?: { signal?: AbortSignal },
) {
  return apiRequest<ApiAdminReturn>(`/returns/${encodeURIComponent(returnId)}/status`, {
    method: 'PATCH',
    auth: true,
    body: payload,
    signal: options?.signal,
  }).finally(clearPendingReturnsCache)
}

/**
 * PATCH /api/v1/returns/:id/status with `{ refundStatus: "refunded" }` — only valid from `received`.
 * Response shape differs from other status transitions (wraps `returnRequest` + refund metadata).
 */
export function refundAdminReturn(returnId: string, options?: { signal?: AbortSignal }) {
  return apiRequest<ApiRefundReturnResult>(`/returns/${encodeURIComponent(returnId)}/status`, {
    method: 'PATCH',
    auth: true,
    body: { refundStatus: 'refunded' },
    signal: options?.signal,
  }).finally(clearPendingReturnsCache)
}

/** POST /api/v1/returns/:id/refund-as-gift — COD returns only; issues store credit. */
export function refundReturnAsGift(returnId: string, options?: { signal?: AbortSignal }) {
  return apiRequest<ApiRefundReturnResult>(
    `/returns/${encodeURIComponent(returnId)}/refund-as-gift`,
    {
      method: 'POST',
      auth: true,
      signal: options?.signal,
    },
  ).finally(clearPendingReturnsCache)
}

/** POST /api/v1/returns/:id/bosta/schedule — schedule a Bosta customer-return pickup. */
export function scheduleAdminBostaReturn(returnId: string, options?: { signal?: AbortSignal }) {
  return apiRequest<ApiScheduleBostaReturnResult>(
    `/returns/${encodeURIComponent(returnId)}/bosta/schedule`,
    {
      method: 'POST',
      auth: true,
      signal: options?.signal,
    },
  )
}
