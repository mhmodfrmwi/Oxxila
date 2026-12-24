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

export interface PartnerSettings {
  partnerCommissionRate: number
  partnerMinWithdrawal: number
  partnerSelfCommission: boolean
  referralDiscountType: 'percentage' | 'fixed'
  referralDiscountValue: number
  /** "Become a partner" is shown and accepts applications. */
  applicationsOpen?: boolean
  caps?: PartnerCaps
  attribution?: AttributionRules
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
  orders: { partner: string; orderId: string | null; customer: string; base: number; rate: number; amount: number; status: 'pending' | 'holding' | 'available' | 'reversed'; createdAt: string }[]
}
