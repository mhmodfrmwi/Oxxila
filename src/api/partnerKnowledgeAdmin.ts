// src/api/partnerKnowledgeAdmin.ts — the team's editing of the knowledge center.
import { apiRequest } from '../lib/api'
import type {
  EntryPayload, GuidePayload, HowPayload, KnowledgeEntry, KnowledgeVisibility, ManagedEntry, ManagedGuide, ManagedHow, ManagedMedia, ManagedProduct, MediaPayload,
} from '../types/partnerKnowledge'

const BASE = '/partners/knowledge'
const send = <T,>(method: 'POST' | 'PUT' | 'DELETE', path: string, body?: unknown) => apiRequest<T>(`${BASE}${path}`, { method, auth: true, body })

export type KnowledgeList = 'entries' | 'media' | 'guides' | 'how'

export const getManagedEntries = (kind: KnowledgeEntry['kind'], signal?: AbortSignal) =>
  apiRequest<ManagedEntry[]>(`${BASE}/entries?kind=${kind}`, { auth: true, signal })
export const createEntry = (body: EntryPayload) => send<ManagedEntry>('POST', '/entries', body)
export const updateEntry = (id: string, body: Partial<Omit<EntryPayload, 'kind'>>) => send<ManagedEntry>('PUT', `/entries/${id}`, body)

export const getManagedProducts = (signal?: AbortSignal) => apiRequest<ManagedProduct[]>(`${BASE}/guides`, { auth: true, signal })
export const saveGuide = (productId: string, body: Partial<GuidePayload>) => send<ManagedGuide>('PUT', `/guides/${productId}`, body)

export const getManagedHow = (signal?: AbortSignal) => apiRequest<ManagedHow[]>(`${BASE}/how`, { auth: true, signal })
export const saveHow = (id: string, body: Partial<HowPayload>) => send<ManagedHow>('PUT', `/how/${id}`, body)
export function uploadHowPicture(file: File) {
  const body = new FormData()
  body.append('image', file)
  return send<{ url: string }>('POST', '/how/picture', body)
}

export const getManagedMedia = (signal?: AbortSignal) => apiRequest<ManagedMedia[]>(`${BASE}/media`, { auth: true, signal })
export const updateMedia = (id: string, body: Partial<MediaPayload>) => send<ManagedMedia>('PUT', `/media/${id}`, body)

export interface PictureUpload {
  files: { file: File; width: number; height: number }[]
  product: string | null
  titleAr: string
  titleEn: string
  visibility: KnowledgeVisibility
}
export function uploadMedia({ files, product, titleAr, titleEn, visibility }: PictureUpload) {
  const body = new FormData()
  for (const { file } of files) body.append('images', file)
  body.append('sizes', JSON.stringify(files.map(({ width, height }) => ({ width, height }))))
  if (product) body.append('product', product)
  body.append('titleAr', titleAr)
  body.append('titleEn', titleEn)
  body.append('visibility', visibility)
  return send<ManagedMedia[]>('POST', '/media', body)
}

export const removeKnowledge = (list: KnowledgeList, id: string) => send<null>('DELETE', `/${list}/${id}`)
export const reorderKnowledge = (list: KnowledgeList, ids: string[]) => send<null>('POST', `/${list}/reorder`, { ids })
