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
  /** Ordered, not delivered yet. */
  onTheWay: number
  /** Delivered, waiting for the returns window to end. */
  holding: number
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

export type OrderState = 'onway' | 'holding' | 'available' | 'cancelled'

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
  /** Sample data for a presentation. */
  demo?: boolean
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
    byState?: Record<OrderState, { count: number; commission: number }> }
  months: { month: string; sales: number }[]
  /** This month by where the link was shared, the busiest first. */
  sources?: { via: string; visits: number; orders: number }[]
  /** This month's people from the partner's link. */
  traffic?: { visitors: number; carts: number; buyers: number; conversion: number | null }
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

export type MoneyFilter = 'all' | 'onway' | 'holding' | 'available' | 'withdrawals'
export type WithdrawalState = 'requested' | 'approved' | 'paid' | 'rejected' | 'cancelled'

export type MovementType = 'order' | 'challenge' | 'campaign' | 'bonus' | 'deduction' | 'reversal' | 'withdrawal'

export interface MoneyRow {
  _id: string
  type: MovementType
  at: string
  amount: number
  state: OrderState | WithdrawalState
  note: string
  orderId: string | null
  orderRef: string | null
  orderState: string | null
  deliveredAt: string | null
  availableAt: string | null
  /** When it can be withdrawn, while it waits. */
  releaseAt?: string | null
  /** The order came back after its commission was available: a reversal row took it. */
  takenBack?: boolean
  /** open = the team is reviewing the order · refused = its commission was cancelled after the review. */
  review?: 'open' | 'refused' | null
  /** A reversal: what it corrects. */
  of?: MovementType | null
  campaign?: { nameAr: string; nameEn: string } | null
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
  hasReceipt?: boolean
}

/** One line of the statement: what changed the withdrawable balance, and the balance after it. */
export interface StatementRow {
  _id: string
  type: MovementType
  at: string
  amount: number
  balance: number
  orderId: string | null
  orderRef: string | null
  reference: string | null
  of: MovementType | null
  title: { ar: string; en: string } | null
  note: string
  state: WithdrawalState | null
  /** Who added or deducted it. The team's view only. */
  by?: string | null
}

export interface Statement {
  demo: boolean
  balance: { available: number; onTheWay: number; holding: number }
  opening: number
  closing: number
  in: number
  out: number
  rows: StatementRow[]
  page: number
  limit: number | null
  total: number
  pages: number
}

export interface MoneyPayload {
  demo?: boolean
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
  tiktok: string
  missing: ('instagram' | 'facebook')[]
  /** Where program emails go; `contactProblem` when they do not arrive there. */
  contactEmail: string
  contactProblem: string | null
  locale: 'ar' | 'en'
  emailPrefs: { campaigns: boolean; challenges: boolean; tips: boolean }
  hasPassword: boolean
  passwordChangedAt: string | null
  payoutMethods: PayoutMethod[]
  minWithdrawal: number
  state: 'active' | 'suspended'
}

export interface AccountUpdate {
  instagram?: string
  facebook?: string
  tiktok?: string
  phone?: string
  locale?: 'ar' | 'en'
  contactEmail?: string
  emailPrefs?: { campaigns?: boolean; challenges?: boolean; tips?: boolean }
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
  /** Its prizes ran out: what was won is paid, nothing new can be. */
  spent?: boolean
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
  /** The best video of the month; null while it is off. */
  contest?: null | {
    month: string
    endsAt: string
    prize: number
    /** Their approved videos this month. */
    entries: number
    last: null | { month: string; prize: number; name: string; mine: boolean }
  }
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
