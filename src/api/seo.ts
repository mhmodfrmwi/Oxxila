import { apiRequest } from '../lib/api'

/** The page's search texts, built by the same code that writes them into the served HTML. */
export interface SeoMeta {
  /** Old address of a page that moved: where it lives now. */
  moved?: string
  title: string
  description: string
  h1: string
  lang: 'ar' | 'en'
  noindex?: boolean
  canonical?: string
  alternates?: Array<{ hreflang: string; href: string }>
  ogType?: string
  image?: string
  jsonLd?: unknown
}

export function getSeoMeta(path: string) {
  return apiRequest<SeoMeta>(`/seo/meta?path=${encodeURIComponent(path)}`)
}
