// src/api/partnerWork.admin.ts — admin endpoints of phase 4: campaigns, PR batches, PR stock, gifts.
import { apiRequest, type ApiResponse } from '../lib/api'
import type {
  BatchesData,
  BatchFull,
  BatchPayload,
  CampaignBudget,
  CampaignEntriesData,
  CampaignEntryRow,
  CampaignFull,
  CampaignListItem,
  CampaignPartnerData,
  CampaignPayload,
  CampaignPeopleData,
  FreeProductsData,
  GiftPayload,
  GiftResult,
  InvitePayload,
  InviteResult,
  PrRequestPatch,
  PrRequestRow,
  PrRequestsData,
  ProductRef,
  SendResultsData,
  StockData,
  WorkReviewData,
} from '../types/partnerWorkAdmin'

const enc = encodeURIComponent
type Opt = { signal?: AbortSignal }

function qs(params: Record<string, string | number | undefined | null>) {
  const s = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') s.set(k, String(v))
  const out = s.toString()
  return out ? `?${out}` : ''
}

/** Some lists put the paging next to `data` instead of inside it. */
function withPaging<T extends { pagination?: unknown }>(r: ApiResponse<T>): ApiResponse<T> {
  if (r.data && !r.data.pagination && r.pagination) return { ...r, data: { ...r.data, pagination: r.pagination } }
  return r
}

// ───────── campaigns ─────────
const C = '/partners/campaigns'
export const listCampaigns = (p: { status: 'active' | 'done' | 'all'; kind?: string }, o?: Opt) =>
  apiRequest<{ rows: CampaignListItem[] }>(`${C}${qs({ status: p.status, kind: p.kind })}`, { auth: true, signal: o?.signal })
export const getCampaign = (id: string, o?: Opt) => apiRequest<CampaignFull>(`${C}/${enc(id)}`, { auth: true, signal: o?.signal })
/** Who worked on it, and who hasn't started. */
export const listCampaignPeople = (id: string, o?: Opt) => apiRequest<CampaignPeopleData>(`${C}/${enc(id)}/people`, { auth: true, signal: o?.signal })
export const getCampaignPartner = (id: string, partner: string, o?: Opt) =>
  apiRequest<CampaignPartnerData>(`${C}/${enc(id)}/partners/${enc(partner)}`, { auth: true, signal: o?.signal })
export const createCampaign = (body: CampaignPayload, open = false) =>
  apiRequest<CampaignFull>(`${C}${open ? '?open=1' : ''}`, { method: 'POST', auth: true, body })
export const updateCampaign = (id: string, body: Partial<CampaignPayload>) =>
  apiRequest<CampaignFull>(`${C}/${enc(id)}`, { method: 'PUT', auth: true, body })
export const deleteCampaign = (id: string) => apiRequest<unknown>(`${C}/${enc(id)}`, { method: 'DELETE', auth: true })
export const returnCampaign = (id: string, note: string) => apiRequest<CampaignFull>(`${C}/${enc(id)}/return`, { method: 'POST', auth: true, body: { note } })
export const setCampaignBudget = (id: string, body: CampaignBudget) => apiRequest<CampaignFull>(`${C}/${enc(id)}/budget`, { method: 'PUT', auth: true, body })
export const getWorkReview = (o?: Opt) => apiRequest<WorkReviewData>('/partners/work-review', { auth: true, signal: o?.signal })
export const getFreeProducts = (page: number, o?: Opt) => apiRequest<FreeProductsData>(`/partners/free-products${qs({ page })}`, { auth: true, signal: o?.signal })
export type CampaignAction = 'open' | 'close' | 'reopen' | 'cancel' | 'finish'
export const campaignAction = (id: string, action: CampaignAction) =>
  apiRequest<CampaignFull>(`${C}/${enc(id)}/${action}`, { method: 'POST', auth: true })
