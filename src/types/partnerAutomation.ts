// Automatic partner messages and saved groups, as the admin API gives them.
export interface SeriesRules { enabled: boolean; since: string | null; days: number[] }
export type NoticeKey = 'firstSale' | 'newSale' | 'commissionReady' | 'challengeClose'

export interface AutomationData {
  welcome: SeriesRules
  idle: SeriesRules
  events: Record<NoticeKey, boolean>
  /** Times each message was sent in the last `countedDays` days: welcomeEarn, idle1, firstSale, … */
  sent: Record<string, number>
  countedDays: number
  /** Cairo hours messages may go out in. */
  hours: { from: number; to: number }
}
export interface AutomationPatch {
  welcome?: Partial<Pick<SeriesRules, 'enabled' | 'days'>>
  idle?: Partial<Pick<SeriesRules, 'enabled' | 'days'>>
  events?: Partial<Record<NoticeKey, boolean>>
}

export interface GroupRules {
  days: number
  tiers: string[]
  activity: 'any' | 'selling' | 'sleeping' | 'never'
  salesMin: number | null
  salesMax: number | null
  content: 'any' | 'made' | 'none'
  joinedDays: number | null
  followUp: boolean
}
export interface GroupMember { _id: string; name: string; code: string; avatar: string }
export interface PartnerGroup { _id: string; name: string; rules: GroupRules; /** Added by hand, whatever the rules say. */ people: GroupMember[]; count: number; members: GroupMember[] }
