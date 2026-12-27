// src/api/partnerAdmin.ts — admin endpoints of the partners hub, phase 2.
import { API_BASE_URL } from '../config/api'
import { ApiError, apiRequest, getAccessToken } from '../lib/api'
import type {
  ChBudget,
  ChDef,
  ChDetail,
  ChListData,
  ChPartnerData,
  ChPayload,
  ChPeriod,
  ChRoundDetail,
  ChRoundsData,
  DirectoryData,
  DirectorySegment,
  LevelsData,
  LevelsPreview,
  MessageAudience,
  MessageButton,
  MessageDetail,
  MessagePreview,
  OverviewPeriod,
  PartnerHub,
  PartnerPreview,
  PartnerTabKey,
  PartnerTracking,
  SentMessage,
  Tier,
  ViewSettings,
  ViewTemplate,
} from '../types/partnerAdmin'

const enc = encodeURIComponent
type Opt = { signal?: AbortSignal }

export const getPartnerOverview = (period: OverviewPeriod, o?: Opt) =>
  apiRequest<import('../types/partnerAdmin').PartnerOverview>(`/partners/overview?period=${period}`, { auth: true, signal: o?.signal })

export interface DirectoryQuery {
  status: 'active' | 'suspended' | 'all'
  q: string
  sort: 'sales' | 'name' | 'since' | 'level' | 'active'
  page: number
  limit?: number
  segment?: DirectorySegment
  /** Only partners on this level (its key). */
  tier?: string
  /** Only active partners whose Instagram or Facebook is not saved. */
  accounts?: 'missing'
}
export const getPartnerDirectory = (p: DirectoryQuery, o?: Opt) => {
  const qs = new URLSearchParams({ status: p.status, sort: p.sort, page: String(p.page), limit: String(p.limit ?? 25) })
  if (p.segment) qs.set('segment', p.segment)
  if (p.tier) qs.set('tier', p.tier)
  if (p.accounts) qs.set('accounts', p.accounts)
  if (p.q.trim()) qs.set('q', p.q.trim())
  return apiRequest<DirectoryData>(`/partners/directory?${qs}`, { auth: true, signal: o?.signal })
}

export const getPartnerHub = (id: string, o?: Opt) =>
  apiRequest<PartnerHub>(`/partners/users/${enc(id)}/hub`, { auth: true, signal: o?.signal })
export const getPartnerTracking = (id: string, days: string, o?: Opt) =>
  apiRequest<PartnerTracking>(`/partners/users/${enc(id)}/tracking?days=${days}`, { auth: true, signal: o?.signal })
export const getPartnerPreview = (id: string, page: 'home' | 'money' | 'levels' | 'account') =>
  apiRequest<PartnerPreview>(`/partners/users/${enc(id)}/preview/${page}`, { auth: true })
export const suspendPartner = (id: string, reason: string) =>
  apiRequest<unknown>(`/partners/users/${enc(id)}/suspend`, { method: 'POST', auth: true, body: { reason } })
export const reactivatePartner = (id: string) =>
  apiRequest<unknown>(`/partners/users/${enc(id)}/reactivate`, { method: 'POST', auth: true })
export const adjustPartner = (id: string, amount: number, note: string, requestKey: string) =>
  apiRequest<unknown>(`/partners/users/${enc(id)}/adjust`, { method: 'POST', auth: true, body: { amount, note, requestKey } })
export const setPartnerView = (
  id: string,
  body: { view?: ViewTemplate; tabs?: Partial<Record<PartnerTabKey, boolean | null>>; resetTabs?: boolean },
) => apiRequest<unknown>(`/partners/users/${enc(id)}/view`, { method: 'PUT', auth: true, body })
export const updatePartnerTerms = (id: string, body: Record<string, unknown>) =>
  apiRequest<unknown>(`/partners/users/${enc(id)}`, { method: 'PUT', auth: true, body })

export const getLevels = () => apiRequest<LevelsData>('/partners/levels', { auth: true })
export const previewLevels = (body: { tiers?: Tier[]; enabled?: boolean }) =>
  apiRequest<LevelsPreview>('/partners/levels/preview', { method: 'POST', auth: true, body })
export const saveLevels = (body: { tiers?: Tier[]; enabled?: boolean }) =>
  apiRequest<unknown>('/partners/levels', { method: 'PUT', auth: true, body })

export const getViewSettings = () => apiRequest<ViewSettings>('/partners/view-settings', { auth: true })
export const saveViewSettings = (body: {
  features?: ViewSettings['features']
  templates?: ViewSettings['templates']
  defaultView?: ViewTemplate
  pilotPartners?: string[]
}) => apiRequest<ViewSettings>('/partners/view-settings', { method: 'PUT', auth: true, body })
export type BulkBody = {
  scope: 'all' | 'view' | 'ids'
  from?: ViewTemplate
  ids?: string[]
  view: ViewTemplate
  resetTabs?: boolean
  dryRun?: boolean
}
export const bulkViewChange = (body: BulkBody) =>
  apiRequest<{ count?: number; list?: { _id: string; name: string; code: string }[]; changed?: number }>(
    '/partners/view-settings/bulk',
    { method: 'POST', auth: true, body },
  )

