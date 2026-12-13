// src/utils/partnerPreview.ts
// Admin challenge → what the partner page draws, for the dashboard previews.
import type { ChallengeProgress, PartnerChallenge } from '../types/partner'

export type ChallengeShape = Pick<PartnerChallenge, 'nameAr' | 'nameEn' | 'period' | 'metric' | 'levels' | 'audience' | 'startsAt' | 'endsAt'> & {
  _id?: string
}

/** The current window of a period (browser time; close enough for a preview). */
function windowFor(c: ChallengeShape, now: Date): { start: Date; end: Date } {
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  if (c.period === 'range') {
    return { start: c.startsAt ? new Date(c.startsAt) : start, end: c.endsAt ? new Date(c.endsAt) : new Date(start.getTime() + 7 * 864e5) }
  }
  if (c.period === 'day') return { start, end: new Date(start.getTime() + 864e5) }
  if (c.period === 'week') {
    start.setDate(start.getDate() - ((start.getDay() + 1) % 7)) // weeks start on Saturday
    return { start, end: new Date(start.getTime() + 7 * 864e5) }
  }
  start.setDate(1)
  return { start, end: new Date(start.getFullYear(), start.getMonth() + 1, 1) }
}

/** Turn an admin challenge (or the one being edited) into what the partner page draws. */
export function toPreviewProgress(c: ChallengeShape, progress: number, now = new Date()): ChallengeProgress {
  const win = windowFor(c, now)
  const upcoming = win.start.getTime() > now.getTime()
  const shown = upcoming ? 0 : progress
  return {
    _id: c._id ?? 'preview',
    nameAr: c.nameAr,
    nameEn: c.nameEn || c.nameAr,
    period: c.period,
    metric: c.metric,
    audience: c.audience,
    exclusive: c.audience === 'some',
    hidden: false,
    levels: [...c.levels]
      .sort((a, b) => a.target - b.target)
      .map((lv) => ({ ...lv, award: shown >= lv.target ? { _id: 'preview', status: 'pending' as const } : null })),
    progress: shown,
    delivered: 0,
    startsAt: win.start.toISOString(),
    endsAt: win.end.toISOString(),
    upcoming,
    ended: win.end.getTime() <= now.getTime(),
  }
}

