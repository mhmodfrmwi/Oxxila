// The picture of a group, taken from its first rule, and the ready-made starts for a new one.
import { CalendarPlus, CircleSlash, Clapperboard, Layers, MoonStar, Siren, TrendingUp, Users, VideoOff, type LucideIcon } from 'lucide-react'
import type { GroupRules } from '../../../../types/partnerAutomation'
import type { TileTone } from '../hub/kit'
import { NO_RULES } from './rules'

export function groupLook(r: GroupRules): { icon: LucideIcon; tone: TileTone } {
  if (r.followUp) return { icon: Siren, tone: 'danger' }
  if (r.activity === 'sleeping') return { icon: MoonStar, tone: 'warning' }
  if (r.activity === 'never') return { icon: CircleSlash, tone: 'warning' }
  if (r.activity === 'selling' || r.salesMin !== null || r.salesMax !== null) return { icon: TrendingUp, tone: 'success' }
  if (r.content !== 'any') return r.content === 'made' ? { icon: Clapperboard, tone: 'accent' } : { icon: VideoOff, tone: 'warning' }
  if (r.joinedDays !== null) return { icon: CalendarPlus, tone: 'accent' }
  return { icon: r.tiers.length ? Layers : Users, tone: 'accent' }
}

export const STARTS = [
  { key: 'selling', rules: { ...NO_RULES, activity: 'selling' } },
  { key: 'sleeping', rules: { ...NO_RULES, activity: 'sleeping' } },
  { key: 'noContent', rules: { ...NO_RULES, content: 'none' } },
  { key: 'newcomers', rules: { ...NO_RULES, joinedDays: 30 } },
] as const satisfies readonly { key: string; rules: GroupRules }[]
export type Start = (typeof STARTS)[number]
