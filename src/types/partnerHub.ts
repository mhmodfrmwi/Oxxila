// src/types/partnerHub.ts

export interface PartnerTier {
  key: string
  nameAr: string
  nameEn: string
  minMonthlySales: number
  commissionRate: number
}

export interface PartnerDiscount {
  type: 'percentage' | 'fixed'
  value: number
}

export interface PartnerProgram {
  applicationsOpen: boolean
  tiers: PartnerTier[]
  discount: PartnerDiscount
  minWithdrawal: number
  reviewDays: number
  /** How long after a no before applying again. */
  reapplyDays: number
}

export const APPLICATION_INTERESTS = ['ugc', 'affiliate', 'sales', 'design', 'medical', 'events', 'expansion'] as const
export type ApplicationInterest = (typeof APPLICATION_INTERESTS)[number]
export const APPLICATION_FOLLOWERS = ['under5k', '5to20k', '20to100k', 'over100k'] as const
export type ApplicationFollowers = (typeof APPLICATION_FOLLOWERS)[number]

export interface PartnerApplicationPayload {
  name: string
  email: string
  whatsapp: string
  governorate: string
  instagram: string
  facebook: string
  bestContent: string
  interests: ApplicationInterest[]
  area: string
  tiktok: string
  followers: '' | ApplicationFollowers
  contentType: string
  ideas: string
  acceptTerms: boolean
  locale: 'ar' | 'en'
}

export type PartnerApplicationStatus = 'pending' | 'approved' | 'rejected'

/** What the signed-in account can do: apply, wait, or open the dashboard. */
export interface PartnerHubState {
  isPartner: boolean
  suspended: boolean
  /** Accepted, but has not opened the dashboard yet. */
  isNew: boolean
  applicationsOpen: boolean
  application: {
    status: PartnerApplicationStatus
    createdAt: string
    rejectReason: string
    rejectTip: string
    reapplyAt: string | null
    /** What the applicant sent; the email is the account's. */
    answers: Omit<PartnerApplicationPayload, 'acceptTerms' | 'locale'>
  } | null
}

/** Around every dashboard page: who, which code, which rate. */
export interface PartnerShell {
  name: string
  email: string
  suspended: boolean
  isNew: boolean
  code: string
  discount: PartnerDiscount
  rate: number
  tier: { key: string; nameAr: string; nameEn: string } | null
  view: 'full' | 'sales'
  minWithdrawal: number
  payoutDays: number
  social: { instagram: string; facebook: string }
  unread: number
  /** Which work pages the menu shows; home, money and account are always there. */
  tabs: { campaigns: boolean; challenges: boolean; pr: boolean; deliveries: boolean; levels: boolean }
  suspension: { reason: string; at: string | null } | null
  /** Numbers for the menu badges: campaigns to answer or enter, products waiting for an address. */
  counts?: { campaigns: number; products: number; deliveries?: number }
}

export type PartnerNoticeType =
  | 'accepted' | 'levelUp' | 'levelWarn' | 'levelDown' | 'suspended' | 'reactivated'
  | 'withdrawalPaid' | 'withdrawalRejected' | 'adjustment' | 'message'
  | 'campaignNew' | 'batchOpen' | 'campaignInvite' | 'batchInvite' | 'campaignResult' | 'batchResult'
  | 'giftSent' | 'addressNeeded' | 'productShipped' | 'campaignPaid' | 'challengeWon'

export interface PartnerNotice {
  _id: string
  type: PartnerNoticeType
  params: {
    code?: string
    from?: string
    to?: string
    rate?: number
    tier?: string
    missing?: number
    until?: string
    reason?: string
    amount?: number
    reference?: string
    note?: string
    title?: string
    body?: string
    link?: string
    reservedUntil?: string
    campaignId?: string
    batchId?: string
    giftId?: string
    orderId?: string
    number?: number
    result?: string
    trackingNo?: string | null
    titleAr?: string
    titleEn?: string
    nameAr?: string
    nameEn?: string
    challengeId?: string
    rewardType?: 'cash' | 'boost' | 'points'
    value?: number
    items?: { nameAr?: string; nameEn?: string; qty?: number }[]
  }
  read: boolean
  createdAt: string
}

// ── Admin ──

export interface PartnerAccount {
  _id: string
  name: string
  email: string
  phone: string
  code: string | null
  isPartner: boolean
  suspended: boolean
  isAdmin: boolean
  orders: number
  lastOrderAt: string | null
}

export interface PartnerApplicationRow {
  _id: string
  name: string
  email: string
  whatsapp: string
  governorate: string
  instagram: string
  facebook: string
  bestContent: string
  /** Optional extras, empty on older applications. */
  interests?: ApplicationInterest[]
  area?: string
  tiktok?: string
  followers?: '' | ApplicationFollowers
  contentType?: string
  ideas?: string
  locale?: 'ar' | 'en'
  status: PartnerApplicationStatus
  rejectReason: string
  rejectTip: string
  reviewedBy: string | null
  reviewedAt: string | null
  createdAt: string
  account: PartnerAccount | null
  suggestedCode: string | null
  /** Last time the login email went out, and when the partner first opened the dashboard. */
  invitedAt: string | null
  openedAt: string | null
}

/** What the team decides for a partner when letting them in. */
export interface PartnerTerms {
  tier?: string
  commissionRate?: number
  code?: string
  view?: 'full' | 'sales'
}
