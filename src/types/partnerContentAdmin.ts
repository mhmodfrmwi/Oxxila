// src/types/partnerContentAdmin.ts — admin side of phase 5 (contract: phase5-api.md §5 and §9).
// Money (`reward.cash`) is absent without the "partnerPayouts" permission.

import type { MediaFile } from './mediaLibrary'

export type ContentFormat = 'reel' | 'post' | 'story'
export type ContentPlatform = 'instagram' | 'facebook' | 'tiktok' | 'other'
export type ContentSource = 'partner_link' | 'admin' | 'meta_ig_tag' | 'meta_fb_mention' | 'meta_story'
export type ContentStatus = 'owner_unknown' | 'awaiting_partner' | 'in_review' | 'changes' | 'approved' | 'rejected' | 'gone'
export type StatKey = 'views' | 'reach' | 'likes' | 'comments' | 'shares' | 'saves' | 'replies' | 'linkClicks'
export type StatSource = 'meta' | 'ai' | 'manual'
export type TaskKind = 'campaign' | 'batch'
export type FileState = 'none' | 'task' | 'saved' | 'not_needed'
export const STAT_KEYS: StatKey[] = ['views', 'reach', 'likes', 'comments', 'shares', 'saves', 'replies', 'linkClicks']

export type FileMark = 'clean' | 'watermark'
/** Where a saved file came from. */
export type FileSource = 'partner_upload' | 'meta_download' | 'admin_upload'

export interface Person {
  _id: string
  name: string
}

export interface ContentFile {
  state: FileState
  /** Who of the team is bringing it. */
  claimedBy: Person | null
  claimedAt: string | null
  /** What the team saw on it. null = nobody checked. */
  mark: FileMark | null
  /** The partner was asked for the original. */
  askedAt: string | null
  /** The partner said the video follows. */
  expectedAt: string | null
  /** The partner no longer has it. */
  noFile: { reason: 'deleted' | 'vanished' | 'other'; note: string; at: string } | null
  mediaFile: FileRef | null
}

export interface FileRef {
  _id: string
  mime: string
  size: number
  url: string
  name: string
  source?: FileSource | null
  /** A signed address that opens without the sign-in header, for img and video. */
  watch: string
  poster: string | null
  /** iPhone's HEVC: some browsers cannot play it. */
  hevc?: boolean
}

/** Why a number is missing (services/partners/content/stats.js). */
export type MissingWhy = 'tiktok' | 'facebook' | 'other' | 'story' | 'private' | 'personal' | 'no_handle' | 'not_found' | 'hidden' | 'off' | 'waiting'
export type AiReason = 'unclear' | 'not_stats' | 'bad_key' | 'daily_limit' | 'bad_model' | 'network' | 'busy' | 'no_file' | 'bad_answer'

export interface PartnerBrief {
  _id: string
  name: string
  code: string | null
  instagram?: string
}

export interface ContentTask {
  kind: TaskKind | 'none'
  ref: string | null
  item: string | null
  label: string | null
}

export interface ContentCard {
  _id: string
  partner: PartnerBrief | null
  suggestion: PartnerBrief | null
  platform: ContentPlatform
  format: ContentFormat
  url: string | null
  source: ContentSource
  authorHandle: string | null
  postedAt: string | null
  expiresAt: string | null
  hoursLeft: number | null
  task: ContentTask
  match: 'none' | 'suggested' | 'confirmed' | 'auto'
  status: ContentStatus
  stats: Record<StatKey, number | null>
  statsSource: Partial<Record<StatKey, StatSource>>
  statsAt: string | null
  missing: Partial<Record<StatKey, MissingWhy>>
  /** `proposed`: what it read and nobody took yet. */
  ai: { status: 'off' | 'queued' | 'done' | 'failed'; unclear: StatKey[]; proposed: Partial<Record<StatKey, number>> | null; reason: AiReason | null; readAt: string | null }
  /** Screenshots of the numbers, and of the post itself. */
  statShots: FileRef[]
  postShot: FileRef | null
  caption: string
  /** Posted from another account than the one this partner saved. */
  otherAccount: boolean
  /** The team said this account is this partner's: its next posts go to them. */
  linked: boolean
  /** Meta stopped showing it. */
  missingAt: string | null
  /** true: Meta saw our tag. null: open the post to know. */
  tag: true | null
  storyFile: FileRef | null
  file: ContentFile
  review: { by?: string; at?: string; note?: string } | null
  /** 1 to 5, for the best video of the month. */
  rating: number | null
  late: boolean
  gone: { at: string; lastStats?: unknown } | null
  createdAt: string
}