export const cloneCampaign = (id: string) => apiRequest<CampaignFull>(`${C}/${enc(id)}/clone`, { method: 'POST', auth: true })
export const listCampaignEntries = (
  id: string,
  p: { status?: string; sort?: 'sales' | 'tier' | 'date' | 'active'; page?: number; limit?: number },
  o?: Opt,
) =>
  apiRequest<CampaignEntriesData>(`${C}/${enc(id)}/entries${qs({ status: p.status, sort: p.sort, page: p.page, limit: p.limit ?? 50 })}`, {
    auth: true,
    signal: o?.signal,
  }).then(withPaging)
export const decideEntry = (id: string, entryId: string, body: { decision: 'accepted' | 'declined' | null; reason?: string }) =>
  apiRequest<CampaignEntryRow>(`${C}/${enc(id)}/entries/${enc(entryId)}`, { method: 'PUT', auth: true, body })
export const sendCampaignResults = (id: string, dryRun: boolean) =>
  apiRequest<SendResultsData>(`${C}/${enc(id)}/send-results`, { method: 'POST', auth: true, body: { dryRun } })
export const inviteToCampaign = (id: string, body: InvitePayload) =>
  apiRequest<InviteResult>(`${C}/${enc(id)}/invite`, { method: 'POST', auth: true, body })
export const completeEntry = (id: string, entryId: string) =>
  apiRequest<CampaignEntryRow>(`${C}/${enc(id)}/entries/${enc(entryId)}/complete`, { method: 'POST', auth: true })

// ───────── PR batches ─────────
const B = '/partners/pr/batches'
export const listBatches = (o?: Opt) => apiRequest<BatchesData>(B, { auth: true, signal: o?.signal })
export const getBatch = (id: string, o?: Opt) => apiRequest<BatchFull>(`${B}/${enc(id)}`, { auth: true, signal: o?.signal })
export const createBatch = (body: BatchPayload, open = false) =>
  apiRequest<BatchFull>(`${B}${open ? '?open=1' : ''}`, { method: 'POST', auth: true, body })
export const updateBatch = (id: string, body: Partial<BatchPayload>) =>
  apiRequest<BatchFull>(`${B}/${enc(id)}`, { method: 'PUT', auth: true, body })
export const deleteBatch = (id: string) => apiRequest<unknown>(`${B}/${enc(id)}`, { method: 'DELETE', auth: true })
export type BatchAction = 'open' | 'close' | 'reopen' | 'finish'
export const batchAction = (id: string, action: BatchAction) =>
  apiRequest<BatchFull>(`${B}/${enc(id)}/${action}`, { method: 'POST', auth: true })
export const listBatchRequests = (id: string, p: { status?: string; decision?: string; page?: number; limit?: number }, o?: Opt) =>
  apiRequest<PrRequestsData>(`${B}/${enc(id)}/requests${qs({ status: p.status, decision: p.decision, page: p.page, limit: p.limit ?? 50 })}`, {
    auth: true,
    signal: o?.signal,
  }).then(withPaging)
export const patchPrRequest = (id: string, body: PrRequestPatch) =>
  apiRequest<PrRequestRow>(`/partners/pr/requests/${enc(id)}`, { method: 'PUT', auth: true, body })
export const sendBatchResults = (id: string, dryRun: boolean) =>
  apiRequest<SendResultsData>(`${B}/${enc(id)}/send-results`, { method: 'POST', auth: true, body: { dryRun } })
export const inviteToBatch = (id: string, body: InvitePayload) =>
  apiRequest<InviteResult>(`${B}/${enc(id)}/invite`, { method: 'POST', auth: true, body })

// ───────── stock and gifts ─────────
const S = '/partners/pr'
export const getPrStock = (o?: Opt) => apiRequest<StockData>(`${S}/stock`, { auth: true, signal: o?.signal })
export const searchStoreProducts = (q: string, o?: Opt) =>
  apiRequest<ProductRef[]>(`${S}/stock/products${qs({ q })}`, { auth: true, signal: o?.signal })
export const createGift = (body: GiftPayload) => apiRequest<GiftResult>(`${S}/gifts`, { method: 'POST', auth: true, body })
