// How a challenge looks: the icon follows what it counts.
import { Banknote, Clapperboard, ShoppingBag, UserPlus, type LucideIcon } from 'lucide-react'

export const METRIC_ICON: Record<string, LucideIcon> = { orders: ShoppingBag, sales: Banknote, newCustomers: UserPlus, content: Clapperboard }

export const REWARD_TINT: Record<'cash' | 'points' | 'boost', 'cash' | 'points' | 'boost'> = { cash: 'cash', points: 'points', boost: 'boost' }