export interface ContentLite {
  _id: string
  partner: PartnerBrief | null
  platform: ContentPlatform
  format: ContentFormat
  url: string | null
  status: ContentStatus
  task: ContentTask
  file: ContentFile
  postShot: FileRef | null
  storyFile: FileRef | null
  authorHandle: string | null
  expiresAt: string | null
  hoursLeft: number | null
  createdAt: string
}

export interface HistoryRow {
  status: ContentStatus
  at: string
  by: string | null
  note?: string
}

export interface RelinkTask {
  kind: TaskKind
  ref: string
  item: string
  label: string
  /** What the task takes. */
  formats: ContentFormat[]
}

/** What approving it will do. `cash`: only for who may see money. */
export interface ApprovalEffect {
  task: { label: string; approved: number; count: number; completes: boolean } | null
  cash: number | null
  file: 'saved' | 'story' | 'meta' | 'task'
}

export interface ContentDetail extends ContentCard {
  effect: ApprovalEffect
  can: { ai: boolean; meta: boolean }
  history: HistoryRow[]
  tasks: RelinkTask[]
  about: {
    /** The team chose the products; otherwise they are the task's. */
    chosen: boolean
    since: string
    products: { _id: string; nameAr: string; nameEn: string; image: string | null }[]
    /** Orders of these products through this partner since the post. */
    sold: { orders: number; units: number; sales?: number } | null
  }
}

// ── The best video of the month ──
export interface ContestSettings {
  enabled: boolean
  /** Absent for who may not see money. */
  prize?: number
  teamWeight: number
  /** YYYY-MM-DD, Cairo; null = no limit on that side. */
  startDay: string | null
  endDay: string | null
}
export interface ContestRow {
  _id: string
  partner: PartnerBrief | null
  platform: ContentPlatform
  url: string | null
  file: ContentFile
  postShot: FileRef | null
  stats: Partial<Record<StatKey, number | null>>
  rating: number | null
  performance: number
  engagement: number
  noStats: boolean
  score: number
  rank: number
  approvedAt: string
}
export interface ContestData {
  month: string
  startsAt: string
  endsAt: string
  state: 'off' | 'scheduled' | 'running' | 'ended'
  over: boolean
  settings: ContestSettings
  canApprove: boolean
  rows: ContestRow[]
  winner: { content: string; partner: string; prize?: number; score: number; paidAt: string | null } | null
  winners: { month: string; partner: string; prize?: number }[]
}

export interface ReviewCounts {
  /** Approved, and its video is still not here. */
  files: number
  in_review: number
  changes: number
  missing: number
}

export interface ReviewData {
  rows: ContentCard[]
  counts: ReviewCounts
  pagination?: { page: number; limit: number; total: number; pages: number }
}

export type ReviewStatus = 'queue' | 'changes' | 'approved' | 'rejected' | 'missing' | 'files' | 'all'

// ── content without a task ──
export interface LooseGroup {
  key: string
  platform: ContentPlatform
  handle: string | null
  partner: PartnerBrief | null
  suggestion: PartnerBrief | null
  posts: ContentCard[]
}
export interface LooseData {
  known: (LooseGroup & { partner: PartnerBrief; tasks: RelinkTask[] })[]
  unknown: LooseGroup[]
  waiting: number
  metaOn: boolean
  lastSyncAt: string | null
}

// ── deliveries ──
export interface ProductPicture {
  id: string
  name: string
  image: string | null
}

export interface DeliveryPost extends ContentLite {
  views: number | null
  late: boolean
}

export interface DeliveryTaskRow {
  kind: TaskKind
  ref: string
  label: string
  status: string
  counts: { review: number; done: number; missing: number; late: number; problems: number }
  picture: string | null
  products: ProductPicture[]
  /** The last posts sent for it. */
  posts: DeliveryPost[]
  dueAt: string | null
}

export type DeliveryState =
  | 'waiting_product'
  | 'due'
  | 'in_review'
  | 'changes'
  | 'done'
  | 'late'
  | 'missed'
  | 'paused'
  | 'quit'
  | 'cancelled'

