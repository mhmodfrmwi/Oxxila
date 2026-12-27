// src/types/partnerAdmin.ts — phase 2 admin API (see docs/partners-hub/plans/phase2-api.md, B–F)
import type { EmailCounts, EmailState } from './partnerEmails'
import type { RatePlan } from '../utils/ratePlan'
import type { AttributionRules } from './partner'
import type { DeliveryState } from './partnerDeliveries'
import type { Approval } from './partnerWorkAdmin'

export type OverviewPeriod = 'today' | '7d' | 'month' | '90d'
export type PartnerTabKey = 'campaigns' | 'challenges' | 'pr' | 'deliveries' | 'levels'
export type ViewTemplate = 'full' | 'sales'
export type FeatureState = 'closed' | 'pilot' | 'all'

export interface Tier {
  key: string
  nameAr: string
  nameEn: string
  minMonthlySales: number
  commissionRate: number
  customerDiscount: number
}

export interface Change {
  current: number
  previous: number
  changePercent: number | null
}

export interface PartnerOverview {
  period: OverviewPeriod
  headline: {
    sales: { amount: number; previous: number; changePercent: number | null }
    orders: { count: number; previous: number; changePercent: number | null }
    sellers: { sold: number; total: number; neverSold: number }
    owed: { amount: number; requested: number } | null
  }
  series: { date: string; sales: number; orders: number }[]
  previousSeries: { date: string; sales: number; orders: number }[]
  waiting: {
    applications: {
      count: number
      oldestAt: string | null
      items: { name: string; createdAt: string; instagram?: string; governorate?: string }[]
    }
    /** Orders of the last month under the margin the owner wrote. */
    lowMargin?: number
    /** Orders and partners reported for a review; `held` of them hold a commission. */
    risk?: { count: number; held: number }
    withdrawals?: { count: number; amount: number; oldestAt: string | null; lateCount: number }
  }
  topPartners: { _id: string; name: string; code: string; tier?: { key: string; nameAr: string; nameEn: string } | string; sales: number; orders: number }[]
  levels: { enabled: boolean; distribution: { key: string; nameAr: string; nameEn: string; count: number }[] }
  money: boolean
}

/** On-time tasks out of the last six finished ones; null before the first. */
export interface Commitment {
  done: number
  total: number
  ratio?: number
}

export interface PartnerTask {
  _id: string
  kind: 'campaign' | 'batch'
  ref: string
  titleAr: string
  titleEn: string
  requiredAr: string
  requiredEn: string
  state: DeliveryState
  deliverBy: string | null
  at: string
}

export interface DirectoryRow {
  _id: string
  name: string
  email: string
  phone?: string
  code: string
  status: 'active' | 'suspended'
  suspendReason?: string | null
  since: string
  tier: { key: string; nameAr: string; nameEn: string } | null
  rate: number
  customRate: number | null
  /** Which of the accounts they must have are not saved. */
  missingAccounts?: ('instagram' | 'facebook')[]
  monthSales: number
  monthOrders: number
  monthDelivered: number
  lastOrderAt: string | null
  view: ViewTemplate
  hasOwnTabs: boolean
  opened?: boolean
  available?: number
  onTheWay?: number
  holding?: number
  /** Shows sample data; never counted in the team's numbers. */
  demo?: boolean
  openWithdrawal?: number | null
  commitment?: Commitment | null
  /** Posts on their own (no campaign) the team approved in the last 90 days. */
  ownPosts?: number
  lastSaleAt?: string | null
  instagram?: string
  /** What needs a look: 'withdrawal', 'lateContent', ... */
  followUp?: string[]
}

export type DirectorySegment = 'all' | 'selling' | 'followUp' | 'sleeping' | 'suspended'

export interface DirectoryData {
  rows: DirectoryRow[]
  /** The level the list is narrowed to, when one was asked for. */
  tier?: { key: string; nameAr: string; nameEn: string } | null
  counts: Partial<Record<DirectorySegment | 'noAccounts', number>> & { active?: number }
  total: number
  page: number
  limit: number
  pages: number
  money: boolean
}

/** A level as one partner has it: `commissionRate` and `customerDiscount` are theirs, the `level*` pair is the level's own. */
export interface OwnTier extends Tier {
  levelRate: number
  levelDiscount: number
}

