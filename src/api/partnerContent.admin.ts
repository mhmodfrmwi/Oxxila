// src/api/partnerContent.admin.ts — admin endpoints of phase 5: content review, deliveries, uploads, library, Meta and AI settings.
import { API_BASE_URL } from '../config/api'
import { apiRequest, ApiError, getAccessToken, type ApiResponse } from '../lib/api'
import type {
  ContentCard,
  ContentDetail,
  ContestData,
  ContestSettings,
  ContentSettings,
  ContentSettingsPatch,
  DeliveriesData,
  DeliveryTaskRow,
  FileMark,
  FolderData,
  LibraryBy,
  LibraryData,
  LooseData,
  MetaSyncResult,
  ProblemRow,
  ReviewData,
  StatKey,
  TaskKind,
  TestResult,
  TestWhat,
  UploadsData,
} from '../types/partnerContentAdmin'

const enc = encodeURIComponent
const B = '/partners/content'
type Opt = { signal?: AbortSignal }

function qs(params: Record<string, string | number | undefined | null>) {
  const s = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') s.set(k, String(v))
  const out = s.toString()
  return out ? `?${out}` : ''
}

// ── review ──
export const getReview = (p: { status?: string; source?: string; format?: string; page?: number }, o?: Opt) =>
  apiRequest<Omit<ReviewData, 'pagination'>>(`${B}/review${qs({ status: p.status, source: p.source, format: p.format, page: p.page, limit: 30 })}`, { auth: true, signal: o?.signal }).then(
    (r): ApiResponse<ReviewData> => ({ ...r, data: r.data ? { ...r.data, pagination: r.pagination as unknown as ReviewData['pagination'] } : undefined }),
  )
export const getContent = (id: string, o?: Opt) => apiRequest<ContentDetail>(`${B}/${enc(id)}`, { auth: true, signal: o?.signal })
export const updateContent = (id: string, body: { stats?: Partial<Record<StatKey, number | null>>; task?: { kind: TaskKind | 'none'; ref?: string; item?: string }; format?: 'reel' | 'post'; products?: string[] | null }) =>
  apiRequest<ContentCard>(`${B}/${enc(id)}`, { method: 'PUT', auth: true, body })
const post = (id: string, action: string, body?: unknown) => apiRequest<ContentCard>(`${B}/${enc(id)}/${action}`, { method: 'POST', auth: true, body })
export const approveContent = (id: string, saveFile?: boolean) => post(id, 'approve', saveFile === undefined ? {} : { saveFile })
export const requestChanges = (id: string, note: string) => post(id, 'changes', { note })
export const rejectContent = (id: string, note?: string) => post(id, 'reject', note ? { note } : {})
export const reopenContent = (id: string) => post(id, 'reopen')
export const markGone = (id: string) => post(id, 'gone')
export const setOwner = (id: string, partner: string, remember: boolean) => post(id, 'owner', { partner, remember })
/** This account is not that partner's after all. */
export const forgetAccount = (id: string) => post(id, 'owner/forget')
export const stillThere = (id: string) => post(id, 'still-there')
/** Asks Meta about this post now. */
export const metaRead = (id: string) => post(id, 'meta-read')
export const aiRead = (id: string) => post(id, 'ai-read')
export const aiTake = (id: string, stats: Partial<Record<StatKey, number>>) => post(id, 'ai-take', { stats })
export const claimFile = (id: string) => post(id, 'file/claim')
export const releaseFile = (id: string) => post(id, 'file/release')
export const fetchFile = (id: string) => post(id, 'file/fetch')
export const getLoose = (o?: Opt) => apiRequest<LooseData>(`${B}/loose`, { auth: true, signal: o?.signal })
export const ignoreLoose = (ids: string[]) => apiRequest<{ ignored: number }>(`${B}/loose/ignore`, { method: 'POST', auth: true, body: { ids } })
export const deleteContent = (id: string) => apiRequest<unknown>(`${B}/${enc(id)}`, { method: 'DELETE', auth: true })
export const askOriginal = (id: string) => post(id, 'file/ask-original')
export const markFile = (id: string, mark: FileMark | null) => post(id, 'file/mark', { mark })
export const rateContent = (id: string, stars: number | null) => apiRequest<{ rating: number | null }>(`${B}/${enc(id)}/rating`, { method: 'PUT', auth: true, body: { stars } })
export const getContest = (month: string | null, o?: Opt) => apiRequest<ContestData>(`/partners/contest${qs({ month: month ?? undefined })}`, { auth: true, signal: o?.signal })
export const saveContest = (body: Partial<ContestSettings>) => apiRequest<ContestSettings>('/partners/contest/settings', { method: 'PUT', auth: true, body })
export const approveWinner = (month: string, content: string) => apiRequest<{ month: string; prize: number }>(`/partners/contest/${enc(month)}/winner`, { method: 'POST', auth: true, body: { content } })
export const noFileNeeded = (id: string) => post(id, 'file/not-needed')

// ── deliveries ──
export const getDeliveryTasks = (lang: string, o?: Opt) => apiRequest<DeliveryTaskRow[]>(`${B}/deliveries/tasks${qs({ lang: lang === 'en' ? 'en' : 'ar' })}`, { auth: true, signal: o?.signal })
export const getDeliveries = (kind: TaskKind, ref: string, lang: string, o?: Opt) =>
  apiRequest<DeliveriesData>(`${B}/deliveries${qs({ kind, ref, lang: lang === 'en' ? 'en' : 'ar' })}`, { auth: true, signal: o?.signal })
