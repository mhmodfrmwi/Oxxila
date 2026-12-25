// Where one partner stands in a campaign: the group they count in, how urgent it is, and the sentence that says it.
import type { DeliveryRow, DeliveryState } from '../../../../types/partnerContentAdmin'

export type Bucket = 'review' | 'late' | 'open' | 'done' | 'closed'
export const BUCKETS = ['review', 'late', 'open', 'done'] as const

const BUCKET: Record<DeliveryState, Bucket> = {
  in_review: 'review',
  late: 'late',
  due: 'open',
  changes: 'open',
  waiting_product: 'open',
  paused: 'open',
  done: 'done',
  missed: 'closed',
  quit: 'closed',
  cancelled: 'closed',
}
export const CLOSED: DeliveryState[] = ['done', 'cancelled', 'quit', 'missed']
export const hasProblem = (r: DeliveryRow) => r.delivery.problem?.state === 'open'

/** A problem nobody answered waits on the team, like a post to review. */
export const bucketOf = (r: DeliveryRow): Bucket => (hasProblem(r) ? 'review' : BUCKET[r.delivery.state])

const ORDER: Bucket[] = ['review', 'late', 'open', 'done', 'closed']
export function byUrgency(a: DeliveryRow, b: DeliveryRow) {
  const group = ORDER.indexOf(bucketOf(a)) - ORDER.indexOf(bucketOf(b))
  if (group) return group
  if (hasProblem(a) !== hasProblem(b)) return hasProblem(a) ? -1 : 1
  if (bucketOf(a) === 'done') return +new Date(b.delivery.doneAt ?? 0) - +new Date(a.delivery.doneAt ?? 0)
  return +new Date(a.delivery.deliverBy ?? 8e15) - +new Date(b.delivery.deliverBy ?? 8e15)
}

const DAY = 86_400_000
type T = (key: string, values?: Record<string, unknown>) => string

export function sayWhere(r: DeliveryRow, t: T, date: (d: string | null | undefined) => string, num: (n: number) => string, now = Date.now()): { text: string; tone: string } {
  const { state, deliverBy, doneAt, problem } = r.delivery
  const quiet = 'text-primary-text/75'
  if (hasProblem(r)) return { text: t(`content.problem.kind_${problem!.kind}`), tone: 'text-support-error' }
  // Whole days only: three hours late is not «a day late» yet, and three hours left is still the last day.
  const days = deliverBy ? Math.floor(Math.abs(+new Date(deliverBy) - now) / DAY) : 0
  const got = r.receivedAt ? ` · ${t('content.deliv.received', { d: date(r.receivedAt) })}` : ''
  switch (state) {
    case 'in_review': return { text: `${r.count > 1 ? t('content.where.sentOf', { n: num(r.sent), all: num(r.count) }) : t('content.where.sent', { d: date(r.contents[0]?.createdAt) })}`, tone: 'text-accent' }
    case 'late': return { text: `${t('content.where.late', { count: days, n: num(days) })}${got}`, tone: 'text-support-error' }
    case 'due': return { text: `${r.sent ? `${t('content.where.sentOf', { n: num(r.sent), all: num(r.count) })} · ` : ''}${deliverBy ? t('content.where.left', { count: days, n: num(days) }) : t('content.dstate.due')}`, tone: quiet }
    case 'changes': return { text: t('content.where.changes'), tone: 'text-support-warning' }
    case 'waiting_product': return { text: t('content.where.product'), tone: quiet }
    case 'done': return { text: t('content.where.done', { d: date(doneAt) }), tone: 'text-support-success' }
    default: return { text: t(`content.dstate.${state}`), tone: quiet }
  }
}