export interface ProblemInfo {
  kind: 'not_arrived' | 'broken' | 'wrong'
  note: string
  photo?: { _id: string; url: string } | string | null
  at: string
  state: 'open' | 'resent' | 'cancelled'
  answerNote?: string
  answeredAt?: string
}

export interface DeliveryRow {
  item: string
  partner: { _id: string; name: string; code: string | null } | null
  delivery: {
    state: DeliveryState
    deliverBy: string | null
    extension: { days: number; by: string } | null
    problem: ProblemInfo | null
    quit: { at: string; reason: string; afterReceipt?: boolean } | null
    doneAt: string | null
  }
  /** How many posts the task asks for, and how many count. */
  count: number
  sent: number
  contents: DeliveryPost[]
  checks: { content: boolean; tag: boolean | null; stats: boolean; file: boolean }
  order: { _id: string; orderRef?: string; status?: string; trackingNo?: string | null } | null
  receivedAt: string | null
}

export interface DeliveriesData {
  head: {
    label: string
    status: string
    picture: string | null
    products: ProductPicture[]
    required: string
    tag: string
    deadline: string
    reward: { cash?: number; product: string | null }
  }
  groups: {
    review: DeliveryRow[]
    done: DeliveryRow[]
    missing: DeliveryRow[]
    notJoined: { partner: { _id: string; name: string; code: string | null }; lastActive: string | null }[]
  }
}

export interface ProblemRow {
  kind: TaskKind
  item: string
  partner: { _id: string; name: string; code: string | null } | null
  product: string | null
  problem: ProblemInfo
  label: string
}

// ── uploads and library ──
export interface UploadRow {
  content: ContentLite
  folderLabel: string
  /** Meta may have the file: ask for it before doing it by hand. */
  canFetch: boolean
  since: string
  storyVanishAt: string | null
  uploadedBy?: string | null
  uploadedAt?: string
}

export interface UploadsData {
  today: UploadRow[]
  late: UploadRow[]
  doneToday: UploadRow[]
  days: { day: string; missing: number; total: number; allDone: boolean }[]
  reminder: { hour: number }
  metaOn: boolean
}

export type LibraryBy = 'task' | 'partner' | 'day'

export interface LibraryFolderRow {
  key: string
  label: string
  count: number
  missing: number
  /** Files of work nobody reviewed yet. */
  waiting: number
  last: string | null
  pictures: string[]
}

export interface LibraryData {
  folders: LibraryFolderRow[]
  totals: { files: number; missing: number }
}

export interface FolderData {
  label: string
  files: MediaFile[]
  missing: ContentLite[]
  pagination?: { page: number; limit: number; total: number; pages: number }
}

// ── settings ──
export interface ContentSettings {
  meta: {
    enabled: boolean
    igTags: boolean
    fbMentions: boolean
    stories: boolean
    health?: { ok: boolean; lastOkAt?: string | null; lastError?: string | null; lastErrorAt?: string | null; lastSyncAt?: string | null }
    tokenSet: boolean
    igUser?: string | null
    page?: string | null
  }
  ai: { enabled: boolean; provider?: string; model: string; available: boolean }
  autoConfirmHours: number
  reminderDays: number
  extendDays: number
  uploadReminderHour: number
  storyReminderHours: number
  limits: { videoMb: number; imageMb: number; screenshotMb: number; minFreeGb: number }
}

export interface ContentSettingsPatch {
  meta?: Partial<Pick<ContentSettings['meta'], 'enabled' | 'igTags' | 'fbMentions' | 'stories'>>
  ai?: { enabled?: boolean; model?: string }
  autoConfirmHours?: number
  reminderDays?: number
  extendDays?: number
  uploadReminderHour?: number
  storyReminderHours?: number
  limits?: Partial<ContentSettings['limits']>
}

export type TestWhat = 'instagram' | 'facebook' | 'ai'
export interface TestResult {
  what: TestWhat
  ok: boolean
  reason?: 'no_key' | 'network' | 'bad_key' | 'no_permission' | 'daily_limit' | 'bad_model' | 'busy' | 'other'
  name?: string
  followers?: number | null
  posts?: number
  error?: string
}

export interface MetaSyncResult {
  found: number
  new: number
  updated: number
  missing: number
}

export interface ContentOverview {
  review: number
  uploads: number
  problems: number
  metaDown: boolean
  metaError: string | null
}
