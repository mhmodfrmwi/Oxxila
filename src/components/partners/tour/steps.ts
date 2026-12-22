// What each tour of the partner dashboard points at. A step whose part is not on the page (a closed section, an empty
// list, a menu item phones have no room for) is left out when the tour starts.
import {
  PARTNERS_ACCOUNT_PATH, PARTNERS_CAMPAIGNS_PATH, PARTNERS_CHALLENGES_PATH, PARTNERS_DELIVERIES_PATH,
  PARTNERS_KNOWLEDGE_PATH, PARTNERS_LEVELS_PATH, PARTNERS_MONEY_PATH, PARTNERS_POINTS_PATH, PARTNERS_PRODUCTS_PATH,
} from '../../../config/routes'

/** Same ids as the backend's constants/partnerTours.js. */
export const TOUR_IDS = ['main', 'campaigns', 'challenges', 'deliveries', 'products', 'knowledge', 'money', 'points', 'levels', 'account'] as const
export type TourId = (typeof TOUR_IDS)[number]

export interface TourStep {
  /** Its texts: `tour.<tour>.<id>.title` and `.text` in the hub namespace. */
  id: string
  /** The `data-pt` of the part it points at; none = a card in the middle. */
  target?: string
  /** Point at the first thing inside that part (one card of a list), not at all of it. */
  first?: boolean
  /** A menu item: the title is the item's own name, `dash.<menu>`. */
  menu?: string
  /** Phones have a text of their own, `.phone`. */
  phone?: boolean
}

const menu = (id: string, phone?: boolean): TourStep => ({ id, target: `nav-${id}`, menu: id, phone })
const part = (tour: string, id: string, first?: boolean): TourStep => ({ id, target: `${tour}-${id}`, first })

export const TOURS: Record<TourId, readonly TourStep[]> = {
  main: [
    { id: 'welcome' },
    { id: 'code', target: 'code' },
    { id: 'balance', target: 'balance' },
    menu('campaigns'), menu('challenges'), menu('deliveries'), menu('products'), menu('knowledge'), menu('money'), menu('account', true),
    { id: 'help', target: 'page-help' },
  ],
  campaigns: [part('campaigns', 'offers', true), part('campaigns', 'how'), part('campaigns', 'tabs')],
  challenges: [part('challenges', 'rewards'), part('challenges', 'list', true), part('challenges', 'tabs')],
  deliveries: [part('deliveries', 'due'), part('deliveries', 'add'), part('deliveries', 'done')],
  products: [part('products', 'waiting'), part('products', 'list')],
  knowledge: [part('knowledge', 'search'), part('knowledge', 'tabs')],
  money: [part('money', 'balance'), part('money', 'moves'), part('money', 'method')],
  points: [part('points', 'balance'), part('points', 'rewards'), part('points', 'history')],
  levels: [part('levels', 'now'), part('levels', 'all'), part('levels', 'how')],
  account: [part('account', 'details'), part('account', 'payout'), part('account', 'emails'), part('account', 'more')],
}

/** What a page with nothing on it yet gets instead: one card saying what will be there. */
export const ABOUT: TourStep = { id: 'about' }

/** The page each short tour belongs to; it shows the first time that page is opened. */
export const PAGE_TOURS: Record<string, TourId> = {
  [PARTNERS_CAMPAIGNS_PATH]: 'campaigns',
  [PARTNERS_CHALLENGES_PATH]: 'challenges',
  [PARTNERS_DELIVERIES_PATH]: 'deliveries',
  [PARTNERS_PRODUCTS_PATH]: 'products',
  [PARTNERS_KNOWLEDGE_PATH]: 'knowledge',
  [PARTNERS_MONEY_PATH]: 'money',
  [PARTNERS_POINTS_PATH]: 'points',
  [PARTNERS_LEVELS_PATH]: 'levels',
  [PARTNERS_ACCOUNT_PATH]: 'account',
}

/** The part on screen. The same name can be in the sidebar and in the phone's bar: the one that shows wins. */
export function findPart({ target, first }: TourStep): HTMLElement | null {
  if (!target) return null
  const shown = [...document.querySelectorAll<HTMLElement>(`[data-pt="${target}"]`)].find((node) => node.getClientRects().length > 0)
  return (first ? (shown?.firstElementChild as HTMLElement | null | undefined) : null) ?? shown ?? null
}