export interface LevelInfo {
  enabled: boolean
  tiers: OwnTier[]
  current: (Tier & { index: number; since?: string | null }) | null
  next: (Tier & { index: number; missing: number }) | null
  progress: { from: number; to: number | null; value: number; percent: number }
  monthSales: number
  daysLeft: number
  monthEnd: string
  keptUntil: string | null
  warning: null | { missing: number; deadline: string; from: Tier; to: Tier; rateAfter: number }
}

export interface LedgerRow {
  _id: string
  type: string
  at: string
  amount: number
  state: string
  note?: string | null
  orderRef?: string | null
  reference?: string | null
}

export interface PartnerBalance {
  available: number
  onTheWay: number
  holding: number
  withdrawn: number
  inWithdrawal: number
  earned: number
}

export type SaleReason = 'code' | 'code_and_link' | 'code_over_link' | 'link' | 'link_over_code' | 'link_expired'

interface Traffic {
  visits: number
  visitors: number
  carts: number
  /** Visitors who bought. */
  buyers: number
  /** Every order that is the partner's, by link or code. */
  orders: number
  /** Visitors who bought, in %; null before anyone came. */
  conversion: number | null
}

export interface PartnerTracking {
  days: number
  rules: AttributionRules
  totals: Traffic
  sources: (Traffic & { via: string })[]
  list: {
    _id: string
    orderRef: string | null
    createdAt: string
    sales: number
    cancelled: boolean
    /** False: their link or code was on the order, but it went to someone else or to nobody. */
    mine: boolean
    self: boolean
    reason: SaleReason
    via: string | null
    clickAt: string | null
    other: { _id: string; name: string } | null
  }[]
}

export interface PartnerHub {
  demo?: boolean
  profile: {
    _id: string
    name: string
    email: string
    phone?: string
    code: string
    status: 'active' | 'suspended'
    since: string
    source: 'legacy' | 'application' | 'admin'
    lastActiveAt?: string | null
    opened?: boolean
    invitedAt?: string | null
    instagram?: string
    facebook?: string
    missingAccounts?: ('instagram' | 'facebook')[]
    governorate?: string
    area?: string
    tiktok?: string
    followers?: string
    interests?: string[]
    contentType?: string
    ideas?: string
    bestContent?: string
    approvedBy?: string | null
    approvedAt?: string | null
    /** The program terms: accepted when they applied, or told about later. */
    agreed?: { version: string | null; at: string | null; toldVersion: string | null; toldAt: string | null }
    notes?: string
    locale?: string
  }
  suspension: null | { reason: string; at: string }
  commitment?: Commitment | null
  ownPosts?: number
  /** Cases waiting for the team about them or their orders. */
  risk?: { count: number; held: number }
  /** The last 20 deliveries; null without the content permission. */
  tasks?: PartnerTask[] | null
  /** `normalRate`: what they would get with no deal of their own. */
  terms: RatePlan & { tier: string | null; discountValue: number | null; rate: number; normalRate: number }
  level: LevelInfo
  sales: {
    month: { key: string; placed: number; orders: number; delivered: number }
    lifetime: { sales: number; orders: number; customers: number }
    months: { month: string; sales: number }[]
    challengeWins: number
  }
  orders: {
    _id: string
    orderId: string
    orderRef: string
    createdAt: string
    deliveredAt?: string | null
    customer: string
    base: number
    state: 'onway' | 'holding' | 'available' | 'cancelled'
    review?: 'open' | 'refused' | null
    releaseAt?: string | null
    rate?: number
    boost?: number
    commission?: number
  }[]
  view: { template: ViewTemplate; own: Partial<Record<PartnerTabKey, boolean>>; tabs: Record<PartnerTabKey, boolean>; hiddenChallenges: string[] }
  money: null | {
    balance: PartnerBalance
    minWithdrawal: number
    ledger: LedgerRow[]
    withdrawals: { _id: string; amount: number; status: string; reference?: string; adminNote?: string; createdAt: string; paidAt?: string }[]
    payoutMethods: unknown[]
  }
}

export type ImpactEntry = {
  count: number
  list: { _id: string; name: string; code: string; from: { tier: string; rate: number }; to: { tier: string; rate: number } }[]
}

export interface LevelsData {
  enabled: boolean
  defaultRate: number
  referralDiscount: { type: string; value: number }
  tiers: (Tier & { partners: number; near: number })[]
  orphans: number
}

