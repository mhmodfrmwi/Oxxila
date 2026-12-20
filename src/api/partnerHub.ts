// src/api/partnerHub.ts — joining the partners programme and the frame around the dashboard.
import { apiRequest, getAccessToken } from '../lib/api'
import type {
  PartnerAccount,
  PartnerApplicationPayload,
  PartnerApplicationRow,
  PartnerApplicationStatus,
  PartnerHubState,
  PartnerNotice,
  PartnerProgram,
  PartnerShell,
  PartnerTerms,
} from '../types/partnerHub'

const enc = encodeURIComponent
/** These work for visitors too; the token is only sent when there is one. */
const maybeAuth = () => Boolean(getAccessToken())

// ── Public ──

export const getPartnerProgram = () => apiRequest<PartnerProgram>('/partners/program', { auth: maybeAuth() })
export const applyToPartners = (payload: PartnerApplicationPayload) =>
  apiRequest<{ reviewDays: number }>('/partners/apply', { method: 'POST', auth: maybeAuth(), body: payload })
export const resendPartnerAccess = (email: string) =>
  apiRequest<null>('/partners/resend', { method: 'POST', body: { email } })

// ── Signed-in account ──

export const getPartnerHub = () => apiRequest<PartnerHubState>('/partners/hub', { auth: true })
export const getPartnerShell = () => apiRequest<PartnerShell>('/partners/me/shell', { auth: true })
export const finishPartnerWelcome = () => apiRequest<null>('/partners/me/welcome', { method: 'POST', auth: true })
export const getPartnerNotices = () => apiRequest<PartnerNotice[]>('/partners/me/notifications', { auth: true })
export const readPartnerNotices = () =>
  apiRequest<null>('/partners/me/notifications/read', { method: 'POST', auth: true })

// ── Admin ──

export const listPartnerApplications = (status: PartnerApplicationStatus, options?: { signal?: AbortSignal }) =>
  apiRequest<{ rows: PartnerApplicationRow[]; counts: Partial<Record<PartnerApplicationStatus, number>> }>(
    `/partners/applications?status=${status}`,
    { auth: true, signal: options?.signal },
  )
export const countPartnerApplications = () =>
  apiRequest<{ pending: number }>('/partners/applications/count', { auth: true })
export const approvePartnerApplication = (id: string, terms: PartnerTerms) =>
  apiRequest<{ userId: string; emailed: boolean }>(`/partners/applications/${enc(id)}/approve`, {
    method: 'POST',
    auth: true,
    body: terms,
  })
export const rejectPartnerApplication = (id: string, payload: { reason: string; tip: string }) =>
  apiRequest<{ emailed: boolean }>(`/partners/applications/${enc(id)}/reject`, { method: 'POST', auth: true, body: payload })
/** The store account behind a mobile number or an email, if there is one. */
export const lookupPartnerAccount = (q: string) =>
  apiRequest<{ account: PartnerAccount | null }>(`/partners/lookup?q=${enc(q)}`, { auth: true })
export const addPartner = (
  payload: PartnerTerms & ({ userId: string } | { name: string; email: string; phone: string }),
) =>
  apiRequest<{ userId: string; emailed: boolean; loginUrl: string }>('/partners/users', {
    method: 'POST',
    auth: true,
    body: payload,
  })
/** The dashboard link of a partner; also emails it when `send`. */
export const invitePartner = (userId: string, send: boolean) =>
  apiRequest<{ url: string; sent: boolean }>(`/partners/users/${enc(userId)}/invite`, {
    method: 'POST',
    auth: true,
    body: { send },
  })
