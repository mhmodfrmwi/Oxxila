// The parts of the programme with a «how it works» guide: their icons, and the page each one explains.
import { Clapperboard, Layers, Megaphone, Package, Rocket, TicketPercent, Trophy, Wallet, type LucideIcon } from 'lucide-react'
import {
  PARTNERS_APP_PATH, PARTNERS_CAMPAIGNS_PATH, PARTNERS_CHALLENGES_PATH, PARTNERS_DELIVERIES_PATH, PARTNERS_LEVELS_PATH, PARTNERS_MONEY_PATH, PARTNERS_PRODUCTS_PATH,
} from '../../../config/routes'
import type { HowTopic } from '../../../types/partnerKnowledge'

export const HOW_LOOK: Record<HowTopic, { icon: LucideIcon; page: string; menu: string }> = {
  start: { icon: Rocket, page: PARTNERS_APP_PATH, menu: 'home' },
  commission: { icon: TicketPercent, page: PARTNERS_MONEY_PATH, menu: 'money' },
  campaigns: { icon: Megaphone, page: PARTNERS_CAMPAIGNS_PATH, menu: 'campaigns' },
  products: { icon: Package, page: PARTNERS_PRODUCTS_PATH, menu: 'products' },
  challenges: { icon: Trophy, page: PARTNERS_CHALLENGES_PATH, menu: 'challenges' },
  deliveries: { icon: Clapperboard, page: PARTNERS_DELIVERIES_PATH, menu: 'deliveries' },
  money: { icon: Wallet, page: PARTNERS_MONEY_PATH, menu: 'money' },
  levels: { icon: Layers, page: PARTNERS_LEVELS_PATH, menu: 'levels' },
}
