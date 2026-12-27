// src/api/settings.ts
import { apiRequest } from '../lib/api'
import type { PartnerBanners } from '../types/partnerHub'

/** Every storefront section has a dashboard show/hide switch (missing = shown). */
export interface ApiSectionVisibility {
  enabled?: boolean
}

export type ContactFieldKey = 'phone' | 'email' | 'location' | 'whatsapp'

export interface ApiContactSettings extends ApiSectionVisibility {
  /** Items hidden on the store (values are kept). */
  hiddenFields?: ContactFieldKey[]
  phone: string
  email: string
  location: string
  whatsapp: string
  whatsappDialCode: string
  whatsappUrl: string
}

export interface ApiSocialLinks {
  facebook: string
  twitter: string
  instagram: string
  linkedin: string
  youtube: string
  tiktok: string
}

export type ApiSocialSettings = ApiSocialLinks &
  ApiSectionVisibility & {
    /** Networks whose icon is hidden on the store (link kept). */
    hiddenNetworks?: Array<keyof ApiSocialLinks>
  }

export const SOCIAL_KEYS: Array<keyof ApiSocialLinks> = ['facebook', 'twitter', 'instagram', 'linkedin', 'youtube', 'tiktok']

export interface ApiInstagramPost {
  enabled?: boolean
  index: number
  image: string
  postUrl: string
  alt: string
}

export interface ApiHowItWorksStep {
  enabled?: boolean
  index: number
  title: string
  titleEn?: string
  titleAr?: string
  description: string
  descriptionEn?: string
  descriptionAr?: string
}

export interface ApiInstagramSettings extends ApiSectionVisibility {
  posts: ApiInstagramPost[]
}

export interface ApiHowItWorksSettings extends ApiSectionVisibility {
  title: string
  titleEn?: string
  titleAr?: string
  thumbnailImage: string
  videoUrl: string
  steps: ApiHowItWorksStep[]
}

export interface ApiUtilityBarPromo {
  enabled?: boolean
  index?: number
  title: string
  titleEn?: string
  titleAr?: string
  subtitle: string
  subtitleEn?: string
  subtitleAr?: string
}

export interface ApiUtilityBarSettings extends ApiSectionVisibility {
  promos: ApiUtilityBarPromo[]
  rotateIntervalSeconds: number
}

export const UTILITY_BAR_MAX_PROMOS = 8

/** Most photos in the footer Instagram grid (matches the server). */
export const INSTAGRAM_MAX_POSTS = 12

/** Most steps in the home page "How it works" section (matches the server). */
export const HOW_IT_WORKS_MAX_STEPS = 8

export function getContactSettings() {
  return apiRequest<ApiContactSettings>('/settings/contact')
}

export function sendContactMessage(body: {
  name: string
  email: string
  message: string
}) {
  return apiRequest<null>('/settings/contact/message', {
    method: 'POST',
    body,
  })
}

export function updateContactSettings(body: Partial<ApiContactSettings>) {
  return apiRequest<ApiContactSettings>('/settings/contact', {
    method: 'PUT',
    auth: true,
    body,
  })
}

export function getSocialSettings() {
  return apiRequest<ApiSocialSettings>('/settings/social')
}

export function updateSocialSettings(body: Partial<ApiSocialSettings>) {
  return apiRequest<ApiSocialSettings>('/settings/social', {
    method: 'PUT',
    auth: true,
    body,
  })
}

export interface ApiCertificateSettings extends ApiSectionVisibility {
  fileUrl: string
  titleEn: string
  titleAr: string
}

/** Ministry of Health certificate (public) — opened from the Docs "Authenticity Seal" button. */
export function getCertificateSettings() {
  return apiRequest<ApiCertificateSettings>('/settings/certificate')
}