export const previewMessage = (audience: MessageAudience) =>
  apiRequest<MessagePreview>('/partners/messages/preview', {
    method: 'POST',
    auth: true,
    body: { audience },
  })
export const sendMessage = (body: {
  audience: MessageAudience
  title: string
  body: string
  link?: string
  button?: MessageButton
  important?: boolean
  email?: boolean
}) => apiRequest<{ batch: string; recipients: number; emailed: number; noAddress: number; minutes: number }>('/partners/messages', { method: 'POST', auth: true, body })
export const listMessages = () => apiRequest<SentMessage[]>('/partners/messages', { auth: true })
export const getMessage = (batch: string, signal?: AbortSignal) =>
  apiRequest<MessageDetail>(`/partners/messages/${enc(batch)}`, { auth: true, signal })
export const resendUnreadMessage = (batch: string, email: boolean) =>
  apiRequest<{ batch: string; recipients: number; emailed?: number }>(`/partners/messages/${enc(batch)}/resend-unread`, { method: 'POST', auth: true, body: { email } })

// ───────── Phase 3: challenges ─────────
const CH = '/partners/challenge-hub'
export const getChallengeList = (o?: Opt) => apiRequest<ChListData>(CH, { auth: true, signal: o?.signal })
export const createChallenge = (body: ChPayload) => apiRequest<ChDef>(CH, { method: 'POST', auth: true, body })
export const updateChallenge = (id: string, body: Partial<ChPayload>) =>
  apiRequest<ChDef>(`${CH}/${enc(id)}`, { method: 'PUT', auth: true, body })
export const setChallengeBudget = (id: string, body: ChBudget) => apiRequest<ChDef>(`${CH}/${enc(id)}/budget`, { method: 'PUT', auth: true, body })
export const pauseChallenge = (id: string, paused: boolean, note?: string) =>
  apiRequest<ChDef>(`${CH}/${enc(id)}/pause`, { method: 'POST', auth: true, body: { paused, note } })
export const deleteChallenge = (id: string) =>
  apiRequest<{ archived: boolean }>(`${CH}/${enc(id)}`, { method: 'DELETE', auth: true })
export const setChallengeHidden = (partnerId: string, challengeId: string, hidden: boolean) =>
  apiRequest<{ hidden: boolean }>(`/partners/users/${enc(partnerId)}/challenges/${enc(challengeId)}`, { method: 'PUT', auth: true, body: { hidden } })
export const getChallenge = (id: string, o?: Opt) => apiRequest<ChDetail>(`${CH}/${enc(id)}`, { auth: true, signal: o?.signal })
export const getChallengePartner = (id: string, partner: string, o?: Opt) =>
  apiRequest<ChPartnerData>(`${CH}/${enc(id)}/partners/${enc(partner)}`, { auth: true, signal: o?.signal })
export const getChallengeRounds = (p: { challenge?: string; period?: ChPeriod; empty?: boolean; page?: number; limit?: number }, o?: Opt) => {
  const qs = new URLSearchParams({ page: String(p.page ?? 1), limit: String(p.limit ?? 15) })
  if (p.challenge) qs.set('challenge', p.challenge)
  if (p.period) qs.set('period', p.period)
  if (p.empty) qs.set('empty', 'true')
  return apiRequest<ChRoundsData>(`${CH}/rounds?${qs}`, { auth: true, signal: o?.signal }).then((r) => ({
    ...r,
    // The server puts the paging next to data, not inside it.
    data: r.data ? { ...r.data, pagination: r.data.pagination ?? (r.pagination as unknown as ChRoundsData['pagination']) } : r.data,
  }))
}
export const getChallengeRound = (id: string, o?: Opt) =>
  apiRequest<ChRoundDetail>(`${CH}/rounds/${enc(id)}`, { auth: true, signal: o?.signal })

/** Downloads one round as .xlsx (needs the auth header, so it goes through a blob). */
export async function downloadRoundExcel(id: string) {
  const token = getAccessToken()
  if (!token) throw new ApiError('You are not logged in. Please log in to continue.', 401)
  const response = await fetch(`${API_BASE_URL}${CH}/rounds/${enc(id)}/export`, { headers: { Authorization: `Bearer ${token}` } })
  if (!response.ok) throw new ApiError('Unable to export the round.', response.status)
  const blob = await response.blob()
  const filename = (response.headers.get('Content-Disposition') ?? '').match(/filename="?([^";]+)"?/)?.[1] ?? 'challenge-round.xlsx'
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}
