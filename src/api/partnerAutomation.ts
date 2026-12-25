// src/api/partnerAutomation.ts — automatic partner messages and saved groups.
import { apiRequest } from '../lib/api'
import type { AutomationData, AutomationPatch, GroupMember, GroupRules, PartnerGroup } from '../types/partnerAutomation'

export const getAutomation = (signal?: AbortSignal) => apiRequest<AutomationData>('/partners/automation', { auth: true, signal })
export const saveAutomation = (body: AutomationPatch) => apiRequest<AutomationData>('/partners/automation', { method: 'PUT', auth: true, body })

export const listGroups = (signal?: AbortSignal) => apiRequest<PartnerGroup[]>('/partners/groups', { auth: true, signal })
export const previewGroup = (body: { rules: GroupRules; people: string[] }, signal?: AbortSignal) =>
  apiRequest<{ count: number; members: GroupMember[] }>('/partners/groups/preview', { method: 'POST', auth: true, body, signal })
export const saveGroup = (id: string | null, body: { name: string; rules: GroupRules; people: string[] }) =>
  apiRequest<PartnerGroup>(id ? `/partners/groups/${encodeURIComponent(id)}` : '/partners/groups', { method: id ? 'PUT' : 'POST', auth: true, body })
export const deleteGroup = (id: string) => apiRequest<{ _id: string }>(`/partners/groups/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true })
