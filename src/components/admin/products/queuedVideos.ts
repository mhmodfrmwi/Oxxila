// Videos chosen while a product is still being written.
import { addProductVideo } from '../../../api/admin/media'
import { addProductUploads, isVideoFile } from '../../../lib/mediaUploads'
import type { MediaFile, ProductVideoKind } from '../../../types/mediaLibrary'

export interface QueuedVideo {
  key: string
  name: string
  kind: ProductVideoKind
  /** From the library … */
  media?: MediaFile
  /** … or from this device, uploaded once the product is saved. */
  file?: File
  preview?: string
}

let nextKey = 0
const key = () => `queued-${(nextKey += 1)}`

export const queueLibrary = (files: readonly MediaFile[]) => files.map((media): QueuedVideo => ({ key: key(), name: media.name, kind: 'ugc', media }))
export const queueFiles = (files: readonly File[]) => ({
  added: files.filter(isVideoFile).map((file): QueuedVideo => ({ key: key(), name: file.name, kind: 'ugc', file, preview: URL.createObjectURL(file) })),
  refused: files.filter((file) => !isVideoFile(file)).map((file) => file.name),
})

/** Put them on the product that was just saved. Returns the names that did not go through. */
export async function attachQueued(queue: readonly QueuedVideo[], product: string, productName: string): Promise<string[]> {
  const lost: string[] = []
  for (const { media, name, kind } of queue) {
    if (media) await addProductVideo(product, media._id, kind).catch(() => lost.push(name))
  }
  for (const kind of ['ugc', 'promo'] as const) {
    const rows = queue.filter((video) => video.file && video.kind === kind)
    if (rows.length) await addProductUploads(rows.map((video) => video.file!), { product, productName, kind }).catch(() => lost.push(...rows.map((video) => video.name)))
  }
  queue.forEach((video) => video.preview && URL.revokeObjectURL(video.preview))
  return lost
}
