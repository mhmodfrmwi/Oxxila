// src/api/partners.ts — team endpoints around partners: program settings, withdrawals, the report.
import { API_BASE_URL } from '../config/api'
import { ApiError, apiRequest, getAccessToken } from '../lib/api'
import type { ReportRangeParams } from '../types/loyalty'
import type { PartnerSettings, PartnersReport, PartnerSummary, WithdrawalRequest, WithdrawalStatus } from '../types/partner'

const enc = encodeURIComponent

export const getPartnerSettings = () => apiRequest<PartnerSettings>('/partners/settings', { auth: true })
export const updatePartnerSettings = (payload: Partial<PartnerSettings>) =>
  apiRequest<PartnerSettings>('/partners/settings', { method: 'PUT', auth: true, body: payload })

/** The short partner block on the customer drawer. */
export const getPartnerSummary = (userId: string, options?: { signal?: AbortSignal }) =>
  apiRequest<PartnerSummary>(`/partners/users/${enc(userId)}`, { auth: true, signal: options?.signal })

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
