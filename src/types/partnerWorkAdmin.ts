// src/types/partnerWorkAdmin.ts — admin side of phase 4: campaigns, PR batches, PR stock, gifts (contract: phase4-api.md §6).
// Money fields (cash, cost, amount, budget, used) are absent without the "partnerPayouts" permission, so they are optional.

import type { PanelPartner, PersonTier } from './partnerAdmin'
import type { ContentStatus } from './partnerContentAdmin'

export type CampaignKind = 'content' | 'sales' | 'boost'
export type CampaignStatus = 'draft' | 'review' | 'scheduled' | 'open' | 'closed' | 'running' | 'done' | 'cancelled'
export type ContentType = 'reel' | 'post' | 'story'
export type Audience = 'all' | 'minTier' | 'some'

export interface ProductRef {
  _id: string
  nameAr: string
  nameEn?: string
  image?: string | null
  price?: number
  /** Store stock. */
  stock?: number
  /** Units free in the store to give (a running campaign's or batch's own units are not included). */
  prLeft?: number
}

export interface PartnerRef {
  _id: string
  name: string
  code?: string
  tier?: { key: string; nameAr: string; nameEn: string } | null
  /** Delivered this month. */
  monthSales?: number
  instagram?: string | null
  followers?: number | null
  /** Phase 4: always null. */
  commitment?: { done: number; total: number } | null
  /** Posts on their own (no campaign) the team approved in the last 90 days. */
  ownPosts?: number
}

export interface Bilingual {
  ar: string
  en: string
}

export interface CampaignCounts {
  applied: number
  accepted: number
  declined: number
  undecided: number
  invited: number
}

export interface BundleLine {
  product: ProductRef
  qty: number
}

/** The exact object the partner card gets (contract §7 `campaignCard`). */
export interface CampaignCard {
  _id: string
  type: 'campaign' | 'batch'
  kind: 'content' | 'sales' | 'boost' | 'product'
  title?: string
  desc?: string
  titleAr: string
  titleEn: string
  descAr?: string
  descEn?: string
  coverImage?: string | null
  reward?: {
    cash?: number
    bundle?: { name: string; image?: string | null; qty: number }[]
    productChoice?: number
  }
  places?: number | null
  placesLeft?: number | null
  applyUntil?: string | null
  daysLeft?: number | null
  resultAt?: string | null
  shipAt?: string | null
  boost?: { extraRate: number; products: { name: string; image?: string | null }[]; baseRate?: number; rate?: number } | null
  state: 'open' | 'closed' | 'running'
}

export interface CampaignTasks {
  total: number
  done: number
  /** Got the product. */
  received: number
  /** Content waiting for the team's review. */
  review: number
  late: number
  /** The nearest date someone still has to deliver by. */
  nextBy: string | null
}

/** Someone who approves money has to agree before a campaign or a challenge goes live. */
export interface Approval {
  state: 'waiting' | 'approved' | 'returned'
  askedAt?: string | null
  note?: string
}
/** The most it may cost. null = no limit. */
export interface CampaignBudget {
  cash: number | null
  units: number | null
}

export interface CampaignListItem {
  _id: string
  kind: CampaignKind
  titleAr: string
  titleEn: string
  descAr?: string
  descEn?: string
  goalAr?: string
  goalEn?: string
  status: CampaignStatus
  approval?: Approval | null
  budget?: CampaignBudget
  places: number | null
  counts: CampaignCounts
  reward?: { cash?: number; bundle: BundleLine[] }
  need?: {
    content?: { types: ContentType[]; count: number }
    sales?: { metric: 'orders' | 'sales'; target: number; days: number }
    boost?: { extraRate: number }
  }
  coverImage?: string | null
  doneAt?: string | null
  /** Prizes that reached partners' wallets. */
  paid?: number
  /** Units held from the store for it now. */
  held?: number
  /** Chosen partners, and those who delivered (or reached the sales target). */
  tasks?: CampaignTasks
  /** Opens by itself then; null = as soon as it is approved. */
  openAt?: string | null
  applyUntil?: string | null
  resultAt?: string | null
  startsAt?: string | null
  endsAt?: string | null
  boost?: { extraRate: number; budget?: number | null; used?: number; products: ProductRef[] } | null
}