/** Owner picker search that only needs partnerContent (no money). */
export const searchContentPartners = (q: string) =>
  apiRequest<{ _id: string; name: string; code: string | null }[]>(`${B}/partners${qs({ q })}`, { auth: true })
export const extendTask = (kind: TaskKind, item: string, days: number, note?: string) =>
  apiRequest<unknown>(`${B}/tasks/${kind}/${enc(item)}/extend`, { method: 'POST', auth: true, body: { days, ...(note ? { note } : {}) } })
export const remindTask = (kind: TaskKind, item: string) => apiRequest<unknown>(`${B}/tasks/${kind}/${enc(item)}/remind`, { method: 'POST', auth: true })
export const missedTask = (kind: TaskKind, item: string) => apiRequest<unknown>(`${B}/tasks/${kind}/${enc(item)}/missed`, { method: 'POST', auth: true })
export const answerProblem = (kind: TaskKind, item: string, action: 'resend' | 'cancel', note: string) =>
  apiRequest<unknown>(`${B}/tasks/${kind}/${enc(item)}/problem`, { method: 'POST', auth: true, body: { action, note } })
export const getProblems = (state: 'open' | 'all' = 'open', o?: Opt) => apiRequest<ProblemRow[]>(`${B}/problems${qs({ state })}`, { auth: true, signal: o?.signal })

// ── uploads and library ──
export const getUploads = (o?: Opt) => apiRequest<UploadsData>(`${B}/uploads`, { auth: true, signal: o?.signal })
export const getLibrary = (by: LibraryBy, o?: Opt) => apiRequest<LibraryData>(`${B}/library${qs({ by })}`, { auth: true, signal: o?.signal })
export const getFolder = (by: LibraryBy, key: string, page: number, o?: Opt) =>
  apiRequest<Omit<FolderData, 'pagination'>>(`${B}/library/folder${qs({ by, key, page })}`, { auth: true, signal: o?.signal }).then(
    (r): ApiResponse<FolderData> => ({ ...r, data: r.data ? { ...r.data, pagination: r.pagination as unknown as FolderData['pagination'] } : undefined }),
  )

// ── settings ──
export const getContentSettings = (o?: Opt) => apiRequest<ContentSettings>(`${B}/settings`, { auth: true, signal: o?.signal })
export const saveContentSettings = (body: ContentSettingsPatch) => apiRequest<ContentSettings>(`${B}/settings`, { method: 'PUT', auth: true, body })
export const testConnection = (what: TestWhat) => apiRequest<TestResult>(`${B}/meta/test`, { method: 'POST', auth: true, body: { what } })
export const metaSync = () => apiRequest<MetaSyncResult>(`${B}/meta/sync`, { method: 'POST', auth: true })

// ── files (they need the auth header, so we fetch them ourselves) ──
/** `/api/v1/partners/content/files/:id` → absolute URL on the API base. */
export const fileHref = (url: string) => `${API_BASE_URL}${url.replace(/^\/api\/v1/, '')}`

async function authFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const run = () => fetch(fileHref(url), { ...init, headers: { ...(init.headers ?? {}), Authorization: `Bearer ${getAccessToken() ?? ''}` }, credentials: 'include' })
  const res = await run()
  if (!res.ok) {
    let message = 'Request failed'
    try {
      message = ((await res.json()) as { message?: string }).message ?? message
    } catch {
      /* not json */
    }
    throw new ApiError(message, res.status)
  }
  return res
}

export async function fetchBlobUrl(url: string, signal?: AbortSignal): Promise<string> {
  const res = await authFetch(url, { signal })
  return URL.createObjectURL(await res.blob())
}

function saveBlob(blob: Blob, name: string) {
  const href = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = href
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(href), 5000)
}

/** Download one file (original name) with the auth header. */
export async function downloadFile(file: { url: string; name: string }) {
  const res = await authFetch(`${file.url}${file.url.includes('?') ? '&' : '?'}download=1`)
  saveBlob(await res.blob(), file.name || 'file')
}

export async function downloadFolderZip(by: LibraryBy, key: string, name: string) {
  const res = await authFetch(`/api/v1${B}/library/folder/zip${qs({ by, key })}`)
  saveBlob(await res.blob(), `${name || 'folder'}.zip`)
}

/** Multipart POST with upload progress. Resolves with the parsed `data`. */
export function uploadWithProgress<T>(path: string, form: FormData, onProgress: (ratio: number) => void): Promise<ApiResponse<T>> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${API_BASE_URL}${path}`)
    xhr.setRequestHeader('Authorization', `Bearer ${getAccessToken() ?? ''}`)
    xhr.withCredentials = true
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total)
    xhr.onerror = () => reject(new ApiError('Network error', 0))
    xhr.onload = () => {
      let payload: (ApiResponse<T> & { code?: string; details?: Record<string, unknown> }) | null = null
      try {
        payload = JSON.parse(xhr.responseText)
      } catch {
        /* keep null */
      }
      if (xhr.status >= 200 && xhr.status < 300 && payload?.success !== false && payload) resolve(payload)
      else reject(new ApiError(payload?.message ?? 'Upload failed', xhr.status, { code: payload?.code, details: payload?.details }))
    }
    xhr.send(form)
  })
}

export const uploadContentFile = (id: string, file: File, onProgress: (r: number) => void) => {
  const f = new FormData()
  f.append('file', file)
  return uploadWithProgress<ContentCard>(`${B}/${enc(id)}/file`, f, onProgress)
}
