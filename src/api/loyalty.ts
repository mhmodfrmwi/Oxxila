// src/api/loyalty.ts
import { API_BASE_URL } from '../config/api'
import { ApiError, apiRequest, getAccessToken } from '../lib/api'
import { readVisitor, visitorId } from '../lib/invite'
import type {
  AdminCustomerLoyalty,
  ApiReward,
  CouponsReport,
  InviteInfo,
  LoyaltyRules,
  LoyaltySummary,
  MyLoyalty,
  PointsReport,
  RedeemResult,
  ReportRangeParams,
  RewardPayload,
  SignupPerks,
} from '../types/loyalty'

// ── Customer ──

export const getMyLoyaltySummary = () => apiRequest<LoyaltySummary>('/loyalty/me/summary', { auth: true })
export const getMyLoyalty = () => apiRequest<MyLoyalty>('/loyalty/me', { auth: true })
export const redeemReward = (rewardId: string) =>
  apiRequest<RedeemResult>(`/loyalty/rewards/${encodeURIComponent(rewardId)}/redeem`, {
    method: 'POST',
    auth: true,
  })
export const markRewardsTourSeen = (reset = false) =>
  apiRequest<{ reset: boolean }>('/loyalty/me/onboarding', { method: 'PATCH', auth: true, body: { reset } })
export const getSignupPerks = () => apiRequest<SignupPerks>('/loyalty/perks')
export const getInvite = (code: string) => apiRequest<InviteInfo>(`/loyalty/invite/${encodeURIComponent(code)}`)
/** A partner's link was opened. The server tells a new visit from the same one going on. */
export function countInviteVisit(code: string, via: string | null) {
  cartCounted = false
  return apiRequest<null>(`/loyalty/invite/${encodeURIComponent(code)}/visit`, { method: 'POST', body: { via, visitor: visitorId() } })
}

let cartCounted = false
/** Someone a partner's link brought put a product in the bag. Said once per link opened. */
export function countInviteCart() {
  const kept = readVisitor()
  if (!kept || cartCounted) return
  cartCounted = true
  void apiRequest<null>('/loyalty/invite/cart', { method: 'POST', body: kept }).catch(() => {})
}

// ── Admin ──

export const getLoyaltySettings = () => apiRequest<LoyaltyRules>('/loyalty/settings', { auth: true })
export const updateLoyaltySettings = (payload: Partial<LoyaltyRules>) =>
  apiRequest<LoyaltyRules>('/loyalty/settings', { method: 'PUT', auth: true, body: payload })
export const getAdminRewards = () => apiRequest<ApiReward[]>('/loyalty/rewards', { auth: true })
export const createAdminReward = (payload: RewardPayload) =>
  apiRequest<ApiReward>('/loyalty/rewards', { method: 'POST', auth: true, body: payload })
export const updateAdminReward = (id: string, payload: Partial<RewardPayload>) =>
  apiRequest<ApiReward>(`/loyalty/rewards/${encodeURIComponent(id)}`, { method: 'PUT', auth: true, body: payload })
export const deleteAdminReward = (id: string) =>
  apiRequest<null>(`/loyalty/rewards/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true })
export const getAdminCustomerLoyalty = (userId: string, options?: { signal?: AbortSignal }) =>
  apiRequest<AdminCustomerLoyalty>(`/loyalty/users/${encodeURIComponent(userId)}`, {
    auth: true,
    signal: options?.signal,
  })
/** The discount someone who is not a partner gives with their code; null = back to the shared one. */
export const setCustomerCodeDiscount = (userId: string, value: number | null) =>
  apiRequest<{ value: number | null }>(`/loyalty/users/${encodeURIComponent(userId)}/code-discount`, { method: 'PUT', auth: true, body: { value } })
export const adjustCustomerPoints = (userId: string, points: number, note: string) =>
  apiRequest<LoyaltySummary & { applied: number }>(`/loyalty/users/${encodeURIComponent(userId)}/adjust`, {
    method: 'POST',
    auth: true,
    body: { points, note },
  })

// ── Reports ──

function rangeQuery(params: ReportRangeParams) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value))
  }
  const query = search.toString()
  return query ? `?${query}` : ''
}

export const getCouponsReport = (params: ReportRangeParams, options?: { signal?: AbortSignal }) =>
  apiRequest<CouponsReport>(`/reports/coupons${rangeQuery(params)}`, { auth: true, signal: options?.signal })
export const getPointsReport = (params: ReportRangeParams, options?: { signal?: AbortSignal }) =>
  apiRequest<PointsReport>(`/reports/points${rangeQuery(params)}`, { auth: true, signal: options?.signal })

export async function downloadCouponsReportCsv(params: ReportRangeParams) {
  const token = getAccessToken()
  if (!token) throw new ApiError('You are not logged in. Please log in to continue.', 401)
  const response = await fetch(`${API_BASE_URL}/reports/coupons/export${rangeQuery(params)}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!response.ok) throw new ApiError('Unable to export the coupons report.', response.status)
  const blob = await response.blob()
  const filename =
    (response.headers.get('Content-Disposition') ?? '').match(/filename="([^"]+)"/)?.[1] ?? 'coupons-report.csv'
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}
