// src/types/loyalty.ts

export type RewardType = 'fixed' | 'percentage' | 'freeShipping' | 'freeProduct'
export type CouponSource = 'admin' | 'referral' | 'reward'
export type PointsKind =
  | 'referral_first'
  | 'referral_repeat'
  | 'referral_self'
  | 'purchase'
  | 'signup_bonus'
  | 'redeem'
  | 'admin_adjust'
  | 'partner_challenge'
  | 'reversal'
export type PointsStatus = 'pending' | 'confirmed' | 'reversed'

export interface LoyaltyRules {
  enabled: boolean
  referralDiscountType: 'percentage' | 'fixed'
  referralDiscountValue: number
  referralMinOrder: number
  firstOrderPoints: number
  repeatCustomerPoints: number
  selfUsePoints: number
  ownPurchasePoints: number
  signupBonusPoints: number
}

export interface LoyaltyProductRef {
  _id: string
  name: string
  nameEn?: string
  nameAr?: string
  slug?: string
  images?: string[]
  price?: number
  priceAfterDiscount?: number | null
  stock?: number
  isActive?: boolean
}

export interface ApiReward {
  _id: string
  nameEn: string
  nameAr: string
  descriptionEn?: string
  descriptionAr?: string
  type: RewardType
  value: number
  product: LoyaltyProductRef | null
  pointsCost: number
  minOrderAmount: number
  validityDays: number
  audience?: 'all' | 'partners'
  isActive: boolean
  sortOrder: number
  redeemedCount?: number
}

export interface RewardPayload {
  nameEn: string
  nameAr: string
  descriptionEn?: string
  descriptionAr?: string
  type: RewardType
  value?: number
  product?: string | null
  pointsCost: number
  minOrderAmount?: number
  validityDays?: number
  isActive?: boolean
  sortOrder?: number
  /** `partners`: only certified partners see it. */
  audience?: 'all' | 'partners'
}

export interface PointsTransactionRow {
  _id: string
  points: number
  kind: PointsKind
  status: PointsStatus
  order?: string | null
  reward?: { _id: string; nameEn: string; nameAr: string } | null
  note?: string
  createdBy?: { _id: string; name: string } | null
  balanceAfter?: number | null
  createdAt: string
}

export interface ReferralStats {
  orders: number
  uniqueBuyers: number
  grossSales: number
  netSales: number
  discountGiven: number
  pointsConfirmed: number
  pointsPending: number
}

export interface LoyaltySummary {
  balance: number
  pending: number
  lifetime: number
  /** Welcome points the customer got (0 when none). */
  welcomeBonus?: number
  referralCode: string | null
  rewardsTourSeenAt: string | null
  /** Certified partner: shows the badge. */
  isPartner?: boolean
  /** Active or paused partner: shows the ways into the partner dashboard. */
  hasPartnerPortal?: boolean
}

export interface MyRewardCoupon {
  _id: string
  code: string
  discountType: RewardType
  discountValue: number
  expiresAt: string | null
  minOrderAmount?: number
  reward?: { _id: string; nameEn: string; nameAr: string; type: RewardType; value: number } | null
  freeProduct?: LoyaltyProductRef | null
}

export interface MyLoyalty extends LoyaltySummary {
  referral: {
    code: string
    link: string
    discountType: 'percentage' | 'fixed'
    discountValue: number
    minOrderAmount: number
    stats: ReferralStats | null
  } | null
  rules: LoyaltyRules
  rewards: ApiReward[]
  myRewards: MyRewardCoupon[]
  history: PointsTransactionRow[]
}

export interface RedeemResult {
  balance: number
  coupon: { _id: string; code: string; expiresAt: string; discountType: RewardType }
  reward: { _id: string; type: RewardType; nameEn: string; nameAr: string }
}

/** Public: what signing up gets you (shown on the auth pages and the top bar). */
export interface SignupPerks {
  enabled: boolean
  signupBonusPoints: number
  referralDiscountType: 'percentage' | 'fixed'
  referralDiscountValue: number
}

export interface InviteInfo {
  code: string
  inviterFirstName: string | null
  discountType: 'percentage' | 'fixed'
  discountValue: number
  minOrderAmount: number
}

/** Cart marker when the applied coupon came from redeeming points. */
export interface CartRewardSummary {
  rewardId: string | null
  couponCode: string
  type: RewardType
  nameEn: string
  nameAr: string
  productId: string | null
  savedAmount: number | null
  expiresAt: string | null
}

export interface AdminCustomerLoyalty extends LoyaltySummary {
  referral: {
    couponId: string
    code: string
    link: string
    discountType: 'percentage' | 'fixed'
    discountValue: number
    usageCount: number
    stats: ReferralStats | null
    /** Their own discount; null = the shared one. */
    ownDiscount: number | null
    sharedDiscount: { type: 'percentage' | 'fixed'; value: number }
    /** A partner (working or stopped): the discount is set on the partner page. */
    managedByPartner: boolean
  } | null
  referredBy: { _id: string; name: string } | null
  history: PointsTransactionRow[]
  couponsUsed: Array<{
    orderId: string
    code: string
    source: CouponSource | null
    discount: number
    total: number
    status: string
    createdAt: string
  }>
}

export interface CouponsReport {
  period: { start: string; end: string; periodDays: number }
  kpis: {
    couponOrders: number
    grossSales: number
    discountGiven: number
    netSales: number
    averageOrder: number
    shareOfOrders: number
    shareOfSales: number
  }
  sources: Array<{ source: CouponSource; orders: number; grossSales: number; discountGiven: number; netSales: number }>
  coupons: Array<{
    couponId: string
    code: string
    source: CouponSource
    owner: { _id: string; name: string } | null
    orders: number
    uniqueBuyers: number
    grossSales: number
    discountGiven: number
    netSales: number
    averageOrder: number
  }>
  daily: Array<{ date: string; netSales: number; orders: number }>
  topReferrers: Array<{
    userId: string
    name: string
    referralCode: string | null
    orders: number
    uniqueBuyers: number
    netSales: number
  }>
}

export interface PointsReport {
  period: { start: string; end: string; periodDays: number }
  kpis: {
    issued: number
    adjusted: number
    pending: number
    redeemed: number
    reversed: number
    outstanding: number
    holders: number
  }
  /** Points moved in the period, per kind and status. */
  byKind?: Array<{ kind: PointsKind; status: PointsStatus; points: number; count: number }>
  topEarners: Array<{ userId: string; name: string; points: number; balance: number }>
  rewardsRedeemed: Array<{
    rewardId: string
    nameEn: string
    nameAr: string
    type: RewardType | null
    count: number
    points: number
  }>
}

export interface ReportRangeParams {
  period?: number
  startDate?: string
  endDate?: string
  source?: CouponSource
}
