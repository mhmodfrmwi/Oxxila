// src/utils/partnerKnowledge.ts — texts and pictures of the knowledge center.
import type { KnowledgeMedia, KnowledgeProduct } from '../types/partnerKnowledge'

/** Keeps «SPF 50+» in its own order inside Arabic text, where the plus would jump to the other side. */
const keepPlus = (text: string) => text.replace(/(?:[A-Za-z]+ )?\d+\+/g, (m) => `\u2066${m}\u2069`)

/** The text in the reader's language, else the other one. */
export const inLang = (lang: string, ar?: string, en?: string) => (lang.startsWith('en') ? en || ar : keepPlus(ar || en || '')) ?? ''

/** The product's name without the brand in front: every product here is Oxxila's. */
export const productLabel = (lang: string, p: Pick<KnowledgeProduct, 'nameAr' | 'nameEn'>) => {
  const name = inLang(lang, p.nameAr, p.nameEn).replace(/^oxxila\s+/i, '')
  return name.charAt(0).toUpperCase() + name.slice(1)
}

/** Puts the partner's code in a ready text. Without a code (the team reading) the place stays marked. */
export const withCode = (text: string, code: string | null) => (code ? text.replace(/\{(?:الكود|code)\}/g, code) : text)

export const PICTURE_SIZES = ['original', 'portrait', 'square', 'story'] as const
export type PictureSize = (typeof PICTURE_SIZES)[number]
const RATIO: Record<Exclude<PictureSize, 'original'>, [number, number]> = { portrait: [4, 5], square: [1, 1], story: [9, 16] }

const isCloudinary = (url: string | null): url is string => Boolean(url?.includes('res.cloudinary.com') && url.includes('/image/upload/'))
export const sizesOf = (media: KnowledgeMedia): readonly PictureSize[] => (isCloudinary(media.url) ? PICTURE_SIZES : ['original'])

type Picture = Pick<KnowledgeMedia, 'url' | 'width' | 'height'>

/** How the picture becomes another shape: nearly the same shape is cropped, else its own edge color fills the rest. */
function shape(media: Picture, size: PictureSize) {
  if (size === 'original') return ''
  const [w, h] = RATIO[size]
  const target = w / h
  const now = media.width && media.height ? media.width / media.height : 1
  const close = Math.abs(now / target - 1) < 0.12
  return `${close ? 'c_fill,g_auto' : 'c_pad,b_auto:border'},ar_${w}:${h},w_1080`
}

const transform = (url: string, parts: string) => (parts ? url.replace('/image/upload/', `/image/upload/${parts}/`) : url)

/** The address that saves the picture as a file. */
export function pictureFile(media: KnowledgeMedia, size: PictureSize) {
  if (!isCloudinary(media.url)) return media.url ?? undefined
  const slug = media.product?.slug.replace(/^oxxila-/, '').slice(0, 40).replace(/-+$/, '') || 'brand'
  return transform(media.url, [`fl_attachment:oxxila-${slug}-${size}`, shape(media, size), size === 'original' ? '' : 'q_auto:best'].filter(Boolean).join(','))
}

export function picturePreview(media: Picture, size: PictureSize, width: number) {
  if (!isCloudinary(media.url)) return media.url ?? undefined
  const cut = shape(media, size)
  return transform(media.url, `${cut ? `${cut}/` : ''}f_auto,q_auto,w_${width}`)
}

/** A long strip such as a logo: shown whole in a square tile, where cropping would cut its name. */
export const isStrip = (media: Picture) => Boolean(media.width && media.height && (media.width / media.height > 2 || media.height / media.width > 2))

/** A screenshot in a guide, sharp on a phone's screen. */
export const howPicture = (url: string) => (isCloudinary(url) ? transform(url, 'f_auto,q_auto:good,w_750,c_limit') : url)