export interface CampaignFull {
  _id: string
  kind: CampaignKind
  titleAr: string
  titleEn: string
  descAr?: string
  descEn?: string
  goalAr?: string
  goalEn?: string
  dos?: Bilingual[]
  donts?: Bilingual[]
  coverImage?: string | null
  exampleUrl?: string | null
  content?: { types: ContentType[]; count: number; minSeconds?: number | null; maxSeconds?: number | null; tag?: string; adLabel?: boolean; deliverDays?: number }
  sales?: { metric: 'orders' | 'sales'; target: number; days: number }
  boost?: { products: (ProductRef | string)[]; extraRate: number; budget?: number | null; used?: number }
  places: number | null
  reward?: { cash?: number; bundle: { product: ProductRef | string; qty: number }[] }
  audience: Audience
  minTier?: string | null
  partners?: (string | { _id: string; name?: string; code?: string })[]
  /** Opens by itself then; null = as soon as it is approved. */
  openAt?: string | null
  applyUntil?: string | null
  resultAt?: string | null
  shipAt?: string | null
  startsAt?: string | null
  endsAt?: string | null
  status: CampaignStatus
  approval?: Approval | null
  budget?: CampaignBudget
  openedAt?: string | null
  resultSentAt?: string | null
  doneAt?: string | null
  counts: CampaignCounts
  held?: number
  tasks?: CampaignTasks
  preview?: CampaignCard
  cost?: { max?: number; chosen?: number; bundleUnits: number }
}

interface CampaignPerson {
  partner: string
  name: string
  code: string | null
  avatar?: string
  tier: PersonTier
  deliverBy?: string | null
  needsAddress?: boolean
}
/** Someone who started: posts delivered, or sales so far, out of `goal` (a boost has none: the top seller's sales). */
export interface CampaignPersonRow extends CampaignPerson {
  rank: number | null
  state: 'reached' | 'close' | 'started'
  value: number
  goal: number
  late?: boolean
  /** Posts waiting for the team's review. */
  waiting: number
  lastAt: string | null
  earned?: number
  orders?: number
}
export interface CampaignIdleRow extends CampaignPerson {
  group: 'late' | 'toDeliver' | 'noProduct' | 'noSales' | 'sells' | 'never' | 'quit'
}
export interface CampaignPeopleData {
  rows: CampaignPersonRow[]
  idle: CampaignIdleRow[]
}
export interface CampaignPartnerData {
  money: boolean
  partner: PanelPartner
  /** Over every campaign they joined. */
  record: { joined: number; done: number; cash?: number }
  posts: { _id: string; format: ContentType; platform: string; status: ContentStatus; createdAt: string }[]
  recent: { _id: string; titleAr: string; titleEn: string; done: boolean }[]
  needsAddress: boolean
  receivedAt: string | null
  deliverBy: string | null
}

export interface CampaignPayload {
  kind: CampaignKind
  titleAr: string
  titleEn: string
  descAr?: string
  descEn?: string
  goalAr?: string
  goalEn?: string
  dos?: Bilingual[]
  donts?: Bilingual[]
  coverImage?: string | null
  exampleUrl?: string | null
  content?: { types: ContentType[]; count: number; minSeconds?: number; maxSeconds?: number }
  sales?: { metric: 'orders' | 'sales'; target: number; days: number }
  boost?: { products: string[]; extraRate: number; budget?: number | null }
  places?: number | null
  reward?: { cash?: number; bundle: { product: string; qty: number }[] }
  budget?: CampaignBudget
  audience: Audience
  minTier?: string | null
  partners?: string[]
  /** Opens by itself then; null = as soon as it is approved. */
  openAt?: string | null
  applyUntil?: string | null
  resultAt?: string | null
  shipAt?: string | null
  startsAt?: string | null
  endsAt?: string | null
}

export interface InviteInfo {
  message?: string
  reservedUntil?: string | null
}

