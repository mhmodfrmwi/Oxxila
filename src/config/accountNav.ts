// src/config/accountNav.ts
import type { LucideIcon } from 'lucide-react'
import { BadgeCheck, Heart, Package, RotateCcw, Settings, Sparkles } from 'lucide-react'
import {
  ACCOUNT_ORDERS_PATH,
  ACCOUNT_REWARDS_PATH,
  MY_ACCOUNT_PATH,
  PARTNERS_APP_PATH,
  RETURNS_HISTORY_PATH,
  RETURNS_PATH,
  TRACK_ORDER_PATH,
  WISHLIST_PATH,
} from './routes'

export type AccountNavId = 'orders' | 'wishlist' | 'returns' | 'rewards' | 'partner' | 'settings'

export interface AccountNavLink {
  id: AccountNavId
  labelKey: string
  /** Short helper line shown under the label in the header dropdown. */
  hintKey: string
  to: string
  icon: LucideIcon
  /**
   * Path prefixes that also mark this item active (e.g. `/returns` for the returns entry,
   * whose link points at `/returns/history`). `to` is always matched.
   */
  activePrefixes?: readonly string[]
  /** Match `to` exactly instead of as a prefix. */
  end?: boolean
  /** Only certified partners see it. */
  partnerOnly?: boolean
}

export interface AccountNavSection {
  id: 'shopping' | 'account'
  labelKey: string
  items: readonly AccountNavLink[]
}

/**
 * Canonical account navigation — shared by the header dropdown, the mobile drawer and the
 * account sidebar. Gift cards are intentionally hidden for now (the page still exists at
 * `ACCOUNT_GIFT_CARDS_PATH`).
 */
export const ACCOUNT_NAV_SECTIONS: readonly AccountNavSection[] = [
  {
    id: 'shopping',
    labelKey: 'accountNav.sections.shopping',
    items: [
      {
        id: 'orders',
        labelKey: 'accountNav.orders',
        hintKey: 'accountNav.ordersHint',
        to: ACCOUNT_ORDERS_PATH,
        icon: Package,
        activePrefixes: [TRACK_ORDER_PATH],
      },
      {
        id: 'returns',
        labelKey: 'accountNav.returns',
        hintKey: 'accountNav.returnsHint',
        to: RETURNS_HISTORY_PATH,
        icon: RotateCcw,
        activePrefixes: [RETURNS_PATH],
      },
      {
        id: 'rewards',
        labelKey: 'accountNav.rewards',
        hintKey: 'accountNav.rewardsHint',
        to: ACCOUNT_REWARDS_PATH,
        icon: Sparkles,
      },
      {
        id: 'partner',
        labelKey: 'accountNav.partner',
        hintKey: 'accountNav.partnerHint',
        to: PARTNERS_APP_PATH,
        icon: BadgeCheck,
        partnerOnly: true,
      },
      {
        id: 'wishlist',
        labelKey: 'accountNav.wishlist',
        hintKey: 'accountNav.wishlistHint',
        to: WISHLIST_PATH,
        icon: Heart,
      },
    ],
  },
  {
    id: 'account',
    labelKey: 'accountNav.sections.account',
    items: [
      {
        id: 'settings',
        labelKey: 'accountNav.settings',
        hintKey: 'accountNav.settingsHint',
        to: MY_ACCOUNT_PATH,
        icon: Settings,
        // `/account/orders` is its own entry; every other `/account/*` page is a settings tab.
        end: true,
        activePrefixes: [`${MY_ACCOUNT_PATH}/addresses`, `${MY_ACCOUNT_PATH}/change-password`],
      },
    ],
  },
]

/** The sections a given customer sees (the partner entry only for partners, paused ones included). */
export function accountNavSections(hasPartnerPortal: boolean): readonly AccountNavSection[] {
  if (hasPartnerPortal) return ACCOUNT_NAV_SECTIONS
  return ACCOUNT_NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => !item.partnerOnly),
  }))
}

/** Flat list of every account nav link, in display order. */
export const ACCOUNT_NAV_LINKS: readonly AccountNavLink[] = ACCOUNT_NAV_SECTIONS.flatMap(
  (section) => section.items,
)

function matchesPrefix(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`)
}

/** Whether `item` should render as the current page for `pathname`. */
export function isAccountNavActive(item: AccountNavLink, pathname: string) {
  const path = pathname.replace(/\/+$/, '') || '/'
  if (item.end ? path === item.to : matchesPrefix(path, item.to)) return true
  return (item.activePrefixes ?? []).some((prefix) => matchesPrefix(path, prefix))
}
