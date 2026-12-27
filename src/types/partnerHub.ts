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
  /** Days a withdrawal is paid in, and days after delivery an order can still be returned. */
  payoutDays: number
  returnDays: number
  banners?: PartnerBanners
}

/** Editable texts of each public banner. */
export interface PartnerBannerKey {
  home: 'title1' | 'title2' | 'text' | 'code' | 'apply' | 'how' | 'perkCommission' | 'perkProducts' | 'perkChallenges'
  page: 'title1' | 'title2' | 'lead' | 'code'
}
type BannerTexts<K extends string> = Record<`${K}${'Ar' | 'En'}`, string>
/** Set in Website Content → Partner banners. An empty text or picture means the built-in one. */
export interface PartnerBanners {
  home: { enabled: boolean; showCode: boolean; image: string } & BannerTexts<PartnerBannerKey['home']>
  page: { showCode: boolean; image: string; averageOrder: number } & BannerTexts<PartnerBannerKey['page']>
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
export type SocialAccount = 'instagram' | 'facebook' | 'tiktok'

export interface PartnerShell {
  name: string
  email: string
  suspended: boolean
  isNew: boolean
  /** Dashboard tours already finished or skipped. */
  tours?: string[]
  /** The «how it works» guides this partner can open. */
  how?: string[]
  code: string
  discount: PartnerDiscount
  rate: number
  tier: { key: string; nameAr: string; nameEn: string } | null
  view: 'full' | 'sales'
  minWithdrawal: number
  payoutDays: number
  /** `missing`: the accounts that stop them applying and sending until they are saved. */
  social: { instagram: string; facebook: string; tiktok?: string; missing?: SocialAccount[] }
  hasPayout?: boolean
  unread: number
  /** Messages from the team not opened yet, and the pinned one (if any). */
  unreadMessages?: number
  importantMessage?: { _id: string; title: string } | null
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
  | 'contentFound' | 'contentApproved' | 'contentChanges' | 'contentRejected' | 'deliveryReminder' | 'deliveryLate' | 'extensionAdded' | 'problemAnswered' | 'metaDown'
  | 'originalAsked' | 'contestWon' | 'termsUpdated'
  | 'welcomeEarn' | 'welcomeShare' | 'welcomeStart' | 'idle' | 'firstSale' | 'newSale' | 'commissionReady' | 'challengeClose'
  | 'withdrawalRequested' | 'withdrawalApproved' | 'codeIssued'

export interface PartnerNotice {
  _id: string
  type: PartnerNoticeType
  /** Missing when the line has no details (the database drops empty objects). */
  params?: {
    /** Content and deliveries. */
    format?: 'reel' | 'post' | 'story'
    label?: string
    days?: number
    daysLeft?: number
    deliverBy?: string
    /** The best video of the month. */
    month?: string
    prize?: number
    /** Team messages. */
    button?: { label: string; to: string } | null
    important?: boolean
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
    /** Close to a challenge prize. */
    metric?: string
    /** Which nudge: 1, 2 or 3. */
    step?: number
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
  rateMode?: 'level' | 'bonus' | 'fixed'
  rateBonus?: number
  commissionRate?: number
  code?: string
  view?: 'full' | 'sales'
}

export interface PartnerCandidate {
  _id: string
  name: string
  email: string
  phone: string
  avatar?: string | null
  orders: number
  spent: number
  lastOrderAt: string | null
  isPartner: boolean
  suspended?: boolean
  applied: boolean
}

export type CandidateFilter = 'all' | 'buyers' | 'applied'

export interface AddManyResult {
  added: { userId: string; name: string; code: string }[]
  skipped: { userId: string; name: string; reason: 'ALREADY_PARTNER' | 'SUSPENDED' | 'ADMIN_ACCOUNT' | 'INACTIVE' | 'NOT_FOUND' }[]
  url: string
}

/** A message from the team (the inbox at /partners/app/messages). */
export interface TeamMessage {
  _id: string
  title: string
  body: string
  button?: { label: string; to: string } | null
  important?: boolean
  createdAt: string
  readAt?: string | null
}

export interface TeamMessagesPage {
  rows: TeamMessage[]
  unread: number
  page: number
  pages: number
}