export function updateCertificateSettings(payload: {
  enabled?: boolean
  titleEn?: string
  titleAr?: string
  file?: File | null
  removeFile?: boolean
}) {
  const body = new FormData()
  if (payload.titleEn !== undefined) body.append('titleEn', payload.titleEn)
  if (payload.titleAr !== undefined) body.append('titleAr', payload.titleAr)
  if (payload.removeFile) body.append('removeFile', 'true')
  if (payload.enabled !== undefined) body.append('enabled', String(payload.enabled))
  if (payload.file) body.append('certificateFile', payload.file)
  return apiRequest<ApiCertificateSettings>('/settings/certificate', {
    method: 'PUT',
    auth: true,
    body,
  })
}

/** Older servers answered with the bare posts array. */
function toInstagramSettings(data: ApiInstagramSettings | ApiInstagramPost[] | null | undefined): ApiInstagramSettings {
  if (Array.isArray(data)) return { enabled: true, posts: data }
  return { enabled: data?.enabled !== false, posts: data?.posts ?? [] }
}

export async function getInstagramSettings() {
  const response = await apiRequest<ApiInstagramSettings | ApiInstagramPost[]>('/settings/instagram')
  return { ...response, data: toInstagramSettings(response.data) }
}

export async function updateInstagramSettings(
  posts: Array<{ enabled?: boolean; image?: string; postUrl?: string; alt?: string }>,
  imageFiles: Array<File | null>,
  enabled?: boolean,
) {
  const body = new FormData()
  body.append('posts', JSON.stringify(posts))
  if (enabled !== undefined) body.append('enabled', String(enabled))
  imageFiles.forEach((file, index) => {
    if (file) body.append(`instagramImage${index}`, file)
  })
  const response = await apiRequest<ApiInstagramSettings | ApiInstagramPost[]>('/settings/instagram', {
    method: 'PUT',
    auth: true,
    body,
  })
  return { ...response, data: toInstagramSettings(response.data) }
}

export function getHowItWorksSettings() {
  return apiRequest<ApiHowItWorksSettings>('/settings/how-it-works')
}

export function updateHowItWorksSettings(
  payload: {
    enabled?: boolean
    title?: string
    titleEn?: string
    titleAr?: string
    videoUrl?: string
    thumbnailImage?: string
    steps?: Array<{
      enabled?: boolean
      title?: string
      titleEn?: string
      titleAr?: string
      description?: string
      descriptionEn?: string
      descriptionAr?: string
    }>
  },
  thumbnailFile?: File | null,
) {
  if (thumbnailFile) {
    const body = new FormData()
    if (payload.titleEn !== undefined) body.append('titleEn', payload.titleEn)
    else if (payload.title !== undefined) body.append('title', payload.title)
    if (payload.titleAr !== undefined) body.append('titleAr', payload.titleAr)
    if (payload.videoUrl !== undefined) body.append('videoUrl', payload.videoUrl)
    if (payload.enabled !== undefined) body.append('enabled', String(payload.enabled))
    body.append('steps', JSON.stringify(payload.steps ?? []))
    body.append('thumbnailImage', thumbnailFile)
    return apiRequest<ApiHowItWorksSettings>('/settings/how-it-works', {
      method: 'PUT',
      auth: true,
      body,
    })
  }

  return apiRequest<ApiHowItWorksSettings>('/settings/how-it-works', {
    method: 'PUT',
    auth: true,
    body: payload,
  })
}

export function getUtilityBarSettings() {
  return apiRequest<ApiUtilityBarSettings>('/settings/utility-bar')
}

export function updateUtilityBarSettings(body: Partial<ApiUtilityBarSettings>) {
  return apiRequest<ApiUtilityBarSettings>('/settings/utility-bar', {
    method: 'PUT',
    auth: true,
    body,
  })
}

export const CONTENT_PAGE_SLUGS = [
  'about',
  'terms',
  'privacy',
  'refund-policy',
  'shipping-policy',
] as const

export type ContentPageSlug = (typeof CONTENT_PAGE_SLUGS)[number]

export interface ApiContentPageSectionItem {
  title: string
  description: string
  titleAr?: string
  descriptionAr?: string
}

export interface ApiContentPageSection {
  key: string
  title: string
  subtitle: string
  body: string
  items: ApiContentPageSectionItem[]
  buttonLabel: string
  titleAr?: string
  subtitleAr?: string
  bodyAr?: string
  buttonLabelAr?: string
}

