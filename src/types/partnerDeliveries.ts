// src/types/partnerDeliveries.ts — the partner's deliveries (phase 5): tasks, contents, requirements.

export type TaskKind = 'campaign' | 'batch'
export type ContentFormat = 'reel' | 'post' | 'story'

export type DeliveryState =
  | 'waiting_product' | 'due' | 'in_review' | 'changes' | 'done' | 'late' | 'missed' | 'paused' | 'quit' | 'cancelled'

export type ContentStatus = 'owner_unknown' | 'awaiting_partner' | 'in_review' | 'changes' | 'approved' | 'rejected' | 'gone'

export interface MyContent {
  _id: string
  platform: 'instagram' | 'facebook' | 'tiktok' | 'other'
  format: ContentFormat
  url: string | null
  status: ContentStatus
  task: { kind: TaskKind | 'none'; ref: string | null; label: string | null }
  postedAt: string | null
  createdAt: string
  note: string
  late: boolean
  authorHandle: string | null
  /** Screenshots of the numbers, and of the post itself. */
  shots: { _id: string; url: string }[]
  postShot: { _id: string; url: string } | null
  /** The video itself: may it be sent now, did the team ask for it, do they have it as it left the phone,
   *  and did the partner start sending it and not finish. */
  file: { send: boolean; asked: boolean; original: boolean; owed: boolean }
}

export interface TaskProblem {
  kind: 'not_arrived' | 'broken' | 'wrong'
  note: string
  state: 'open' | 'resent' | 'cancelled'
  answerNote: string
  answeredAt: string | null
  at: string
}

export interface TaskStep {
  key: 'received' | 'posted' | 'delivered' | 'review'
  at: string | null
  done: boolean
  state?: 'wait' | 'changes' | 'approved'
}

export interface TaskCard {
  kind: TaskKind
  /** The entry / request id. */
  item: string
  /** The campaign / batch id. */
  ref: string
  title: string
  product: { name: string; image: string | null } | null
  required: { anyOf: ContentFormat[]; count: number; text: string }
  tag: string
  adLabel: boolean
  publicAccount: boolean
  delivery: {
    state: DeliveryState
    deliverBy: string | null
    daysLeft: number | null
    extension: { days: number; by: 'partner' | 'admin'; at: string } | null
    problem: TaskProblem | null
    canExtend: boolean
    extendDays: number
    canProblem: boolean
    canQuit: boolean
    quit: { at: string; reason: string } | null
  }
  steps: TaskStep[]
  contents: MyContent[]
  waiting: MyContent | null
  note: string
}

export interface TaskDetail extends TaskCard {
  requirements: {
    goal?: string
    dos?: string[]
    donts?: string[]
    exampleUrl?: string | null
    minSeconds?: number | null
    maxSeconds?: number | null
    ideas?: string
    idea?: unknown
  }
}

export interface DeliveriesPayload {
  due: TaskCard[]
  delivered: MyContent[]
  counts: { due: number; review: number; done: number }
  meta: { ok: boolean; igTags: boolean }
  /** The numbers of this partner's Instagram posts come by themselves. */
  autoNumbers: boolean
}

export interface ShotFiles {
  statShots?: File[]
  postShot?: File | null
}

export interface AddContentInput extends ShotFiles {
  type: 'post' | 'story'
  url?: string
  format?: 'post' | 'reel'
  /** 'none' for free content. */
  task: { kind: TaskKind; item: string } | 'none'
  story?: File | null
  /** The video goes after the form, in pieces. */
  videoNext?: boolean
  /** They no longer have the file, and why. */
  noFile?: { reason: NoFileReason; note: string } | null
}

export type NoFileReason = 'deleted' | 'vanished' | 'other'

export type ProblemKind = 'not_arrived' | 'broken' | 'wrong'
