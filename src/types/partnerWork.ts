// src/types/partnerWork.ts — phase 4 partner endpoints (`/partners/me/campaigns|batches|products|gifts|pr-address`). Contract: phase4-api.md §7.

export type WorkType = 'campaign' | 'batch'
export type CampaignKind = 'content' | 'sales' | 'boost' | 'product'
export type WorkState = 'open' | 'closed' | 'running'
export type PrFormat = 'reel' | 'post' | 'stories3'

export type EntryStatus =
  | 'invited' | 'applied' | 'accepted' | 'next' | 'declined' | 'withdrawn' | 'invite_declined' | 'expired' | 'cancelled' | 'done'

export interface WorkMineRef {
  _id: string
  status: EntryStatus
  source: 'applied' | 'invited' | 'moved'
}

export interface WorkInvite {
  message: string
  reservedUntil: string
}

export interface WorkReward {
  cash: number
  bundle: { name: string; image: string | null; qty: number }[]
  /** Batch: how many products the partner picks from. */
  productChoice: number
}

export interface WorkBoost {
  extraRate: number
  products: { name: string; image: string | null }[]
  baseRate: number
  rate: number
}

/** One card of the campaigns list; the same shape comes back at the top of a detail. */
export interface WorkCard {
  _id: string
  type: WorkType
  kind: CampaignKind
  title: string
  desc: string
  titleAr: string
  titleEn: string
  descAr: string
  descEn: string
  coverImage: string | null
  reward: WorkReward
  places: number | null
  placesLeft: number | null
  applyUntil: string | null
  daysLeft: number | null
  resultAt: string | null
  shipAt: string | null
  boost: WorkBoost | null
  state: WorkState
  mine: WorkMineRef | null
  invite: WorkInvite | null
}

export type NextKind = 'result' | 'ship' | 'deliver' | 'done'

export interface MyWorkRow {
  _id: string
  type: WorkType
  /** The id to open: the campaign or the batch, not the entry. */
  ref?: string
  title: string
  titleAr: string
  titleEn: string
  reward: { cash: number; product: { name: string; image: string | null } | null }
  status: EntryStatus
  statusAt: string | null
  next: { kind: NextKind; at: string | null } | null
}

export interface CampaignsPayload {
  open: WorkCard[]
  closed: WorkCard[]
  invites: WorkCard[]
  mine: MyWorkRow[]
  counts: { open: number; mine: number }
  remind: { campaigns: boolean; batch: boolean }
}

export interface TimelineStep {
  key: 'applied' | 'review' | 'result' | 'ship' | 'deliver'
  at: string | null
  done: boolean
}

export interface PrAddressInfo {
  /** "مدينة نصر، القاهرة" */
  line: string
  phoneMasked: string
  set: boolean
}

export interface WorkProduct {
  _id: string
  name: string
  nameAr: string
  nameEn: string
  image: string | null
  tagline: string
  available: boolean
}

export interface BilingualLine {
  ar: string
  en: string
}

export interface PrIdea {
  hook: string
  shows: string
  why: string
  extra?: string
}

/** The partner's own entry (campaign) or request (batch), in full. */
export interface WorkMine extends WorkMineRef {
  pitch?: string
  adsConsent?: boolean
  idea?: PrIdea | null
  format?: PrFormat | null
  product?: string | { _id: string; name: string; image?: string | null } | null
  /** Why it was declined ("ملاحظة الفريق"). */
  reason?: string | null
  order?: string | { _id: string; status?: string; trackingNo?: string | null } | null
  needsAddress?: boolean
  receivedAt?: string | null
  deliverBy?: string | null
  invite?: WorkInvite | null
  timeline: TimelineStep[]
}

export interface WorkDetail extends WorkCard {
  goal: string
  goalAr?: string
  goalEn?: string
  /** Text lines, or `{ ar, en }` pairs; both are handled. */
  dos: (string | BilingualLine)[]
  donts: (string | BilingualLine)[]
  exampleUrl: string | null
  content: {
    types?: ('reel' | 'post' | 'story')[]
    count?: number
    minSeconds?: number | null
    maxSeconds?: number | null
    tag?: string
    adLabel?: boolean
    deliverDays?: number
    /** Batch. */
    min?: PrFormat
  } | null
  sales: { metric: 'orders' | 'sales'; target: number; days: number } | null
  ideas: (string | BilingualLine)[]
  products: WorkProduct[]
  deliverDays: number | null
  mine: WorkMine | null
  address: PrAddressInfo
}

export interface ApplyCampaignInput {
  pitch?: string
  adsConsent: true
}

export interface ApplyBatchInput {
  product: string
  format: PrFormat
  idea: PrIdea
  adsConsent: true
}

export interface InviteAnswer {
  accept: boolean
  adsConsent?: true
  product?: string
}

// ── Products ──

export type ProductStatus = 'preparing' | 'shipped' | 'delivered'

export interface ProductItem {
  name: string
  image: string | null
  qty: number
}

export interface ProductRow {
  /** The order id. */
  _id: string
  source: { kind: 'campaign' | 'batch' | 'gift'; ref: string; item?: string | null; title: string }
  items: ProductItem[]
  status: ProductStatus
  shipAt: string | null
  trackingNo: string | null
  expectedAt: string | null
  receivedAt: string | null
  deliverBy: string | null
  contentState: string | null
}

export interface GiftCard {
  _id: string
  items: ProductItem[]
  message: string
  createdAt: string
}

export interface MyProductsPayload {
  waiting: GiftCard[]
  onWay: ProductRow[]
  received: ProductRow[]
}

export interface TrackStep {
  key: 'address' | 'left' | 'onway' | 'received'
  at: string | null
  done: boolean
}

export interface TrackPayload extends ProductRow {
  steps: TrackStep[]
  address: PrAddressInfo
}

export interface GiftDetail extends GiftCard {
  address?: PrAddressInfo
}

// ── Address ──

export interface PrAddress {
  governorateId: string
  governorateName?: string
  districtId?: string | null
  districtName?: string
  addressLine: string
  phone: string
  isOther?: boolean
}

export interface PrAddressPayload {
  address: PrAddress | null
  line: string
  phoneMasked: string
}

export interface PrAddressInput {
  governorateId: string
  districtId?: string
  addressLine: string
  phone: string
  isOther?: boolean
}

// ── Home and shell ──

export interface TodoItem {
  kind: 'gift' | 'invite' | 'address' | 'deliver' | 'confirm_content' | 'changes'
  title: string
  ref: string
  /** For `deliver` and `changes`: campaign or batch task. */
  type?: 'campaign' | 'batch'
  until?: string | null
  /** For `deliver` and `changes`: what is owed ("ريل واحد"), its formats, and the product. `title` is the campaign. */
  need?: string
  formats?: ('reel' | 'post' | 'story')[]
  product?: string | null
}

export interface HomeBanner {
  kind: 'gift'
  product: string
}
