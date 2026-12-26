// src/types/partner.ts — program settings, withdrawals and the report (team side).

export type PayoutType = 'wallet' | 'instapay' | 'bank'
export type WithdrawalStatus = 'pending' | 'approved' | 'paid' | 'rejected' | 'cancelled'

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
  /** Asked for from sample data: nothing should be transferred. */
  demo?: boolean
  partner?: { _id: string; name: string; email: string; phone?: string; referralCode?: string }
  processedBy?: { name: string } | null
  approvedBy?: { name: string } | null
  cancelledAt?: string | null
  hasReceipt?: boolean
}

export type CapKey = 'commission' | 'discount' | 'total' | 'margin'
/** Limits of an order with a partner's code, in %; null = off. */
export type PartnerCaps = Record<CapKey, number | null>

/** An order that left the store less than the margin the owner wrote. */
export interface LowMarginOrder {
  _id: string
  partner: { _id: string; name: string } | null
  orderId: string | null
  orderRef: string | null
  sales: number
  commission: number
  margin: number
  createdAt: string
}

/** Whose sale it is: how many days a link counts for, and who wins when a customer has one partner's link and another's code. */
export interface AttributionRules {
  windowDays: number
  winner: 'code' | 'link'
}

export type RiskNumber = 'sameCustomerOrders' | 'partnerOrders' | 'burstHours' | 'minOrders' | 'cancelRate' | 'refuseRate' | 'returnRate'
/** When an order or a partner is reported to the team; null = that rule is off. */
export type RiskRules = Record<RiskNumber, number | null> & { hold: boolean }

export interface RiskSignal {
  rule: 'phone' | 'phoneUsed' | 'wallet' | 'address' | 'repeat' | 'burst' | 'cancelRate' | 'refuseRate' | 'returnRate'
  score: number
  value?: number
  limit?: number
  count?: number
  total?: number
  hours?: number
}

export interface RiskCase {
  _id: string
  kind: 'order' | 'partner'
  partner: { _id: string; name: string } | null
  /** The second partner, when two share something. */
  other: { _id: string; name: string } | null
  /** `phone` only with the payouts permission. */
  order: { _id: string; ref: string; createdAt: string; state: string; customer: string; phone?: string; sales: number } | null
  level: 'high' | 'medium'
  score: number
  signals: RiskSignal[]
  held: boolean
  status: 'open' | 'released' | 'refused' | 'moot'
  note: string
  decidedBy: { name: string } | null
  decidedAt: string | null
  createdAt: string
  commission?: number
}

export interface RiskCases {
  list: RiskCase[]
  open: { count: number; held: number }
  total: number
  page: number
  pages: number
}

export interface PartnerSettings {
  /** EGP a point costs the store; null = from the rewards list. */
  partnerPointCost?: number | null
  partnerCommissionRate: number
  partnerMinWithdrawal: number
  partnerSelfCommission: boolean
  referralDiscountType: 'percentage' | 'fixed'
  referralDiscountValue: number
  /** "Become a partner" is shown and accepts applications. */
  applicationsOpen?: boolean
  caps?: PartnerCaps
  attribution?: AttributionRules
  risk?: RiskRules
  /** Levels whose own numbers pass a limit. */
  overCaps?: { key: string; nameAr: string; nameEn: string; commission: number; discount: number; total: number }[]
}

/** A customer's partner facts, for the customer drawer. */
export interface PartnerSummary {
  isPartner: boolean
  suspended: boolean
  since?: string | null
  code?: string
  rate?: number
  orders?: number
  sales?: number
  /** Only with the payouts permission. */
  available?: number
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
  campaigns: number
  adjustments: number
  total: number
  paid: number
  /** Their approved posts of the period; null = none. */
  quality: ContentQuality | null
  /** People their link brought in the period; null = none. */
  visits: { visitors: number; buyers: number; conversion: number | null } | null
  /** Only with the product costs permission. */
  profit?: ProfitLine
}

export interface ContentQuality {
  posts: number
  rated: number
  /** Average of the team's ratings, 1 to 5; null = none rated. */
  stars: number | null
  views: number
  /** Interactions per 100 views; null = no numbers. */
  engagement: number | null
}

/** Sales minus everything they cost. `net` and `roi` are null when a cost is missing (`complete` false). */
export interface ProfitLine {
  sales: number
  goods: number
  shipping: number
  commission: number
  rewards: number
  /** What the points cost in EGP, and how many they were. */
  points: number
  pointsCount: number
  free: number
  paid: number
  complete: boolean
  /** Which of these amounts miss something. */
  partial: { goods: boolean; shipping: boolean; free: boolean; points: boolean }
  net: number | null
  roi: number | null
}

export interface CampaignRoi {
  _id: string
  kind: 'content' | 'sales' | 'boost'
  titleAr: string
  titleEn: string
  status: string
  partners: number
  posts: number
  orders: number
  sales: number
  cash: number
  /** From here on only with the product costs permission. */
  free?: number
  complete?: boolean
  net?: number | null
  roi?: number | null
}

export interface PartnersReport {
  period: { start: string; end: string; days: number }
  interval: 'daily' | 'weekly'
  series: { date: string; sales: number; commission: number; orders: number }[]
  challengeSummary: { count: number; confirmed: number; cash: number; points: number; boosts: number }
  withdrawalSummary: Record<WithdrawalStatus, { count: number; amount: number }>
  store: { orders: number; sales: number }
  totals: { partners: number; orders: number; sales: number; commission: number; challenges: number; campaigns: number; total: number; paid: number; share: number }
  ranking: PartnersReportRow[]
  campaigns: CampaignRoi[]
  /** The period's orders by where they stand; `reversed` holds what was lost. */
  standing: { state: 'pending' | 'holding' | 'available' | 'reversed'; orders: number; sales: number; commission: number }[]
  /** `realised` + `expected` = the total. */
  profit?: ProfitLine & { realised: ProfitLine; expected: ProfitLine; pointValue: { value: number | null; source: 'owner' | 'rewards' | null }; estimated: number; missing: { products: { _id: string; nameAr: string; nameEn: string }[]; shipping: number } }
  orders: { partner: string; orderId: string | null; customer: string; base: number; rate: number; amount: number; status: 'pending' | 'holding' | 'available' | 'reversed'; createdAt: string }[]
}
