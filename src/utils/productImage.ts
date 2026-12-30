/** Soft branded placeholder (bottle outline on lavender) when a product image URL is missing or fails to load. */
export const PRODUCT_IMAGE_PLACEHOLDER =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400' viewBox='0 0 400 400'%3E%3Crect width='400' height='400' fill='%23f1effa'/%3E%3Cg fill='none' stroke='%23c9c1ea' stroke-width='8' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='160' y='150' width='80' height='120' rx='18'/%3E%3Cpath d='M180 150v-22h40v22'/%3E%3Cpath d='M188 128v-14h24v14'/%3E%3C/g%3E%3C/svg%3E"

const CLOUDINARY_UPLOAD = '/image/upload/'

/**
 * Cloudinary originals can be several MB (e.g. 1254px PNGs shown at 220px). Ask the CDN for a
 * resized, auto-format (WebP/AVIF) copy instead; URLs that already carry a transformation, and
 * non-Cloudinary or vector images, are left untouched.
 */
export function optimizeImageUrl(url: string, width: number): string {
  if (!url.includes('res.cloudinary.com') || /\.(svg|gif)(\?|$)/i.test(url)) return url
  const at = url.indexOf(CLOUDINARY_UPLOAD)
  if (at === -1) return url
  const head = url.slice(0, at + CLOUDINARY_UPLOAD.length)
  const rest = url.slice(at + CLOUDINARY_UPLOAD.length)
  // A transformation segment looks like "w_300,c_fill" (contains "_" before any "/", no version "v123").
  if (/^[a-z]{1,3}_[^/]+\//i.test(rest)) return url
  return `${head}f_auto,q_auto,w_${width}/${rest}`
}

/** Widths of the product page's main photo. The API preloads the same set: src/services/seo/html.js. */
export const GALLERY_WIDTHS = [480, 720, 960, 1200]
export const GALLERY_SIZES = '(min-width: 1024px) 45vw, 90vw'

/** The shop banner's; preloaded by the API the same way. */
export const BANNER_WIDTHS = [480, 720, 960, 1400]
export const BANNER_SIZES = '(min-width: 1536px) 900px, min(828px, 96vw)'

/** The product cards'; the API preloads the listing's first two the same way. */
export const CARD_WIDTHS = [240, 360, 480, 800]
export const CARD_SIZES = '(min-width: 768px) 300px, (min-width: 400px) 44vw, 90vw'
export const RAIL_CARD_SIZES = '248px'

/** A cart line's photo is shown at 80 to 104px. */
export const CART_PHOTO_WIDTH = 320

/** The same photo at other widths, for `srcset`; undefined where the address can't be resized. */
export function resizedSrcSet(src: string, widths: readonly number[]): string | undefined {
  if (!/\/image\/upload\/f_auto,q_auto,w_\d+\//.test(src)) return undefined
  return widths.map((width) => `${resizedImageUrl(src, width)} ${width}w`).join(', ')
}

export function resizedImageUrl(src: string, width: number): string {
  return src.replace(/(\/image\/upload\/f_auto,q_auto,w_)\d+(?=\/)/, `$1${width}`)
}

export function resolveProductImageUrl(src: string | undefined | null, width = 800): string {
  const trimmed = src?.trim()
  return trimmed ? optimizeImageUrl(trimmed, width) : PRODUCT_IMAGE_PLACEHOLDER
}
