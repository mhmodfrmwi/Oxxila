// src/types/partnerDash.ts — what the partner dashboard endpoints (`/partners/me/...`) return.
import type { PartnerDiscount } from './partnerHub'
import type { HomeBanner, TodoItem } from './partnerWork'

export interface DashTabs {
  campaigns: boolean
  challenges: boolean
  pr: boolean
  deliveries: boolean
  levels: boolean
}

export interface LevelTier {
  key: string
  nameAr: string
  nameEn: string
  minMonthlySales: number
  commissionRate: number
  customerDiscount: number
}

export interface PartnerRate {
  base: number
  boost: number
  boostUntil: string | null
  total: number
  levelRate: number | null
  /** The rate without a deal of their own. */
  normal: number
  plan: 'level' | 'bonus' | 'fixed' | null
  bonus: number
  source: 'level' | 'personal' | 'default'
}

export interface PartnerBalance {
  available: number
  onTheWay: number
  withdrawn: number
  inWithdrawal: number
  earned: number
}

export interface LevelWarning {
  missing: number
  deadline: string
  from: LevelTier
  to: LevelTier
  rateAfter: number
}

export interface LevelStatus {
  enabled: boolean
  tiers: LevelTier[]
  current: (LevelTier & { index: number; since: string | null }) | null
  next: (LevelTier & { index: number; missing: number }) | null
  progress?: { from: number; to: number | null; value: number; percent: number }
  monthSales: number
  daysLeft: number
  monthEnd: string
  keptUntil: string | null
  warning: LevelWarning | null
  plan: { mode: 'level' | 'bonus' | 'fixed' | null; bonus: number | null; rate: number | null }
}

export interface LevelsPayload extends LevelStatus {
  rate: PartnerRate
  discount: number
  tabs: DashTabs
}

export type OrderState = 'onway' | 'available' | 'cancelled'

export interface RecentOrder {
  _id: string
  orderId: string | null
  orderRef: string
  createdAt: string
  deliveredAt: string | null
  customer: string
  base: number
  rate: number
  commission: number
  state: OrderState
}

export interface ChallengeLevel {
  target: number
  rewardType: 'cash' | 'boost' | 'points'
  value: number
  award: { status: string } | null
}

export interface DashChallenge {
  _id: string
  nameAr: string
  nameEn: string
  metric: ChallengeMetric
  period: string
  levels: ChallengeLevel[]
  progress: number
  endsAt: string | null
  upcoming: boolean
  ended: boolean
}

export interface LevelUp {
  from: { key: string; nameAr: string; nameEn: string; commissionRate: number }
  to: { key: string; nameAr: string; nameEn: string; commissionRate: number }
  at: string
  keptUntil: string | null
}

export interface Suspension {
  reason: string
  at: string | null
}

export interface HomePayload {
  /** Store points, swapped for rewards on the points page. */
  points?: number
  unreadMessages?: number
  importantMessage?: { _id: string; title: string } | null
  state: 'active' | 'suspended'
  flags: { isNew: boolean; noSales: boolean; suspended: boolean; levelWarning: boolean; personalRate: boolean; levelUp: boolean }
  suspension: Suspension | null
  name: string
  code: string
  link: string
  discount: PartnerDiscount
  rate: PartnerRate
  balance: PartnerBalance
  minWithdrawal: number
  payoutDays: number
  month: { key: string; start: string; end: string; sales: number; placedSales: number; orders: number; previousSales: number; changePercent: number | null
    /** This month's orders with the code, by what happened to them. */
    /** Who bought with the code this month, and how many of them for the first time. */
    customers?: { count: number; fresh: number }
    byState?: Record<'onway' | 'available' | 'cancelled', { count: number; commission: number }> }
  months: { month: string; sales: number }[]
  /** This month by where the link was shared, the busiest first. */
  sources?: { via: string; visits: number; orders: number }[]
  level: LevelStatus
  levelUp: LevelUp | null
  challenges: DashChallenge[]
  recentOrders: RecentOrder[]
  tabs: DashTabs
  view: 'full' | 'sales'
  /** "مستني منك": gifts, invitations and addresses that need the partner. */
  todo?: TodoItem[]
  banner?: HomeBanner | null
}

export type PayoutType = 'wallet' | 'instapay' | 'bank'

export interface PayoutMethod {
  _id: string
  type: PayoutType
  account: string
  holderName: string
  bankName: string
  provider: string
  addedAt: string
  usableAt: string
}

