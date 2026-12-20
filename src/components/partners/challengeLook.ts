// How a challenge looks: the colour and the picture follow its period, the icon follows what it counts.
import { Banknote, Clapperboard, ShoppingBag, UserPlus, type LucideIcon } from 'lucide-react'
import type { Tone } from './dashParts'

export const METRIC_ICON: Record<string, LucideIcon> = { orders: ShoppingBag, sales: Banknote, newCustomers: UserPlus, content: Clapperboard }

export type PeriodArt = 'day' | 'week' | 'month' | 'range'
const TONE: Record<PeriodArt, Tone> = { day: 't-wa', week: 't-v', month: 't-ok', range: 't-ro' }

export const periodArt = (period: string): PeriodArt => (period in TONE ? (period as PeriodArt) : 'range')
export const periodTone = (period: string): Tone => TONE[periodArt(period)]
