// Uploads to the media library. They live outside React, so they go on while the team moves between
// dashboard pages. A file goes up in pieces; after a cut, a pause or a closed browser, the server says
// how much it has and the upload goes on from there.
import { useSyncExternalStore } from 'react'
import {
  addProductVideo,
  cancelMediaUpload,
  createMediaFolder,
  getUnfinishedUploads,
  getUploadState,
  saveMediaPoster,
  sendPiece,
  startMediaUpload,
} from '../api/admin/media'
import type { MediaFile, ProductVideoKind } from '../types/mediaLibrary'
import { ApiError } from './api'
import { readPicture, readVideo } from './videoFrame'

export type UploadStatus = 'waiting' | 'uploading' | 'reconnecting' | 'paused' | 'needsFile' | 'failed' | 'done'

export interface UploadTarget {
  product: string
  productName: string
  kind: ProductVideoKind
}

/** Where a file is kept: a folder of the store, or a partner's work. */
export type UploadPlace = { folder: string } | { content: string }

export interface UploadItem {
  key: string
  name: string
  size: number
  sent: number
  status: UploadStatus
  /** Bytes per second, while uploading. */
  speed: number
  place: UploadPlace
  uploadId?: string
  error?: string
  /** The product the video goes on once it is up. */
  target?: UploadTarget
  /** It is in the library but could not be put on the product. */
  targetError?: string
  result?: MediaFile
}

const PIECE = 2 * 1024 * 1024
const MAX_WAIT = 30_000
/** The store's folders take pictures too: campaign covers. */
export const LIBRARY_ACCEPT = 'video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm,image/jpeg,image/png,image/webp'
export const PICTURE_ACCEPT = 'image/jpeg,image/png,image/webp'
export const VIDEO_ACCEPT = 'video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm'

let items: readonly UploadItem[] = []
const files = new Map<string, File>()
const stops = new Map<string, AbortController>()
const watchers = new Set<() => void>()
const doneWatchers = new Set<(item: UploadItem) => void>()
let running = false

function emit(next: readonly UploadItem[]) {
  items = next
  watchers.forEach((watch) => watch())
}
const find = (key: string) => items.find((item) => item.key === key)
const patch = (key: string, change: Partial<UploadItem>) => emit(items.map((item) => (item.key === key ? { ...item, ...change } : item)))

export function useMediaUploads() {
  return useSyncExternalStore(
    (watch) => {
      watchers.add(watch)
      return () => watchers.delete(watch)
    },
    () => items,
  )
}

/** Called with each upload that reaches the library. */
export function onUploadDone(watch: (item: UploadItem) => void) {
  doneWatchers.add(watch)
  return () => {
    doneWatchers.delete(watch)
  }
}

const TYPES: Record<string, string> = { mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm' }
/** Some systems give no type for a .mov, so the name decides. */
export const videoType = (file: File) => {
  if (Object.values(TYPES).includes(file.type)) return file.type
  return TYPES[file.name.split('.').pop()?.toLowerCase() ?? ''] ?? null
}

const PICTURES = PICTURE_ACCEPT.split(',')
export const isPictureFile = (file: File) => PICTURES.includes(file.type)
/** The type a file is sent as, or null when it cannot go there: only a folder of the store takes pictures. */
const typeFor = (file: File, place: UploadPlace, target?: UploadTarget) => ('folder' in place && !target && isPictureFile(file) ? file.type : videoType(file))

export const isVideoFile = (file: File) => videoType(file) !== null

export const isStopped = (error: unknown) => error instanceof DOMException && error.name === 'AbortError'
/** Worth trying again on its own: the connection, a restart of the server, an access token to renew. */
export const isPassing = (error: unknown) => {
  if (!(error instanceof ApiError)) return error instanceof TypeError // fetch without a connection
  const status = error.statusCode ?? 0
  return status === 0 || status === 408 || status === 429 || (status >= 500 && status !== 507) || ['UPLOAD_BUSY', 'PIECE_AUTH'].includes(error.code ?? '')
}

/** Wait a while, or until the connection is back. */
export function pause(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const end = () => {
      window.clearTimeout(timer)
      window.removeEventListener('online', back)
      signal.removeEventListener('abort', stop)
    }
    const back = () => {
      end()
      resolve()
    }
    const stop = () => {
      end()
      reject(new DOMException('Stopped', 'AbortError'))
    }
    const timer = window.setTimeout(back, ms)
    window.addEventListener('online', back)
    signal.addEventListener('abort', stop)
    if (signal.aborted) stop()
  })
}