export type MoneyFilter = 'all' | 'onway' | 'available' | 'withdrawals'
export type WithdrawalState = 'requested' | 'approved' | 'paid' | 'rejected'

export interface MoneyRow {
  _id: string
  type: 'order' | 'challenge' | 'bonus' | 'deduction' | 'withdrawal'
  at: string
  amount: number
  state: OrderState | WithdrawalState
  note: string
  orderId: string | null
  orderRef: string | null
  orderState: string | null
  deliveredAt: string | null
  availableAt: string | null
  base: number | null
  rate: number | null
  boost: number
  customer: string | null
  challenge: { nameAr: string; nameEn: string } | null
  reference: string | null
  method: { type: PayoutType; last4: string } | null
  dueAt: string | null
  paidAt: string | null
  canCancel?: boolean
}

export interface MoneyPayload {
  state: 'active' | 'suspended'
  balance: PartnerBalance
  minWithdrawal: number
  payoutDays: number
  canWithdraw: boolean
  shortBy: number
  openWithdrawal: MoneyRow | null
  payoutMethods: PayoutMethod[]
  filter: MoneyFilter
  rows: MoneyRow[]
  page: number
  limit: number
  total: number
  pages: number
}

export interface AccountPayload {
  name: string
  email: string
  phone: string
  since: string
  code: string
  instagram: string
  facebook: string
  locale: 'ar' | 'en'
  emailPrefs: { campaigns: boolean; challenges: boolean }
  hasPassword: boolean
  passwordChangedAt: string | null
  payoutMethods: PayoutMethod[]
  minWithdrawal: number
  state: 'active' | 'suspended'
}

export interface AccountUpdate {
  instagram?: string
  facebook?: string
  phone?: string
  locale?: 'ar' | 'en'
  emailPrefs?: { campaigns?: boolean; challenges?: boolean }
}

export interface PayoutMethodInput {
  type: PayoutType
  account: string
  holderName?: string
  bankName?: string
}

// ── Challenges (phase 3) ──

export type ChallengeMetric = 'orders' | 'sales' | 'newCustomers' | 'content'
export type ChallengePeriod = 'day' | 'week' | 'month' | 'range'
export type RewardType = 'cash' | 'boost' | 'points'
export type ChallengeState = 'upcoming' | 'notStarted' | 'running' | 'close' | 'done'

export interface ChallengeStep {
  target: number
  rewardType: RewardType
  value: number
  reached: boolean
  award: null | 'pending' | 'confirmed'
}

export interface ChallengeItem {
  _id: string
  nameAr: string
  nameEn: string
  descAr: string
  descEn: string
  period: ChallengePeriod
  metric: ChallengeMetric
  exclusive: boolean
  levels: ChallengeStep[]
  levelsReached: number
  reward: ChallengeStep
  progress: number
  delivered: number
  goal: number
  missing: number
  percent: number
  state: ChallengeState
  roundKey: string
  startsAt: string | null
  endsAt: string | null
  secondsLeft: number
  upcoming: boolean
  ended: boolean
}

export interface ChallengeWin {
  _id: string
  challenge: { _id: string; nameAr: string; nameEn: string; period: ChallengePeriod; metric: ChallengeMetric }
  roundKey: string
  periodStart: string
  periodEnd: string
  level: number
  levelCount: number
  target: number
  rewardType: RewardType
  value: number
  status: 'pending' | 'confirmed'
  at: string
  paidAt: string | null
}

export interface ChallengesPayload {
  active: ChallengeItem[]
  wonCount: number
  win: null | { count: number; latest: ChallengeWin }
}

export interface WonPayload {
  rows: ChallengeWin[]
  totals: { count: number; cashPaid: number; cashPending: number; points: number; boosts: number }
}

export interface ChallengePast {
  _id: string
  roundKey: string
  periodStart: string
  periodEnd: string
  level: number
  rewardType: RewardType
  value: number
  status: 'pending' | 'confirmed'
  at: string
  paidAt: string | null
}

export interface RankRow {
  rank: number
  name: string
  value: number
  me: boolean
}

export interface ChallengeRanking {
  total: number
  me: { rank: number; value: number } | null
  top: RankRow[]
  /** The partner's own row when he is below the top list. */
  mine: RankRow | null
}

export interface ChallengeDetail extends ChallengeItem {
  ranking?: ChallengeRanking | null
  open: boolean
  rules: { ar: string; en: string }[]
  code: string | null
  history: ChallengePast[]
}
