// src/types/partnerKnowledge.ts — the knowledge center, as a reader gets it.
export type KnowledgeVisibility = 'partners' | 'team' | 'hidden'
export const KNOWLEDGE_SECTIONS = ['products', 'usage', 'safety', 'orders', 'partnership', 'content'] as const
export type KnowledgeSection = (typeof KNOWLEDGE_SECTIONS)[number]
export const TEMPLATE_FORMATS = ['post', 'reel', 'story', 'idea'] as const
export type TemplateFormat = (typeof TEMPLATE_FORMATS)[number]

export interface KnowledgeProduct {
  _id: string
  slug: string
  nameEn: string
  nameAr: string
  image: string | null
  /** Has a guide this reader can open. */
  open: boolean
}

export interface KnowledgeProductCard extends KnowledgeProduct {
  price: number
  salePrice: number | null
  taglineAr: string
  taglineEn: string
}

export interface KnowledgeEntry {
  _id: string
  kind: 'faq' | 'template'
  section: KnowledgeSection | null
  format: TemplateFormat | null
  product: KnowledgeProduct | null
  titleAr: string
  titleEn: string
  bodyAr: string
  bodyEn: string
  featured: boolean
  visibility: KnowledgeVisibility
}

export interface KnowledgeMedia {
  _id: string
  product: KnowledgeProduct | null
  titleAr: string
  titleEn: string
  url: string
  width: number | null
  height: number | null
  bytes: number | null
  visibility: KnowledgeVisibility
}

export interface BiLine {
  ar: string
  en: string
}

export interface GuideIngredient {
  nameAr: string
  nameEn: string
  textAr: string
  textEn: string
}

export const GUIDE_LISTS = ['forWho', 'notFor', 'steps', 'cautions', 'say', 'dontSay'] as const
export type GuideList = (typeof GUIDE_LISTS)[number]

export type KnowledgeGuide = Record<GuideList, BiLine[]> & {
  nameAr: string
  nameEn: string
  taglineAr: string
  taglineEn: string
  summaryAr: string
  summaryEn: string
  routineAr: string
  routineEn: string
  ingredients: GuideIngredient[]
  visibility: KnowledgeVisibility
}

export interface KnowledgeOverview {
  products: KnowledgeProductCard[]
  faqs: KnowledgeEntry[]
  templates: KnowledgeEntry[]
  media: KnowledgeMedia[]
  counts: { products: number; faqs: number; templates: number; media: number }
}

export interface KnowledgeProductPage {
  product: KnowledgeProductCard & { compositionEn: string; compositionAr: string; advantagesEn: string; advantagesAr: string }
  guide: KnowledgeGuide
  faqs: KnowledgeEntry[]
  templates: KnowledgeEntry[]
  media: KnowledgeMedia[]
}

export interface KnowledgeResults {
  faqs: KnowledgeEntry[]
  products: KnowledgeProductCard[]
  media: KnowledgeMedia[]
  templates: KnowledgeEntry[]
}

// ── What the team edits ──

interface ManagedFields {
  _id: string
  order: number
  keywords: string[]
  visibility: KnowledgeVisibility
}

/** The product's id only; its name comes from the products list. */
export type ManagedEntry = Omit<KnowledgeEntry, 'product' | keyof ManagedFields> & ManagedFields & { product: string | null }
export type ManagedMedia = Omit<KnowledgeMedia, 'product' | keyof ManagedFields> & ManagedFields & { product: string | null }
export type ManagedGuide = KnowledgeGuide & ManagedFields & { product: string }
export interface ManagedProduct {
  product: Omit<KnowledgeProductCard, 'taglineAr' | 'taglineEn'>
  guide: ManagedGuide | null
}

export type EntryPayload = Omit<ManagedEntry, '_id' | 'order'>
export type GuidePayload = Omit<ManagedGuide, '_id' | 'order' | 'product'>
export type MediaPayload = Pick<ManagedMedia, 'product' | 'titleAr' | 'titleEn' | 'keywords' | 'visibility'>
