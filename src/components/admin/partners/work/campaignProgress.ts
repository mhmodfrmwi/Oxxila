// Where a campaign stands: its steps, which one it is on, and the one thing to do next.
import type { CampaignFull, CampaignTasks } from '../../../../types/partnerWorkAdmin'

export type StepKey = 'apply' | 'result' | 'ship' | 'content' | 'selling' | 'reward' | 'start' | 'end'

export type NextKey =
  | 'finishDates' | 'open' | 'startBoost' | 'approval' | 'scheduled'
  | 'waitApply' | 'choose' | 'send'
  | 'review' | 'late' | 'shipping' | 'delivering' | 'selling' | 'allDone' | 'nobody' | 'boostRunning'
  | 'done' | 'cancelled'

const NONE: CampaignTasks = { total: 0, done: 0, received: 0, review: 0, late: 0, nextBy: null }
export const tasksOf = (c: CampaignFull) => c.tasks ?? NONE
export const hasBundle = (c: CampaignFull) => (c.reward?.bundle ?? []).length > 0

export function campaignSteps(c: CampaignFull): StepKey[] {
  if (c.kind === 'boost') return ['start', 'end']
  return ['apply', 'result', ...(hasBundle(c) ? (['ship'] as const) : []), c.kind === 'content' ? 'content' : 'selling', 'reward']
}

/** The step it is on now: -1 before it opens, past the last one when it is over. */
export function currentStep(c: CampaignFull): number {
  const steps = campaignSteps(c)
  if (['draft', 'review', 'scheduled', 'cancelled'].includes(c.status)) return -1
  if (c.status === 'done') return steps.length
  if (c.kind === 'boost') return 1
  if (c.status === 'open') return 0
  if (c.status === 'closed') return 1
  const x = tasksOf(c)
  if (x.total > 0 && x.done >= x.total) return steps.indexOf('reward')
  // Someone can deliver while another still waits for the product: the step follows the slowest one.
  if (hasBundle(c) && x.received < x.total && x.done === 0 && x.review === 0) return steps.indexOf('ship')
  return steps.indexOf(c.kind === 'content' ? 'content' : 'selling')
}

export function nextStep(c: CampaignFull): NextKey {
  const x = tasksOf(c)
  switch (c.status) {
    case 'draft':
      if (c.kind === 'boost') return 'startBoost'
      return c.applyUntil && c.resultAt && (!hasBundle(c) || c.shipAt) ? 'open' : 'finishDates'
    case 'review':
      return 'approval'
    case 'scheduled':
      return 'scheduled'
    case 'open':
    case 'closed':
      if (c.counts.undecided > 0) return 'choose'
      return c.counts.accepted + c.counts.declined > 0 ? 'send' : 'waitApply'
    case 'running':
      if (c.kind === 'boost') return 'boostRunning'
      if (x.total === 0) return 'nobody'
      if (x.done >= x.total) return 'allDone'
      if (c.kind === 'sales') return 'selling'
      if (x.review > 0) return 'review'
      if (x.late > 0) return 'late'
      return hasBundle(c) && x.received < x.total ? 'shipping' : 'delivering'
    case 'done':
      return 'done'
    default:
      return 'cancelled'
  }
}