export interface LevelsPreview {
  enabled: boolean
  wasEnabled: boolean
  partners: number
  unchanged: number
  up: ImpactEntry
  down: ImpactEntry
  rateRises: ImpactEntry
  rateDrops: ImpactEntry
  discountChanges: ImpactEntry
  tiers: {
    key: string
    nameAr: string
    nameEn: string
    before: Omit<Tier, 'key' | 'nameAr' | 'nameEn'> | null
    after: Omit<Tier, 'key' | 'nameAr' | 'nameEn'> | null
    partners: number
    rateRises: number
    rateDrops: number
  }[]
  removed: { key: string; nameAr: string; nameEn: string }[]
}

export interface ViewSettings {
  tabs: PartnerTabKey[]
  features: Record<PartnerTabKey, FeatureState>
  templates: Record<ViewTemplate, Record<PartnerTabKey, boolean>>
  defaultView: ViewTemplate
  counts: { full: number; sales: number; custom: number }
  pilot: { _id: string; name: string; code: string }[]
  /** Up to 50 partners with their own tab choices. */
  customList: { _id: string; name: string; code: string }[]
}

export type MessageAudience =
  | { type: 'all' }
  | { type: 'tiers'; tiers: string[] }
  | { type: 'ids'; ids: string[] }
  | { type: 'segment'; segment: 'selling' | 'sleeping' }
  | { type: 'group'; group: string }

export interface MessageButton {
  label: string
  to: string
}

export interface SentMessage {
  batch: string
  title: string
  body: string
  sentAt: string
  sentBy?: string | { name?: string } | null
  recipients: number
  read: number
  important?: boolean
  button?: MessageButton | null
  /** null = it went to their accounts only. */
  emails: EmailCounts | null
}

export interface MessageRecipient {
  _id: string
  name: string
  code: string
  readAt?: string | null
  email: EmailState | null
}

export interface MessagePreview {
  count: number
  sample: { _id: string; name: string; avatar?: string | null }[]
  recipients?: { _id: string; name: string; code: string }[]
}

export interface MessageDetail {
  title: string
  body: string
  button?: MessageButton | null
  important?: boolean
  sentAt: string
  sentBy?: string | { name?: string } | null
  recipients: MessageRecipient[]
}

export interface PartnerPreview {
  readOnly: boolean
  page: string
  partner: { _id: string; name: string }
  tabs: Record<string, boolean>
  data: Record<string, unknown>
}

// ───────── Phase 3: challenges (admin) ─────────
export type ChPeriod = 'day' | 'week' | 'month' | 'range'
export type ChMetric = 'orders' | 'sales' | 'newCustomers' | 'content'
export type ChRewardType = 'cash' | 'boost' | 'points'
export type ChStatus = 'waiting' | 'running' | 'paused' | 'upcoming' | 'ended'
export type ChPartnerStatus = 'reached' | 'close' | 'started' | 'notStarted'

