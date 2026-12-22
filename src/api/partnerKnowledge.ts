// src/api/partnerKnowledge.ts — reading the knowledge center, as a partner or as the team.
import { apiRequest } from '../lib/api'
import type { HowGuide, KnowledgeEntry, KnowledgeMedia, KnowledgeOverview, KnowledgeProductPage, KnowledgeResults } from '../types/partnerKnowledge'

export type KnowledgeReader = 'partner' | 'team'

const BASE: Record<KnowledgeReader, string> = { partner: '/partners/me/knowledge', team: '/partners/knowledge/browse' }
const read = <T,>(reader: KnowledgeReader, path: string, signal?: AbortSignal) => apiRequest<T>(`${BASE[reader]}${path}`, { auth: true, signal })

// Shared by whoever asks for the same page (see pageCache), so these are never cancelled.
export const getKnowledge = (reader: KnowledgeReader) => read<KnowledgeOverview>(reader, '')
export const getKnowledgeFaqs = (reader: KnowledgeReader) => read<KnowledgeEntry[]>(reader, '/faqs')
export const getKnowledgeTemplates = (reader: KnowledgeReader) => read<KnowledgeEntry[]>(reader, '/templates')
export const getKnowledgeHow = (reader: KnowledgeReader) => read<HowGuide[]>(reader, '/how')
export const getKnowledgeMedia = (reader: KnowledgeReader) => read<KnowledgeMedia[]>(reader, '/media')
export const getKnowledgeProduct = (reader: KnowledgeReader, slug: string) =>
  read<KnowledgeProductPage>(reader, `/products/${encodeURIComponent(slug)}`)
export const searchKnowledge = (reader: KnowledgeReader, q: string, signal?: AbortSignal) =>
  read<KnowledgeResults>(reader, `/search?q=${encodeURIComponent(q)}`, signal)
