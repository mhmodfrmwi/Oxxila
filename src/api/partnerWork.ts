// src/api/partnerWork.ts — campaigns, PR batches, gifts, products and the PR address of the partner (phase 4).
import { apiRequest } from '../lib/api'
import type {
  ApplyBatchInput,
  ApplyCampaignInput,
  CampaignsPayload,
  GiftDetail,
  InviteAnswer,
  MyProductsPayload,
  PrAddress,
  PrAddressInput,
  PrAddressPayload,
  TrackPayload,
  WorkDetail,
  WorkMine,
} from '../types/partnerWork'

const enc = encodeURIComponent
const post = <T>(path: string, body?: unknown) => apiRequest<T>(path, { method: 'POST', auth: true, body: body ?? {} })

export const getPartnerCampaigns = () => apiRequest<CampaignsPayload>('/partners/me/campaigns', { auth: true })
export const getWorkCampaign = (id: string) => apiRequest<WorkDetail>(`/partners/me/campaigns/${enc(id)}`, { auth: true })
export const getWorkBatch = (id: string) => apiRequest<WorkDetail>(`/partners/me/batches/${enc(id)}`, { auth: true })

export const applyCampaign = (id: string, input: ApplyCampaignInput) => post<WorkMine>(`/partners/me/campaigns/${enc(id)}/apply`, input)
export const applyBatch = (id: string, input: ApplyBatchInput) => post<WorkMine>(`/partners/me/batches/${enc(id)}/apply`, input)
export const answerCampaignInvite = (id: string, input: InviteAnswer) => post<WorkMine>(`/partners/me/campaigns/${enc(id)}/invite`, input)
export const answerBatchInvite = (id: string, input: InviteAnswer) => post<WorkMine>(`/partners/me/batches/${enc(id)}/invite`, input)
export const withdrawCampaign = (id: string, reason?: string) => post<WorkMine>(`/partners/me/campaigns/${enc(id)}/withdraw`, { reason })
export const withdrawBatch = (id: string, reason?: string) => post<WorkMine>(`/partners/me/batches/${enc(id)}/withdraw`, { reason })
export const setRemind = (kind: 'campaigns' | 'batch', on: boolean) => post<null>('/partners/me/remind', { kind, on })

export const getMyProducts = () => apiRequest<MyProductsPayload>('/partners/me/products', { auth: true })
export const getTrack = (orderId: string) => apiRequest<TrackPayload>(`/partners/me/products/${enc(orderId)}`, { auth: true })
export const markReceived = (orderId: string) => post<null>(`/partners/me/products/${enc(orderId)}/received`)

export const getGift = (id: string) => apiRequest<GiftDetail>(`/partners/me/gifts/${enc(id)}`, { auth: true })
export const confirmGift = (id: string) => post<null>(`/partners/me/gifts/${enc(id)}/confirm`)
export const declineGift = (id: string) => post<null>(`/partners/me/gifts/${enc(id)}/decline`)

export const getPrAddress = () => apiRequest<PrAddressPayload>('/partners/me/pr-address', { auth: true })
export const savePrAddress = (input: PrAddressInput) =>
  apiRequest<{ address: PrAddress; line: string; phoneMasked: string; ordersCreated: number }>('/partners/me/pr-address', { method: 'PUT', auth: true, body: input })
