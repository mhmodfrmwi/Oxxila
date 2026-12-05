// src/api/promotions.ts
import { apiRequest } from '../lib/api'
import type { ApiPromotion, PromotionPayload } from '../types/promotions'

/** GET /api/v1/promotions/active — public; live promotions with their end dates. */
export function getActivePromotions(options?: { signal?: AbortSignal }) {
  return apiRequest<ApiPromotion[]>('/promotions/active', { method: 'GET', signal: options?.signal })
}

/** GET /api/v1/promotions — admin list. */
export function getAdminPromotions(options?: { signal?: AbortSignal }) {
  return apiRequest<ApiPromotion[]>('/promotions?limit=100&sort=-startDate', {
    method: 'GET',
    auth: true,
    signal: options?.signal,
  })
}

export function createAdminPromotion(payload: PromotionPayload) {
  return apiRequest<ApiPromotion>('/promotions', { method: 'POST', auth: true, body: payload })
}

export function updateAdminPromotion(id: string, payload: Partial<PromotionPayload>) {
  return apiRequest<ApiPromotion>(`/promotions/${encodeURIComponent(id)}`, {
    method: 'PUT',
    auth: true,
    body: payload,
  })
}

export function deleteAdminPromotion(id: string) {
  return apiRequest<null>(`/promotions/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true })
}
