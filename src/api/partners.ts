// src/api/partners.ts
import { API_BASE_URL } from '../config/api'
import { ApiError, apiRequest, getAccessToken } from '../lib/api'
import type {
  AdminPartnerDetail,
  MyPartner,
  PartnerChallenge,
  PartnerChallengePayload,
  PartnerListRow,
  PartnerSettings,
  PartnersReport,
  PayoutMethod,
  PayoutMethodPayload,
  WithdrawalRequest,
  WithdrawalStatus,
} from '../types/partner'
import type { ReportRangeParams } from '../types/loyalty'

const enc = encodeURIComponent

// ── Partner ──

export const getMyPartner = (options?: { signal?: AbortSignal }) =>
  apiRequest<MyPartner>('/partners/me', { auth: true, signal: options?.signal })
export const addPayoutMethod = (payload: PayoutMethodPayload) =>
  apiRequest<PayoutMethod>('/partners/me/payout-methods', { method: 'POST', auth: true, body: payload })
export const removePayoutMethod = (id: string) =>
  apiRequest<null>(`/partners/me/payout-methods/${enc(id)}`, { method: 'DELETE', auth: true })
export const requestWithdrawal = (amount: number, methodId: string) =>
  apiRequest<WithdrawalRequest>('/partners/me/withdrawals', { method: 'POST', auth: true, body: { amount, methodId } })
export const cancelWithdrawal = (id: string) =>
  apiRequest<null>(`/partners/me/withdrawals/${enc(id)}`, { method: 'DELETE', auth: true })

// ── Admin ──

export const getPartnerSettings = () => apiRequest<PartnerSettings>('/partners/settings', { auth: true })
export const updatePartnerSettings = (payload: Partial<PartnerSettings>) =>
  apiRequest<PartnerSettings>('/partners/settings', { method: 'PUT', auth: true, body: payload })
export const listPartners = (options?: { signal?: AbortSignal }) =>
  apiRequest<PartnerListRow[]>('/partners', { auth: true, signal: options?.signal })
export const getAdminPartner = (userId: string, options?: { signal?: AbortSignal }) =>
  apiRequest<AdminPartnerDetail>(`/partners/users/${enc(userId)}`, { auth: true, signal: options?.signal })
export const updateAdminPartner = (
  userId: string,
  payload: { isPartner?: boolean; commissionRate?: number | null; discountValue?: number | null; notes?: string },
) => apiRequest<{ isPartner: boolean }>(`/partners/users/${enc(userId)}`, { method: 'PUT', auth: true, body: payload })
export const adjustPartnerBalance = (userId: string, amount: number, note: string) =>
  apiRequest<unknown>(`/partners/users/${enc(userId)}/adjust`, { method: 'POST', auth: true, body: { amount, note } })
export const setPartnerChallengeHidden = (userId: string, challengeId: string, hidden: boolean) =>
  apiRequest<{ hidden: boolean }>(`/partners/users/${enc(userId)}/challenges/${enc(challengeId)}`, {
    method: 'PUT',
    auth: true,
    body: { hidden },
  })

export const listPartnerChallenges = (options?: { signal?: AbortSignal }) =>
  apiRequest<PartnerChallenge[]>('/partners/challenges', { auth: true, signal: options?.signal })
export const createPartnerChallenge = (payload: PartnerChallengePayload) =>
  apiRequest<PartnerChallenge>('/partners/challenges', { method: 'POST', auth: true, body: payload })
export const updatePartnerChallenge = (id: string, payload: Partial<PartnerChallengePayload>) =>
  apiRequest<PartnerChallenge>(`/partners/challenges/${enc(id)}`, { method: 'PUT', auth: true, body: payload })
export const deletePartnerChallenge = (id: string) =>
  apiRequest<{ archived: boolean }>(`/partners/challenges/${enc(id)}`, { method: 'DELETE', auth: true })

export const listWithdrawals = (status?: WithdrawalStatus | 'all', options?: { signal?: AbortSignal }) =>
  apiRequest<{ list: WithdrawalRequest[]; counts: { _id: WithdrawalStatus; count: number; amount: number }[] }>(
    `/partners/withdrawals${status && status !== 'all' ? `?status=${status}` : ''}`,
    { auth: true, signal: options?.signal },
  )
export const approveWithdrawal = (id: string) =>
  apiRequest<WithdrawalRequest>(`/partners/withdrawals/${enc(id)}/approve`, { method: 'POST', auth: true })
export const payWithdrawal = (id: string, reference: string) =>
  apiRequest<WithdrawalRequest>(`/partners/withdrawals/${enc(id)}/pay`, { method: 'POST', auth: true, body: { reference } })
export const rejectWithdrawal = (id: string, note: string) =>
  apiRequest<WithdrawalRequest>(`/partners/withdrawals/${enc(id)}/reject`, { method: 'POST', auth: true, body: { note } })

function query(params: Record<string, string | number | undefined | null>) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value))
  }
  const q = search.toString()
  return q ? `?${q}` : ''
}

export const getPartnersReport = (params: ReportRangeParams & { partner?: string }, options?: { signal?: AbortSignal }) =>
  apiRequest<PartnersReport>(`/partners/reports${query(params as Record<string, string>)}`, {
    auth: true,
    signal: options?.signal,
  })

export async function downloadPartnersExcel(params: ReportRangeParams & { partner?: string }) {
  const token = getAccessToken()
  if (!token) throw new ApiError('You are not logged in. Please log in to continue.', 401)
  const response = await fetch(`${API_BASE_URL}/partners/reports/export${query(params as Record<string, string>)}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!response.ok) throw new ApiError('Unable to export the partners report.', response.status)
  const blob = await response.blob()
  const filename =
    (response.headers.get('Content-Disposition') ?? '').match(/filename="([^"]+)"/)?.[1] ?? 'partners-report.xlsx'
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}