export type EntryStatus =
  | 'invited'
  | 'applied'
  | 'accepted'
  | 'declined'
  | 'withdrawn'
  | 'invite_declined'
  | 'expired'
  | 'cancelled'
  | 'done'

export interface OrderRef {
  _id: string
  orderRef?: string
  status?: string
  trackingNo?: string | null
  deliveredAt?: string | null
}

export type Decision = 'accepted' | 'declined' | null

export interface CampaignEntryRow {
  _id: string
  partner: PartnerRef
  status: EntryStatus
  source: 'applied' | 'invited'
  decision: Decision
  reason?: string | null
  pitch?: string | null
  appliedAt?: string | null
  invite?: InviteInfo | null
  order?: OrderRef | null
  needsAddress?: boolean
  receivedAt?: string | null
  sales?: { value: number; reached: boolean } | null
  award?: { amount?: number; status: string } | null
}

export interface CampaignEntriesData {
  rows: CampaignEntryRow[]
  counts?: Partial<CampaignCounts> & { all?: number }
  pagination?: { currentPage?: number; numberOfPages?: number; totalDocuments?: number }
}

export interface SendResultsData {
  accepted: number
  declined: number
  next?: number
  notified?: number
  orders: number
  waitingAddress: number
  movedTo?: number | null
}

export interface InvitePayload {
  partners: string[]
  message: string
  reservedUntil: string
  products?: string[]
}
export interface InviteResult {
  invited: number
  skipped: { partner: string | { _id: string; name?: string }; reason: string }[]
}

// ───────── PR batches ─────────
export type BatchStatus = 'draft' | 'open' | 'closed' | 'sent' | 'done'
export type BatchMin = 'reel' | 'post' | 'stories3'
export type RequestFormat = 'reel' | 'post' | 'stories3'
export type Rating = 'strong' | 'good' | 'weak' | null
export type BatchDecision = 'accepted' | 'next' | 'declined' | null

export interface BatchCounts {
  requests: number
  accepted: number
  next: number
  declined: number
  undecided: number
  received: number
}

export interface BatchListItem {
  _id: string
  number: number
  titleAr: string
  titleEn: string
  status: BatchStatus
  units: number
  coverImage?: string | null
  counts: BatchCounts
  products?: { _id: string; nameAr: string; nameEn?: string; image?: string | null; units: number }[]
  closesAt?: string | null
  resultAt?: string | null
  shipAt?: string | null
  sentAt?: string | null
  doneAt?: string | null
}

export interface BatchesData {
  open: BatchListItem | null
  rows: BatchListItem[]
}

export interface BatchProductRow {
  product: ProductRef
  units: number
  requested?: number
  accepted?: number
}

export interface BatchFull {
  _id: string
  number: number
  titleAr: string
  titleEn: string
  descAr?: string
  descEn?: string
  ideasAr?: string[]
  ideasEn?: string[]
  coverImage?: string | null
  products: BatchProductRow[]
  content?: { min: BatchMin; deliverDays?: number; tag?: string }
  closesAt?: string | null
  resultAt?: string | null
  shipAt?: string | null
  status: BatchStatus
  openedAt?: string | null
  closedAt?: string | null
  sentAt?: string | null
  doneAt?: string | null
  counts: BatchCounts
  latest?: { _id: string; partner: { _id: string; name: string }; product: { nameAr: string; nameEn?: string }; hook: string; createdAt: string }[]
  preview?: CampaignCard
}

export interface BatchPayload {
  titleAr: string
  titleEn: string
  descAr?: string
  descEn?: string
  ideasAr?: string[]
  ideasEn?: string[]
  coverImage?: string | null
  products: { product: string; units: number }[]
  content: { min: BatchMin }
  closesAt?: string | null
  resultAt?: string | null
  shipAt?: string | null
}

export type RequestStatus = 'invited' | 'applied' | 'accepted' | 'next' | 'declined' | 'withdrawn' | 'invite_declined' | 'expired' | 'done'

