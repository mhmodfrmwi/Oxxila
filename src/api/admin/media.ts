// The store's media library: folders, videos, and uploading in pieces (see lib/mediaUploads.ts).
import { API_BASE_URL } from '../../config/api'
import { ApiError, apiRequest, getAccessToken } from '../../lib/api'
import type { AdminProductVideo, MediaFile, MediaFolder, MediaSource, MediaUploadState, ProductVideoKind } from '../../types/mediaLibrary'

type Opt = { signal?: AbortSignal }
const id = encodeURIComponent

export const mediaUrl = (path: string) => `${API_BASE_URL}${path}`

/** A store picture at an address that never expires. */
export const pictureAddress = (file: string) => mediaUrl(`/media/pictures/${id(file)}`)

export const getMediaFolders = (o?: Opt) => apiRequest<MediaFolder[]>('/media/folders', { auth: true, signal: o?.signal })
/** A name that already exists gives that folder; with `product`, the folder that product already has. */
export const createMediaFolder = (name: string, product?: string) =>
  apiRequest<{ _id: string; name: string }>('/media/folders', { method: 'POST', auth: true, body: { name, product } })
export const renameMediaFolder = (folder: string, name: string) => apiRequest(`/media/folders/${id(folder)}`, { method: 'PUT', auth: true, body: { name } })
export const deleteMediaFolder = (folder: string) => apiRequest(`/media/folders/${id(folder)}`, { method: 'DELETE', auth: true })

export interface MediaFilesQuery {
  /** Every source this person may open, when left out. */
  source?: MediaSource
  folder?: string
  keyword?: string
  /** Only files made for this product. */
  product?: string
  used?: 'yes' | 'no'
  type?: 'picture' | 'video'
  /** Only videos a product can take. */
  pick?: boolean
  page?: number
}
export function getMediaFiles(params: MediaFilesQuery, o?: Opt) {
  const query = new URLSearchParams()
  for (const key of ['source', 'folder', 'product', 'used', 'type'] as const) if (params[key]) query.set(key, params[key])
  if (params.keyword?.trim()) query.set('keyword', params.keyword.trim())
  if (params.pick) query.set('pick', '1')
  query.set('page', String(params.page ?? 1))
  return apiRequest<{ files: MediaFile[]; total: number; page: number; pages: number }>(`/media/files?${query}`, { auth: true, signal: o?.signal })
}
export const updateMediaFile = (file: string, body: { name?: string; folder?: string }) => apiRequest<MediaFile>(`/media/files/${id(file)}`, { method: 'PUT', auth: true, body })
export const deleteMediaFile = (file: string) => apiRequest(`/media/files/${id(file)}`, { method: 'DELETE', auth: true })

/** Show a store video to every partner in the knowledge center, or change how it is shown there. */
export const shareMediaFile = (file: string, body: { product: string | null; titleAr: string; titleEn: string }) =>
  apiRequest<MediaFile>(`/media/files/${id(file)}/share`, { method: 'PUT', auth: true, body })
export const unshareMediaFile = (file: string) => apiRequest<MediaFile>(`/media/files/${id(file)}/share`, { method: 'DELETE', auth: true })
/** The signed address that saves the file instead of playing it. */
export const mediaDownloadUrl = (url: string) => `${mediaUrl(url)}&download=1`

export async function saveMediaPoster(file: string, picture: Blob) {
  const response = await fetch(mediaUrl(`/media/files/${id(file)}/poster`), {
    method: 'PUT',
    headers: { Authorization: `Bearer ${getAccessToken() ?? ''}`, 'Content-Type': 'image/jpeg' },
    credentials: 'include',
    body: picture,
  })
  if (!response.ok) throw new ApiError('Could not save the picture', response.status)
}

// ── Uploading ──
export interface StartUploadBody {
  /** Where it belongs: a store folder, or a partner's work. */
  folder?: string
  content?: string
  name: string
  size: number
  mime: string
  lastModified: number
  width?: number | null
  height?: number | null
  duration?: number | null
}
export const startMediaUpload = (body: StartUploadBody) =>
  apiRequest<{ upload: MediaUploadState; pieceBytes: number; maxFileMb: number }>('/media/uploads', { method: 'POST', auth: true, body })
export const getUnfinishedUploads = () => apiRequest<MediaUploadState[]>('/media/uploads', { auth: true })
export interface PieceResult {
  received: number
  file: MediaFile | null
}
export const getUploadState = (upload: string) => apiRequest<PieceResult>(`/media/uploads/${id(upload)}`, { auth: true })
export const cancelMediaUpload = (upload: string) => apiRequest(`/media/uploads/${id(upload)}`, { method: 'DELETE', auth: true })

/** Send one piece. XHR, because fetch cannot tell how much of a body has gone out. */
export function putPiece<T>(path: string, piece: Blob, onProgress: (sent: number) => void, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    // Stopped while the upload was still being opened: nothing would hear it later.
    if (signal.aborted) return reject(new DOMException('Stopped', 'AbortError'))
    const xhr = new XMLHttpRequest()
    const stop = () => xhr.abort()
    const lost = () => reject(new ApiError('Network error', 0))
    xhr.open('PUT', mediaUrl(path))
    xhr.setRequestHeader('Authorization', `Bearer ${getAccessToken() ?? ''}`)
    xhr.setRequestHeader('Content-Type', 'application/octet-stream')
    xhr.withCredentials = true
    xhr.timeout = 5 * 60_000
    xhr.upload.onprogress = (event) => onProgress(event.loaded)
    xhr.onerror = lost
    xhr.ontimeout = lost
    xhr.onabort = () => reject(new DOMException('Stopped', 'AbortError'))
    xhr.onload = () => {
      let payload: { message?: string; code?: string; details?: Record<string, unknown>; data?: T } = {}
      try {
        payload = JSON.parse(xhr.responseText)
      } catch {
        /* an Nginx error page */
      }
      if (xhr.status === 200 && payload.data) resolve(payload.data)
      else reject(new ApiError(payload.message ?? 'Upload failed', xhr.status, { code: xhr.status === 401 ? 'PIECE_AUTH' : payload.code, details: payload.details }))
    }
    xhr.onloadend = () => signal.removeEventListener('abort', stop)
    signal.addEventListener('abort', stop)
    xhr.send(piece)
  })
}
export const sendPiece = (upload: string, offset: number, piece: Blob, onProgress: (sent: number) => void, signal: AbortSignal) =>
  putPiece<PieceResult>(`/media/uploads/${id(upload)}?offset=${offset}`, piece, onProgress, signal)

// ── Videos of a product ──
export type ProductVideoInput = Pick<AdminProductVideo, 'file' | 'kind' | 'titleAr' | 'titleEn' | 'isVisible'>
export const getAdminProductVideos = (product: string, o?: Opt) => apiRequest<AdminProductVideo[]>(`/products/${id(product)}/videos`, { auth: true, signal: o?.signal })
export const saveProductVideos = (product: string, videos: ProductVideoInput[]) =>
  apiRequest<AdminProductVideo[]>(`/products/${id(product)}/videos`, { method: 'PUT', auth: true, body: { videos } })
export const addProductVideo = (product: string, file: string, kind: ProductVideoKind = 'ugc') =>
  apiRequest<AdminProductVideo[]>(`/products/${id(product)}/videos`, { method: 'POST', auth: true, body: { file, kind } })
