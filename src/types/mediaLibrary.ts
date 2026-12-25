export interface MediaFolder {
  _id: string
  name: string
  updatedAt: string
  files: number
  size: number
}

export interface MediaFileProduct {
  _id: string
  nameEn: string
  nameAr: string
}

export type MediaSource = 'store' | 'partners'

/** A video shared with every partner in the knowledge center. */
export interface MediaShare {
  _id: string
  product: MediaFileProduct | null
  titleAr: string
  titleEn: string
}

/** A file of the library, kept on our own server: the store's own video, or a partner's work. */
export interface MediaFile {
  _id: string
  source: MediaSource
  /** The store's folder; partner work has none. */
  folder: string | null
  /** The partner work this file belongs to. */
  content: string | null
  partner: { _id: string; name: string } | null
  /** Name of the campaign or batch the work was for. */
  task: string | null
  /** The team has not reviewed this work yet. */
  waiting: boolean
  name: string
  mime: string
  size: number
  width: number | null
  height: number | null
  duration: number | null
  /** H.265 video: many shoppers' browsers cannot play it. */
  hevc: boolean
  createdAt: string
  /** Signed for a few hours; relative to the API. */
  url: string
  poster: string | null
  products: MediaFileProduct[]
  /** Campaigns and batches this picture is the cover of. */
  covers: { _id: string; kind: 'campaign' | 'batch'; titleAr: string; titleEn: string }[]
  shared: MediaShare | null
}

export interface MediaUploadState {
  _id: string
  folder: string | null
  content: string | null
  name: string
  size: number
  received: number
  lastPieceAt: string
}

export type ProductVideoKind = 'ugc' | 'promo'

/** A video on a product, as the dashboard edits it. */
export interface AdminProductVideo {
  file: string
  kind: ProductVideoKind
  titleAr: string
  titleEn: string
  isVisible: boolean
  name: string
  url: string
  poster: string | null
  duration: number | null
  hevc: boolean
}
