import { apiRequest } from '../lib/api'
import type { BadAddress, EmailsPage, EmailStatus } from '../types/partnerEmails'

export const listEmails = (query: { status?: EmailStatus; page?: number }, signal?: AbortSignal) => {
  const params = new URLSearchParams({ page: String(query.page ?? 1), ...(query.status ? { status: query.status } : {}) })
  return apiRequest<EmailsPage>(`/partners/emails?${params}`, { auth: true, signal })
}

/** Only failed emails are sent again: those of one message, or the ones chosen. */
export const resendFailed = (what: { batch: string } | { ids: string[] }) =>
  apiRequest<{ requeued: number; needAddress: number }>('/partners/emails/resend-failed', { method: 'POST', auth: true, body: what })

export const listBadAddresses = (signal?: AbortSignal) =>
  apiRequest<{ partners: number; rows: BadAddress[] }>('/partners/emails/addresses', { auth: true, signal })

export const setContactEmail = (partner: string, email: string, allowShared = false) =>
  apiRequest<{ email: string }>(`/partners/users/${encodeURIComponent(partner)}/contact-email`, { method: 'PUT', auth: true, body: { email, allowShared } })
