// src/api/partnerActivity.ts — the partners activity log.
import { apiRequest } from '../lib/api'
import type { ApiAdminActivityLog } from '../types/adminAudit'

export type PartnerLogTab = 'partners' | 'partnerContent' | 'partnerPayouts' | 'partnerTransfers' | 'knowledge'
export interface PartnerActivityQuery {
  tab: string
  action: string
  actor: string
  q: string
  from: string
  to: string
  page: number
}
export interface PartnerActivity {
  rows: Omit<ApiAdminActivityLog, 'actorEmail'>[]
  total: number
  page: number
  pages: number
  /** The parts the reader may open. */
  tabs: PartnerLogTab[]
  actors: { _id: string; name: string }[]
}

export function getPartnerActivity(params: PartnerActivityQuery, signal?: AbortSignal) {
  const search = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '').map(([k, v]) => [k, String(v)]))
  return apiRequest<PartnerActivity>(`/partners/activity?${search}`, { auth: true, signal })
}