async function send(key: string, file: File, signal: AbortSignal): Promise<MediaFile> {
  const facts = await (isPictureFile(file) ? readPicture(file) : readVideo(file))
  let uploadId: string | undefined
  let pieceBytes = PIECE
  let sent = 0
  let misses = 0
  let lost = false

  for (;;) {
    if (signal.aborted) throw new DOMException('Stopped', 'AbortError')
    try {
      if (!uploadId) {
        const { data } = await startMediaUpload({
          ...find(key)!.place,
          name: file.name.slice(0, 200),
          size: file.size,
          mime: isPictureFile(file) ? file.type : videoType(file)!,
          lastModified: file.lastModified,
          width: facts.width,
          height: facts.height,
          duration: facts.duration,
        })
        uploadId = data!.upload._id
        pieceBytes = data!.pieceBytes
        sent = data!.upload.received
        lost = false
        const same = uploadId
        // This one was waiting for its file to be picked again.
        emit(items.filter((item) => item.key === key || item.uploadId !== same || item.status !== 'needsFile'))
      }
      let result: MediaFile | null = null
      if (lost || sent >= file.size) {
        const { data } = await getUploadState(uploadId)
        sent = data!.received
        result = data!.file
        lost = false
      }
      patch(key, { uploadId, status: 'uploading', sent, error: undefined })
      if (!result) {
        const from = sent
        const began = performance.now()
        const { file: finished, received } = await sendPiece(
          uploadId,
          from,
          file.slice(from, from + pieceBytes),
          (part) => patch(key, { sent: Math.min(from + part, file.size), speed: (part / Math.max(performance.now() - began, 1)) * 1000 }),
          signal,
        )
        sent = received
        result = finished
      }
      misses = 0
      patch(key, { sent })
      if (result) {
        if (facts.picture) await saveMediaPoster(result._id, facts.picture).catch(() => undefined)
        return result
      }
    } catch (error) {
      if (isStopped(error)) throw error
      const code = error instanceof ApiError ? error.code : undefined
      if (code === 'WRONG_OFFSET' && misses < 5) {
        misses += 1
        lost = true
      } else if (code === 'UPLOAD_GONE' && misses < 5) {
        misses += 1
        uploadId = undefined
      } else if (isPassing(error)) {
        lost = true
        patch(key, { status: 'reconnecting', speed: 0 })
        await pause(Math.min(1000 * 2 ** misses, MAX_WAIT), signal)
        misses += 1
      } else throw error
    }
  }
}

/** One file at a time: two at once only make each other slower. */
async function run() {
  if (running) return
  running = true
  try {
    for (;;) {
      const next = items.find((item) => item.status === 'waiting')
      const file = next && files.get(next.key)
      if (!next || !file) break
      const stop = new AbortController()
      stops.set(next.key, stop)
      patch(next.key, { status: 'uploading', error: undefined })
      try {
        const result = await send(next.key, file, stop.signal)
        let targetError: string | undefined
        const target = find(next.key)?.target
        if (target) {
          try {
            await addProductVideo(target.product, result._id, target.kind)
          } catch (error) {
            targetError = error instanceof Error ? error.message : 'failed'
          }
        }
        files.delete(next.key)
        patch(next.key, { status: 'done', sent: next.size, speed: 0, result, targetError })
        const finished = find(next.key)
        if (finished) doneWatchers.forEach((watch) => watch(finished))
      } catch (error) {
        if (isStopped(error)) patch(next.key, { status: 'paused', speed: 0 })
        else patch(next.key, { status: 'failed', speed: 0, error: error instanceof Error ? error.message : undefined })
      } finally {
        stops.delete(next.key)
      }
    }
  } finally {
    running = false
  }
}

let nextKey = 0
/** Queue files. Returns the names of those this place does not take. */
export function addUploads(list: readonly File[], place: UploadPlace, target?: UploadTarget): string[] {
  const refused = list.filter((file) => !typeFor(file, place, target)).map((file) => file.name)
  const added = list.filter((file) => typeFor(file, place, target)).map((file): UploadItem => {
    const key = `upload-${(nextKey += 1)}`
    files.set(key, file)
    return { key, name: file.name, size: file.size, sent: 0, status: 'waiting', speed: 0, place, target }
  })
  emit([...items, ...added])
  void run()
  return refused
}

/** Send videos straight to a product's page. They are kept in a folder named after it. */
export async function addProductUploads(list: readonly File[], target: UploadTarget) {
  const { data } = await createMediaFolder(target.productName.trim().slice(0, 80), target.product)
  return addUploads(list, { folder: data!._id }, target)
}

export const pauseUpload = (key: string) => {
  const stop = stops.get(key)
  if (stop) stop.abort()
  else patch(key, { status: 'paused' })
}

export function resumeUpload(key: string) {
  patch(key, { status: 'waiting', error: undefined })
  void run()
}

/** Give an unfinished upload from an earlier visit its file back. False when it is not the same file. */
export function giveFile(key: string, file: File): boolean {
  const item = find(key)
  if (!item || file.size !== item.size || file.name.slice(0, 200) !== item.name || !typeFor(file, item.place, item.target)) return false
  files.set(key, file)
  resumeUpload(key)
  return true
}

export async function cancelUpload(key: string) {
  const item = find(key)
  stops.get(key)?.abort()
  files.delete(key)
  emit(items.filter((row) => row.key !== key))
  if (item?.uploadId && item.status !== 'done') await cancelMediaUpload(item.uploadId).catch(() => undefined)
}

export const clearFinishedUploads = () => emit(items.filter((item) => item.status !== 'done'))

/** Show the uploads this person left unfinished in an earlier visit. */
export async function loadUnfinishedUploads() {
  const { data = [] } = await getUnfinishedUploads()
  const known = new Set(items.map((item) => item.uploadId))
  // One that is only now starting has no id here yet, but the same name and size.
  const starting = (name: string, size: number) => items.some((item) => !item.uploadId && item.name === name && item.size === size)
  const left = data.filter((row) => !known.has(row._id) && !starting(row.name, row.size))
  if (!left.length) return
  emit([
    ...left.map((row): UploadItem => ({ key: `left-${row._id}`, name: row.name, size: row.size, sent: row.received, status: 'needsFile', speed: 0, place: row.content ? { content: row.content } : { folder: row.folder! }, uploadId: row._id })),
    ...items,
  ])
}

window.addEventListener('beforeunload', (event) => {
  if (items.some((item) => ['uploading', 'reconnecting', 'waiting'].includes(item.status))) event.preventDefault()
})