export interface ApiContentPageListItem {
  slug: ContentPageSlug
  title: string
  subtitle: string
  titleAr?: string
  subtitleAr?: string
  isPublished: boolean
  updatedAt?: string
}

export interface ApiContentPage extends ApiContentPageListItem {
  sections: ApiContentPageSection[]
}

export type ContentPageSectionPayload = {
  key: string
  title: string
  subtitle?: string
  body: string
  items?: ApiContentPageSectionItem[]
  buttonLabel?: string
}

export function listContentPages(includeDrafts = false) {
  const query = includeDrafts ? '?includeDrafts=true' : ''
  return apiRequest<ApiContentPageListItem[]>(`/settings/pages${query}`, {
    auth: includeDrafts,
  })
}

/** Several complete pages in one request (the Docs page needs four). */
export function getContentPagesBundle(slugs: readonly ContentPageSlug[]) {
  return apiRequest<ApiContentPage[]>(
    `/settings/pages?full=true&slugs=${encodeURIComponent(slugs.join(','))}`,
  )
}

export function getContentPage(slug: ContentPageSlug, auth = false) {
  return apiRequest<ApiContentPage>(`/settings/pages/${encodeURIComponent(slug)}`, {
    auth,
  })
}

export function updateContentPage(
  slug: ContentPageSlug,
  payload: {
    title?: string
    subtitle?: string
    isPublished?: boolean
    sections?: ContentPageSectionPayload[]
  },
) {
  return apiRequest<ApiContentPage>(`/settings/pages/${encodeURIComponent(slug)}`, {
    method: 'PUT',
    auth: true,
    body: payload,
  })
}

export interface ApiDeliverySettings {
  messageEn: string
  messageAr: string
  minDays: number
  maxDays: number
}

/** General delivery-time note (public) — shown on confirmation/tracking; editable in the dashboard. */
export function getDeliverySettings() {
  return apiRequest<ApiDeliverySettings>('/settings/delivery')
}

export function updateDeliverySettings(body: Partial<ApiDeliverySettings>) {
  return apiRequest<ApiDeliverySettings>('/settings/delivery', {
    method: 'PUT',
    auth: true,
    body,
  })
}

// ── Partners programme banners ──
export const getPartnerBanners = () => apiRequest<PartnerBanners>('/settings/partner-banners')

/** Pictures go as files; `image: ''` in a section goes back to the built-in one. */
export function updatePartnerBanners(banners: PartnerBanners, images: { home?: File | null; page?: File | null }) {
  const body = new FormData()
  body.append('banners', JSON.stringify(banners))
  if (images.home) body.append('homeImage', images.home)
  if (images.page) body.append('pageImage', images.page)
  return apiRequest<PartnerBanners>('/settings/partner-banners', { method: 'PUT', auth: true, body })
}

// ── SEO and tracking ──
export type SeoTextField = 'titleAr' | 'titleEn' | 'descriptionAr' | 'descriptionEn' | 'h1Ar' | 'h1En'
export type SeoTexts = Record<SeoTextField, string>
export interface ApiSeoSettings {
  shareImage: string
  pages: Array<{ key: string; path: string; values: SeoTexts; defaults: SeoTexts }>
  tracking: {
    metaPixelEnabled: boolean
    metaPixelId: string
    metaTestEventCode: string
    ga4Id: string
    gtmId: string
    googleVerification: string
    capiConnected: boolean
  }
}

/** GET /api/v1/settings/seo */
export const getSeoSettings = () => apiRequest<ApiSeoSettings>('/settings/seo', { auth: true })

/** PUT /api/v1/settings/seo */
export const updateSeoSettings = (body: {
  shareImage: string
  pages: Array<{ key: string } & SeoTexts>
  tracking: Omit<ApiSeoSettings['tracking'], 'capiConnected'>
}) => apiRequest<ApiSeoSettings>('/settings/seo', { method: 'PUT', auth: true, body })