export interface ChLevel {
  target: number
  rewardType: ChRewardType
  value: number
}
export interface ChRule {
  ar: string
  en: string
}
export interface ChStats {
  eligible: number
  joined: number
  reached: number
  close: number
  notStarted: number
}
export interface ChRewards {
  winners: number
  awards: number
  pending: number
  confirmed: number
  boosts: number
  cash?: number
  points?: number
}
export interface ChRoundInfo {
  key: string
  start: string
  end: string
  secondsLeft: number
  upcoming: boolean
  ended: boolean
}
export interface ChDef {
  _id: string
  nameAr: string
  nameEn: string
  descAr?: string
  descEn?: string
  rules?: ChRule[]
  period: ChPeriod
  metric: ChMetric
  levels: ChLevel[]
  audience: 'all' | 'some'
  partners?: { _id: string; name: string; code: string }[]
  startsAt?: string | null
  endsAt?: string | null
  isActive: boolean
  approval?: Approval | null
  sortOrder?: number
  createdAt?: string
  status?: ChStatus
}
export interface ChListItem extends ChDef {
  status: ChStatus
  round: ChRoundInfo
  stats: ChStats
  rewards: ChRewards
  totals: { awards: number; paid?: number }
  hiddenFor: number
  maxCost?: number
  maxPoints?: number
  /** null = no limit. */
  budget?: ChBudget
  used?: { cash: number; points: number }
  /** Its prizes ran out. */
  spent: boolean
  /** Archived: only its results are left. */
  removed: boolean
  top3: ChTop[]
}
export interface ChTop {
  partner: string
  name: string
  avatar?: string
  rank: number
  value: number
  status?: ChPartnerStatus
}
/** A removed challenge that left results behind. */
export interface ChRemoved {
  _id: string
  nameAr: string
  nameEn: string
  period: ChPeriod
  metric: ChMetric
  levels: ChLevel[]
  rounds: number
  last: string
}
export interface ChBudget {
  cash: number | null
  points: number | null
}
export interface ChListData {
  money: boolean
  activePartners: number
  /** Partners who won something in the rounds running now. */
  winners: number
  /** Prizes paid this month. */
  month?: { cash: number; points: number }
  challenges: ChListItem[]
  removed: ChRemoved[]
}
export interface ChPayload {
  nameAr: string
  nameEn: string
  descAr?: string
  descEn?: string
  rules?: ChRule[]
  period: ChPeriod
  metric: ChMetric
  levels: ChLevel[]
  audience: 'all' | 'some'
  partners?: string[]
  startsAt?: string
  endsAt?: string
  isActive?: boolean
  budget?: ChBudget
}
export interface ChRankRow {
  rank: number | null
  partner: string
  name: string
  code: string
  avatar?: string
  tier: PersonTier
  value: number
  delivered: number
  levelsReached: number
  goal: number
  percent: number
  status: ChPartnerStatus
  lastAt?: string | null
}
export type PersonTier = { key: string; nameAr: string; nameEn: string } | string | null | undefined
/** Someone who hasn't started, and how close they are to it. */
export interface ChIdleRow {
  partner: string
  name: string
  code: string | null
  avatar?: string
  tier: PersonTier
  group: 'before' | 'sells' | 'never'
  /** Finished rounds they joined, and the start of the latest one. */
  times: number
  lastRound: string | null
}
/** A partner over every finished round of a challenge. */
export interface ChLeader {
  partner: string
  name: string
  code: string | null
  avatar?: string
  tier: PersonTier
  rank: number
  joined: number
  reached: number
  firsts: number
  lastRound: string
  boosts: number
  cash?: number
  points?: number
}
export interface ChDetail {
  money: boolean
  activePartners: number
  challenge: ChListItem
  /** Those who started, in order. */
  rows: ChRoundRow[]
  idle: ChIdleRow[]
  leaders: ChLeader[]
  /** Finished rounds, empty ones included. */
  rounds: number
}
/** Who the side panel is about. */
export interface PanelPartner {
  _id: string
  name: string
  code: string | null
  avatar?: string
  tier: PersonTier
  monthSales: number
  since: string | null
}
export interface ChPartnerData {
  money: boolean
  partner: PanelPartner
  record: Omit<ChLeader, 'avatar' | 'tier'> | null
  rounds: { _id: string; start: string; end: string; joined: number; rank: number; value: number; goal: number; status: ChPartnerStatus; awards: ChRoundAward[] }[]
}
export interface ChPastRound {
  _id: string
  challenge: { _id: string; nameAr: string; nameEn: string; period: ChPeriod; metric: ChMetric }
  roundKey: string
  start: string
  end: string
  stats: ChStats
  top3: ChTop[]
  rewards: ChRewards
}
export interface ChRoundsData {
  money: boolean
  rows: ChPastRound[]
  /** Every challenge with a finished round, removed ones included. */
  challenges: { _id: string; nameAr: string; nameEn: string; period: ChPeriod; removed: boolean }[]
  /** Rounds nobody joined, in the same filter. */
  empty: number
  pagination: { page: number; limit: number; total: number; pages: number }
}
export interface ChRoundAward {
  level: number
  rewardType: ChLevel['rewardType']
  status: 'pending' | 'confirmed' | 'cancelled'
  value?: number
}
export interface ChRoundRow extends ChRankRow {
  awards: ChRoundAward[]
}
export interface ChRoundDetail extends ChPastRound {
  money: boolean
  levels: ChLevel[]
  ranking: ChRoundRow[]
  idle: ChIdleRow[]
  /** false = close, not exact: the round was saved before names were kept. */
  idleExact: boolean
  /** The neighbouring rounds of the same challenge. */
  previous: string | null
  next: string | null
}
