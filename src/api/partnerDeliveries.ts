// src/api/partnerDeliveries.ts — «تسليماتي»: tasks, adding content, «هو ده؟», extend, problem, quit (phase 5).
import { putPiece } from './admin/media'
import { API_BASE_URL } from '../config/api'
import { ApiError, apiRequest, getAccessToken, type ApiResponse } from '../lib/api'
import type { AddContentInput, DeliveriesPayload, MyContent, ProblemKind, ShotFiles, TaskCard, TaskDetail, TaskKind } from '../types/partnerDeliveries'

const enc = encodeURIComponent
const post = <T>(path: string, body?: unknown) => apiRequest<T>(path, { method: 'POST', auth: true, body: body ?? {} })

/**
 * A multipart POST with upload progress (fetch has none). A 401 falls back to the normal request,
 * which refreshes the session and sends the same form again.
 */
function sendForm<T>(path: string, form: FormData, onProgress?: (percent: number) => void): Promise<ApiResponse<T>> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${API_BASE_URL}${path}`)
    xhr.withCredentials = true
    const token = getAccessToken()
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`)
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) onProgress(Math.round((event.loaded / event.total) * 100))
    }
    xhr.onerror = () => reject(new ApiError('Network error. Please try again.'))
    xhr.onload = () => {
      if (xhr.status === 401) {
        apiRequest<T>(path, { method: 'POST', auth: true, body: form }).then(resolve, reject)
        return
      }
      let payload: (ApiResponse<T> & { code?: string; details?: Record<string, unknown> }) | null
      try {
        payload = JSON.parse(xhr.responseText)
      } catch {
        payload = null
      }
      if (xhr.status >= 200 && xhr.status < 300 && payload?.success) {
        resolve(payload)
        return
      }
      reject(new ApiError(payload?.message || 'Something went wrong. Please try again.', xhr.status, {
        code: typeof payload?.code === 'string' ? payload.code : undefined,
        details: payload?.details && typeof payload.details === 'object' ? payload.details : undefined,
      }))
    }
    xhr.send(form)
  })
}

export const getMyDeliveries = () => apiRequest<DeliveriesPayload>('/partners/me/deliveries', { auth: true })
export const getMyDelivery = (kind: TaskKind, item: string) => apiRequest<TaskDetail>(`/partners/me/deliveries/${kind}/${enc(item)}`, { auth: true })

const shots = (form: FormData, input: ShotFiles) => {
  input.statShots?.forEach((file) => form.append('statShots', file))
  if (input.postShot) form.set('postShot', input.postShot)
}

export function addMyContent(input: AddContentInput, onProgress?: (percent: number) => void) {
  const form = new FormData()
  form.set('type', input.type)
  if (input.url) form.set('url', input.url.trim())
  if (input.type === 'post' && input.format) form.set('format', input.format)
  form.set('task', input.task === 'none' ? 'none' : JSON.stringify(input.task))
  shots(form, input)
  if (input.story) form.set('story', input.story)
  if (input.videoNext) form.set('videoNext', 'true')
  if (input.noFile) {
    form.set('noFile', input.noFile.reason)
    if (input.noFile.note.trim()) form.set('noFileNote', input.noFile.note.trim())
  }
  return sendForm<MyContent>('/partners/me/content', form, onProgress)
}

export const confirmMyContent = (id: string, answer: 'yes' | 'other' | 'no', task?: { kind: TaskKind; item: string }) =>
  post<MyContent>(`/partners/me/content/${enc(id)}/confirm`, { answer, ...(task ? { task } : {}) })

export function resubmitMyContent(id: string, input: { url?: string } & ShotFiles, onProgress?: (percent: number) => void) {
  const form = new FormData()
  if (input.url) form.set('url', input.url.trim())
  shots(form, input)
  return sendForm<MyContent>(`/partners/me/content/${enc(id)}/resubmit`, form, onProgress)
}

export const extendMyTask = (kind: TaskKind, item: string, reason?: string) =>
  post<TaskCard>(`/partners/me/deliveries/${kind}/${enc(item)}/extend`, reason ? { reason } : {})

export function reportTaskProblem(kind: TaskKind, item: string, input: { kind: ProblemKind; note?: string; photo?: File | null }, onProgress?: (percent: number) => void) {
  const form = new FormData()
  form.set('kind', input.kind)
  if (input.note?.trim()) form.set('note', input.note.trim())
  if (input.photo) form.set('photo', input.photo)
  return sendForm<TaskCard>(`/partners/me/deliveries/${kind}/${enc(item)}/problem`, form, onProgress)
}

export const quitMyTask = (kind: TaskKind, item: string, reason: string) =>
  post<{ ok: boolean }>(`/partners/me/deliveries/${kind}/${enc(item)}/quit`, { reason })

// ── The video itself, as it left the phone: in pieces, and it goes on after a cut ──
export type VideoUpload = { _id: string; done: false; size: number; received: number; pieceSize: number } | { _id: string; done: true }
export const startVideo = (content: string, body: { name: string; size: number; mime: string; lastModified: number }) =>
  post<VideoUpload>(`/partners/me/content/${enc(content)}/file`, body)
export const getVideoUpload = (upload: string) => apiRequest<VideoUpload>(`/partners/me/uploads/${enc(upload)}`, { auth: true })
export const sendVideoPiece = (upload: string, offset: number, piece: Blob, onProgress: (sent: number) => void, signal: AbortSignal) =>
  putPiece<VideoUpload>(`/partners/me/uploads/${enc(upload)}?offset=${offset}`, piece, onProgress, signal)
