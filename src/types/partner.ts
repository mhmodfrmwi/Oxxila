// src/types/partner.ts

export type PayoutType = 'wallet' | 'instapay' | 'bank'
export type CommissionStatus = 'pending' | 'holding' | 'available' | 'reversed'
export type CommissionKind = 'order' | 'challenge' | 'bonus' | 'deduction'
export type WithdrawalStatus = 'pending' | 'approved' | 'paid' | 'rejected'
export type ChallengePeriod = 'day' | 'week' | 'month' | 'range'
export type ChallengeMetric = 'orders' | 'newCustomers' | 'sales'
export type ChallengeReward = 'cash' | 'boost' | 'points'
export type AwardStatus = 'pending' | 'confirmed' | 'cancelled'

export interface PayoutMethod {
  _id: string
  type: PayoutType
  account: string
  holderName?: string
  bankName?: string
  provider?: string
  addedAt: string
  /** New methods can be used 24h after they were added. */
  usableAt: string
}

export interface PayoutMethodPayload {
  type: PayoutType
  account: string
  holderName?: string
  bankName?: string
  provider?: string
}

export interface PartnerBalance {
  pending: number
  holding: number
  available: number
  inWithdrawal: number
  withdrawn: number
  earned: number
}

export interface PartnerRate {
  base: number
  boost: number
  total: number
  boostUntil: string | null
  custom: boolean
}

export interface ChallengeLevel {
  target: number
  rewardType: ChallengeReward
  value: number
  award?: { _id: string; status: AwardStatus } | null
}

export interface ChallengeProgress {
  _id: string
  nameAr: string
  nameEn: string
  period: ChallengePeriod
  metric: ChallengeMetric
  audience: 'all' | 'some'
  exclusive: boolean
  hidden: boolean
  levels: ChallengeLevel[]
  progress: number
  delivered: number
  startsAt: string
  endsAt: string
  upcoming: boolean
  ended: boolean
}

export interface CodeOrder {
  _id: string
  orderId: string | null
  orderStatus: string | null
  customer: string
  customerId?: string
  base: number
  rate: number
  boost: number
  amount: number
  status: CommissionStatus
  availableAt: string | null
  createdAt: string
}

export interface LedgerRow {
  _id: string
  kind: CommissionKind
  amount: number
  status: CommissionStatus
  rate?: number | null
  availableAt?: string | null
  note?: string
  challenge?: { nameAr: string; nameEn: string } | null
  award?: { challenge?: { nameAr: string; nameEn: string } } | null
  createdBy?: { name: string } | null
  createdAt: string
}

export interface WithdrawalRequest {
  _id: string
  amount: number
  method: { type: PayoutType; account: string; holderName?: string; bankName?: string; provider?: string }
  status: WithdrawalStatus
  reference?: string
  adminNote?: string
  createdAt: string
  approvedAt?: string | null
  paidAt?: string | null
  rejectedAt?: string | null
  partner?: { _id: string; name: string; email: string; phone?: string; referralCode?: string }
  processedBy?: { name: string } | null
}

export interface PartnerOverview {
  balance: PartnerBalance
  rate: PartnerRate
  minWithdrawal: number
  holdDays: number
  orderCount: number
  sales: number
  monthOrders: number
  monthCommission: number
  customers: number
  challengeEarnings: number
}

export interface MyPartner extends Partial<PartnerOverview> {
  isPartner: boolean
  since?: string
  code?: string | null
  link?: string | null
  discountType?: 'percentage' | 'fixed'
  discountValue?: number
  challengesWonThisMonth?: number
  challenges?: ChallengeProgress[]
  orders?: CodeOrder[]
  history?: LedgerRow[]
  withdrawals?: WithdrawalRequest[]
  payoutMethods?: PayoutMethod[]
  series?: { month: string; amount: number; orders: number }[]
}

export interface PartnerSettings {
  partnerCommissionRate: number
  partnerMinWithdrawal: number
  partnerSelfCommission: boolean
  /** Read-only: the store's return window (RETURN_WINDOW_DAYS on the server). */
  holdDays: number
  referralDiscountType: 'percentage' | 'fixed'
  referralDiscountValue: number
}

export interface AdminPartnerDetail extends Partial<PartnerOverview> {
  isPartner: boolean
  since: string | null
  commissionRate: number | null
  discountValue: number | null
  notes: string
  defaults: PartnerSettings
  payoutMethods: PayoutMethod[]
  hadHistory?: boolean
  code?: string
  challenges?: ChallengeProgress[]
  orders?: CodeOrder[]
  history?: LedgerRow[]
  withdrawals?: WithdrawalRequest[]
}

export interface PartnerListRow {
  _id: string
  name: string
  email: string
  phone?: string
  code?: string
  since: string
  rate: number
  customRate: boolean
  boost?: number
  orders: number
  sales: number
  monthOrders?: number
  monthSales?: number
  earned: number
  pending?: number
  holding?: number
  available: number
  openWithdrawal: number
}

export interface PartnerChallenge {
  _id: string
  nameAr: string
  nameEn: string
  period: ChallengePeriod
  metric: ChallengeMetric
  levels: { target: number; rewardType: ChallengeReward; value: number }[]
  audience: 'all' | 'some'
  partners: { _id: string; name: string; referralCode?: string }[]
  startsAt: string | null
  endsAt: string | null
  isActive: boolean
  sortOrder: number
  awards: number
  paid: number
  hiddenFor: number
}

export interface PartnerChallengePayload {
  nameAr: string
  nameEn: string
  period: ChallengePeriod
  metric: ChallengeMetric
  levels: { target: number; rewardType: ChallengeReward; value: number }[]
  audience: 'all' | 'some'
  partners: string[]
  startsAt?: string | null
  endsAt?: string | null
  isActive?: boolean
}

export interface PartnersReportRow {
  _id: string
  name: string
  email: string
  phone?: string
  code?: string
  rate: number
  orders: number
  reversed: number
  customers: number
  sales: number
  share: number
  commission: number
  challenges: number
  adjustments: number
  total: number
  paid: number
}

export interface PartnersReport {
  period: { start: string; end: string; days: number }
  interval: 'daily' | 'weekly'
  series: { date: string; sales: number; commission: number; orders: number }[]
  challengeSummary: { count: number; confirmed: number; cash: number; points: number; boosts: number }
  withdrawalSummary: Record<WithdrawalStatus, { count: number; amount: number }>
  store: { orders: number; sales: number }
  totals: { partners: number; orders: number; sales: number; commission: number; challenges: number; total: number; paid: number; share: number }
  ranking: PartnersReportRow[]
  orders: { partner: string; orderId: string | null; customer: string; base: number; rate: number; amount: number; status: CommissionStatus; createdAt: string }[]
}