export interface PrRequestRow {
  _id: string
  partner: PartnerRef
  product: ProductRef | null
  format: RequestFormat | null
  idea?: { hook?: string; shows?: string; why?: string; extra?: string }
  rating: Rating
  note?: string | null
  decision: BatchDecision
  reason?: string | null
  status: RequestStatus
  source: 'applied' | 'invited' | 'moved'
  movedFrom?: { _id: string; number: number } | null
  challengeWins?: number
  createdAt: string
  order?: OrderRef | null
  needsAddress?: boolean
  receivedAt?: string | null
}

export interface PrRequestsData {
  rows: PrRequestRow[]
  counts?: Partial<BatchCounts> & { all?: number }
  pagination?: { currentPage?: number; numberOfPages?: number; totalDocuments?: number }
}

export interface PrRequestPatch {
  rating?: Rating
  note?: string
  decision?: BatchDecision
  reason?: string
  product?: string
}

// ───────── stock ─────────
/** Units of one product that a campaign, batch or gift still holds, and those already shipped. */
export interface StockUseLine {
  product: Pick<ProductRef, '_id' | 'nameAr' | 'nameEn' | 'image'>
  held: number
  sent: number
}
interface StockUse {
  _id: string
  held: number
  sent: number
  lines: StockUseLine[]
}
export interface StockCampaign extends StockUse {
  kind: CampaignKind
  titleAr: string
  titleEn: string
  status: CampaignStatus
  approval?: Approval | null
  budget?: CampaignBudget
}
export interface StockBatch extends StockUse {
  titleAr: string
  titleEn: string
  status: BatchStatus
}
export interface StockGift extends StockUse {
  partner: { _id: string | null; name: string }
  needsAddress: boolean
  order: OrderRef | null
  receivedAt: string | null
  createdAt: string
}
export interface StockProduct {
  product: ProductRef
  sent: number
  reserved: number
  /** Units free in the store now. */
  store: number
}
export interface StockData {
  totals: { sent: number; reserved: number; store: number }
  campaigns: StockCampaign[]
  batches: StockBatch[]
  gifts: StockGift[]
  products: StockProduct[]
}
export interface GiftPayload {
  /** One or many; the same items go to each. */
  partners: string[]
  items: { product: string; qty: number }[]
  message: string
}
/** Answer of POST /partners/pr/gifts. */
export interface GiftResult {
  count: number
  gifts: unknown[]
}

// ── What is promised to partners now (GET /partners/work-review) ──
export interface ReviewWorkRow {
  type: 'campaign' | 'challenge'
  _id: string
  kind: string
  titleAr: string
  titleEn: string
  status: CampaignStatus
  approval: { state: Approval['state']; askedBy: { _id: string; name: string } | null; askedAt: string | null } | null
  applyUntil?: string | null
  resultAt?: string | null
  endsAt?: string | null
  places?: number | null
  chosen?: number
  period?: 'day' | 'week' | 'month' | 'range'
  levels?: { target: number; rewardType: 'cash' | 'points' | 'boost'; value: number | null }[]
  budget?: { cash: number | null; units?: number | null; points?: number | null }
  /** The most a campaign can cost; a challenge has none. */
  max?: { cash: number | null; units: number } | null
  used?: { cash: number; points?: number }
  paid?: number
  held: number
  heldCost?: number | null
  /** Everything it gives has a limit. */
  limited: boolean
  /** What needs a decision. */
  warnings: string[]
}
export interface ReviewStockRow {
  product: ProductRef
  held: number
  sent: number
  store: number
  heldCost?: number | null
  by: { kind: string; ref: string; label: string; qty: number }[]
}
export interface WorkReviewData {
  money: boolean
  canApprove: boolean
  rows: ReviewWorkRow[]
  stock: ReviewStockRow[]
}
export interface FreeProductRow {
  _id: string
  ref: string
  at: string
  status: string
  partner: PartnerRef | null
  source: { kind: 'gift' | 'campaign' | 'batch'; ref: string | null; label: string }
  items: { nameAr: string; nameEn: string; qty: number }[]
  /** null = a product without a cost. Missing without the permission. */
  cost?: number | null
  /** null = nothing was asked for. */
  content: { required: number; textAr: string; textEn: string; approved: number; state: string } | null
}
export interface FreeProductsData {
  rows: FreeProductRow[]
  page: number
  pages: number
  total: number
}
