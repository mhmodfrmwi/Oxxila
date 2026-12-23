// src/types/partnerKnowledge.ts — the knowledge center, as a reader gets it.
export type KnowledgeVisibility = 'partners' | 'team' | 'hidden'
export const KNOWLEDGE_SECTIONS = ['products', 'usage', 'safety', 'orders', 'partnership', 'content'] as const
export type KnowledgeSection = (typeof KNOWLEDGE_SECTIONS)[number]
export const TEMPLATE_FORMATS = ['post', 'reel', 'story', 'idea'] as const
export type TemplateFormat = (typeof TEMPLATE_FORMATS)[number]

/** Same ids as the backend's constants/howTopics.js. */
export const HOW_TOPICS = ['start', 'commission', 'campaigns', 'products', 'challenges', 'deliveries', 'money', 'levels'] as const
export type HowTopic = (typeof HOW_TOPICS)[number]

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
  /** Also shown under this «how it works» guide. */
  topic?: HowTopic | null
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
  /** The picture. None for a video. */
  url: string | null
  /** A store video shared with the partners; signed addresses, relative to the API. */
  video?: { url: string; poster: string | null; duration: number | null; hevc: boolean }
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

export interface HowPicture {
  url: string
  width: number | null
  height: number | null
}

export interface HowStep {
  /** What a «؟» on the dashboard points at. */
  key: string
  titleAr: string
  titleEn: string
  textAr: string
  textEn: string
  imageAr: HowPicture | null
  imageEn: HowPicture | null
}

/** How one part of the programme works. */
export interface HowGuide {
  _id: string
  topic: HowTopic
  titleAr: string
  titleEn: string
  introAr: string
  introEn: string
  steps: HowStep[]
  exampleAr: string
  exampleEn: string
  mistakes: BiLine[]
  questions: KnowledgeEntry[]
  visibility: KnowledgeVisibility
}
export type HowCard = Pick<HowGuide, 'topic' | 'titleAr' | 'titleEn' | 'introAr' | 'introEn' | 'visibility'> & { steps?: number }

export interface KnowledgeOverview {
  how: HowCard[]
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
  how: HowCard[]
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

export type ManagedHow = Omit<HowGuide, 'questions' | keyof ManagedFields> & ManagedFields
export type HowPayload = Omit<ManagedHow, '_id' | 'order' | 'topic'>

export type EntryPayload = Omit<ManagedEntry, '_id' | 'order'>
export type GuidePayload = Omit<ManagedGuide, '_id' | 'order' | 'product'>
export type MediaPayload = Pick<ManagedMedia, 'product' | 'titleAr' | 'titleEn' | 'keywords' | 'visibility'>
