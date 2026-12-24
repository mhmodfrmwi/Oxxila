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

export interface ContentFile {
  state: FileState
  /** What the team saw on it. null = nobody checked. */
  mark: FileMark | null
  /** The partner was asked for the original. */
  askedAt: string | null
  mediaFile: FileRef | null
}

export interface FileRef {
  _id: string
  mime: string
  size: number
  url: string
  name: string
  source?: FileSource | null
}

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
  ai: { status: 'off' | 'queued' | 'done' | 'failed'; unclear: StatKey[] }
  screenshot: FileRef | null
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
  format: ContentFormat
}

export interface ContentDetail extends ContentCard {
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
  prize: number
  teamWeight: number
}
export interface ContestRow {
  _id: string
  partner: PartnerBrief | null
  platform: ContentPlatform
  url: string | null
  file: ContentFile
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
  endsAt: string
  over: boolean
  settings: ContestSettings
  canApprove: boolean
  rows: ContestRow[]
  winner: { content: string; partner: string; prize: number; score: number; paidAt: string | null } | null
  winners: { month: string; partner: string; prize: number }[]
}

export interface ReviewCounts {
  in_review: number
  owner_unknown: number
  awaiting_partner: number
  changes: number
}

export interface ReviewData {
  rows: ContentCard[]
  counts: ReviewCounts
  pagination?: { page: number; limit: number; total: number; pages: number }
}

export type ReviewStatus = 'queue' | 'changes' | 'approved' | 'rejected' | 'all'

// ── deliveries ──
export interface DeliveryTaskRow {
  kind: TaskKind
  ref: string
  label: string
  status: string
  counts: { review: number; done: number; missing: number; notJoined: number }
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
  }
  contents: { _id: string; status: ContentStatus; format: ContentFormat; url: string | null }[]
  checks: { content: boolean; tag: boolean | null; stats: boolean; file: boolean }
  order: { _id: string; orderRef?: string; status?: string; trackingNo?: string | null } | null
  receivedAt: string | null
}

export interface DeliveriesData {
  head: {
    label: string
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
}

export type LibraryBy = 'task' | 'partner' | 'day'

export interface LibraryFolderRow {
  key: string
  label: string
  count: number
  missing: number
  last: string | null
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

export interface MetaTestResult {
  ok: boolean
  account: { username: string; followers: number | null } | null
  tagsVisible: number
  error?: string
}

export interface MetaSyncResult {
  found: number
  new: number
  updated: number
}

export interface ContentOverview {
  review: number
  uploads: number
  problems: number
  metaDown: boolean
  metaError: string | null
}
