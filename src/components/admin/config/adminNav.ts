// src/components/admin/config/adminNav.ts
import {
  Activity,
  AtSign,
  BadgeCheck,
  BarChart3,
  BookOpen,
  Clapperboard,
  ClipboardCheck,
  Boxes,
  Images,
  Cog,
  Gift,
  Globe,
  LayoutDashboard,
  type LucideIcon,
  PackageCheck,
  Percent,
  Settings,
  ShoppingBag,
  SlidersHorizontal,
  Star,
  Trophy,
  UserRoundSearch,
  Users,
  Wallet,
} from 'lucide-react'
import {
  ADMIN_ACTIVITY_LOG_PATH,
  ADMIN_BRANDS_PATH,
  ADMIN_CATEGORIES_PATH,
  ADMIN_CUSTOMERS_PATH,
  ADMIN_DASHBOARD_PATH,
  ADMIN_FAQS_PATH,
  ADMIN_LOYALTY_PATH,
  ADMIN_LOYALTY_REWARDS_PATH,
  ADMIN_PARTNERS_PATH,
  ADMIN_PARTNER_APPLICATIONS_PATH,
  ADMIN_PARTNER_CAMPAIGNS_PATH,
  ADMIN_PARTNER_CHALLENGES_PATH,
  ADMIN_PARTNER_KNOWLEDGE_FAQS_PATH,
  ADMIN_PARTNER_KNOWLEDGE_GUIDES_PATH,
  ADMIN_PARTNER_KNOWLEDGE_HOW_PATH,
  ADMIN_PARTNER_KNOWLEDGE_MEDIA_PATH,
  ADMIN_PARTNER_KNOWLEDGE_PATH,
  ADMIN_PARTNER_KNOWLEDGE_TEMPLATES_PATH,
  ADMIN_PARTNER_LEVELS_PATH,
  ADMIN_PARTNER_LIST_PATH,
  ADMIN_PARTNER_AUTOMATION_PATH,
  ADMIN_PARTNER_ACTIVITY_PATH,
  ADMIN_PARTNER_GROUPS_PATH,
  ADMIN_PARTNER_MESSAGES_PATH,
  ADMIN_PARTNER_PAID_PATH,
  ADMIN_PARTNER_PR_PATH,
  ADMIN_PARTNER_CONTENT_PATH,
  ADMIN_PARTNER_LOOSE_PATH,
  ADMIN_PARTNER_UNOWNED_PATH,
  ADMIN_PARTNER_DELIVERIES_PATH,
  ADMIN_PARTNER_CONTENT_SETTINGS_PATH,
  ADMIN_PARTNER_RISK_PATH,
  ADMIN_PARTNER_WORK_REVIEW_PATH,
  ADMIN_PARTNER_CONTEST_PATH,
  ADMIN_PARTNER_RULES_PATH,
  ADMIN_PARTNER_VIEW_PATH,
  ADMIN_PARTNER_WITHDRAWALS_PATH,
  ADMIN_REPORTS_PARTNERS_PATH,
  ADMIN_MARKETING_BANNERS_PATH,
  ADMIN_MARKETING_COUPONS_PATH,
  ADMIN_MARKETING_OFFERS_PATH,
  ADMIN_MARKETING_TOP_BAR_PATH,
  ADMIN_ORDERS_PATH,
  ADMIN_MEDIA_PATH,
  ADMIN_PRODUCTS_PATH,
  ADMIN_PROMOTIONS_PATH,
  ADMIN_REPORTS_COUPONS_PATH,
  ADMIN_REPORTS_PATH,
  ADMIN_REPORTS_POINTS_PATH,
  ADMIN_REPORTS_PRODUCTS_PATH,
  ADMIN_RETURNS_PATH,
  ADMIN_REVIEWS_PATH,
  ADMIN_SETTINGS_PATH,
  ADMIN_SETTINGS_ROLES_PATH,
  ADMIN_SHIPPING_PATH,
  ADMIN_SUBCATEGORIES_PATH,
  ADMIN_WEBSITE_CONTENT_PATH,
  adminWebsiteContentTabPath,
} from '../../../config/routes'
import type { AdminPermissionsMap, AdminTabKey } from '../../../types/adminPermissions'

/**
 * Admin navigation tree — the single source for the sidebar, mobile drawer,
 * in-page sub-tabs, breadcrumbs and route-level RBAC.
 *
 * Group → item (icon, optional children) → sub-tab (leaf route).
 */

export type AdminNavBadge = 'pendingReturns' | 'pendingApplications' | 'contentReview' | 'contentLoose' | 'contentUnowned' | 'contentDeliveries' | 'partnerRisk'

export interface AdminNavLeaf {
  id: string
  labelKey: string
  to: string
  /** RBAC tab that must be readable. `null` = no tab check. */
  permission: AdminTabKey | null
  /** This tab opens it too. */
  orPermission?: AdminTabKey
  /** Exact match only (no nested routes). */
  end?: boolean
  superAdminOnly?: boolean
  badge?: AdminNavBadge
  /** One line saying what the page is for. A section whose pages have it shows them as cards. */
  hintKey?: string
  icon?: LucideIcon
  /** Only the icon in the row of tabs (settings, at its end). */
  quiet?: boolean
}

export interface AdminNavItem {
  id: string
  labelKey: string
  icon: LucideIcon
  /** Set for items without children. */
  leaf?: AdminNavLeaf
  children?: AdminNavLeaf[]
}

export interface AdminNavGroup {
  id: string
  /** Omitted for the untitled first group (dashboard). */
  labelKey?: string
  items: AdminNavItem[]
}

const leaf = (
  id: string,
  labelKey: string,
  to: string,
  permission: AdminTabKey | null,
  extra: Partial<AdminNavLeaf> = {},
): AdminNavLeaf => ({ id, labelKey, to, permission, ...extra })

export const ADMIN_NAV_TREE: readonly AdminNavGroup[] = [
  {
    id: 'home',
    items: [
      {
        id: 'dashboard',
        labelKey: 'admin.nav.dashboard',
        icon: LayoutDashboard,
        leaf: leaf('dashboard', 'admin.nav.dashboard', ADMIN_DASHBOARD_PATH, 'dashboard', {
          end: true,
        }),
      },
    ],
  },
  {
    id: 'catalog',
    labelKey: 'admin.nav.groups.catalog',
    items: [
      {
        id: 'catalog',
        labelKey: 'admin.nav.catalog',
        icon: Boxes,
        children: [
          leaf('products', 'admin.nav.products', ADMIN_PRODUCTS_PATH, 'products'),
          leaf('categories', 'admin.nav.categories', ADMIN_CATEGORIES_PATH, 'categories'),
          leaf('subcategories', 'admin.nav.subcategories', ADMIN_SUBCATEGORIES_PATH, 'subcategories'),
          leaf('brands', 'admin.nav.brands', ADMIN_BRANDS_PATH, 'brands'),
        ],
      },
      {
        id: 'media',
        labelKey: 'admin.nav.media',
        icon: Images,
        leaf: leaf('media', 'admin.nav.media', ADMIN_MEDIA_PATH, 'products', { orPermission: 'partnerContent' }),
      },
    ],
  },
  {
    id: 'sales',
    labelKey: 'admin.nav.groups.sales',
    items: [
      {
        id: 'ordersHub',
        labelKey: 'admin.nav.orders',
        icon: ShoppingBag,
        children: [
          leaf('orders', 'admin.nav.allOrders', ADMIN_ORDERS_PATH, 'orders'),
          leaf('returns', 'admin.nav.returns', ADMIN_RETURNS_PATH, 'returns', {
            badge: 'pendingReturns',
          }),
          leaf('shipping', 'admin.nav.shipping', ADMIN_SHIPPING_PATH, 'shipping'),
        ],
      },
      {
        id: 'customersHub',
        labelKey: 'admin.nav.customers',
        icon: Users,
        children: [
          leaf('customers', 'admin.nav.allCustomers', ADMIN_CUSTOMERS_PATH, 'customers'),
          leaf('reviews', 'admin.nav.reviews', ADMIN_REVIEWS_PATH, 'reviews'),
        ],
      },
    ],
  },
  {
    id: 'marketing',
    labelKey: 'admin.nav.groups.marketing',
    items: [
      {
        id: 'promotionsHub',
        labelKey: 'admin.nav.promotionsHub',
        icon: Percent,
        children: [
          leaf('promotions', 'admin.nav.autoPromotions', ADMIN_PROMOTIONS_PATH, 'promotions'),
          leaf('topBar', 'admin.nav.topBar', ADMIN_MARKETING_TOP_BAR_PATH, 'promotions'),
          leaf('coupons', 'admin.nav.coupons', ADMIN_MARKETING_COUPONS_PATH, 'settings'),
          leaf('offers', 'admin.nav.offers', ADMIN_MARKETING_OFFERS_PATH, 'settings'),
          leaf('banners', 'admin.nav.banners', ADMIN_MARKETING_BANNERS_PATH, 'settings'),
        ],
      },
      {
        id: 'loyaltyHub',
        labelKey: 'admin.nav.loyalty',
        icon: Star,
        children: [
          leaf('loyaltyRules', 'admin.nav.loyaltyRules', ADMIN_LOYALTY_PATH, 'loyalty', { end: true }),
          leaf('loyaltyRewards', 'admin.nav.loyaltyRewards', ADMIN_LOYALTY_REWARDS_PATH, 'loyalty'),
        ],
      },
    ],
  },
  {
    id: 'partners',
    labelKey: 'admin.nav.groups.partners',
    items: [
      {
        id: 'partnerOverview',
        labelKey: 'admin.nav.partnerOverview',
        icon: Activity,
        leaf: leaf('partnerOverview', 'admin.nav.partnerOverview', ADMIN_PARTNERS_PATH, 'partners', { end: true }),
      },
      {
        id: 'partnersHub',
        labelKey: 'admin.nav.partnersHub',
        icon: BadgeCheck,
        children: [
          leaf('partners', 'admin.nav.partners', ADMIN_PARTNER_LIST_PATH, 'partners'),
          leaf('partnerApplications', 'admin.nav.partnerApplications', ADMIN_PARTNER_APPLICATIONS_PATH, 'partners', {
            badge: 'pendingApplications',
          }),
          leaf('partnerLevels', 'admin.nav.partnerLevels', ADMIN_PARTNER_LEVELS_PATH, 'partners'),
          leaf('partnerView', 'admin.nav.partnerView', ADMIN_PARTNER_VIEW_PATH, 'partners'),
          leaf('partnerRisk', 'admin.nav.partnerRisk', ADMIN_PARTNER_RISK_PATH, 'partners', { badge: 'partnerRisk' }),
          leaf('partnerMessages', 'admin.nav.partnerMessages', ADMIN_PARTNER_MESSAGES_PATH, 'partners'),
          leaf('partnerAutomation', 'admin.nav.partnerAutomation', ADMIN_PARTNER_AUTOMATION_PATH, 'partners'),
          leaf('partnerGroups', 'admin.nav.partnerGroups', ADMIN_PARTNER_GROUPS_PATH, 'partners'),
          leaf('partnerActivity', 'admin.nav.partnerActivity', ADMIN_PARTNER_ACTIVITY_PATH, 'partners', { orPermission: 'partnerPayouts' }),
        ],
      },
      {
        id: 'partnerChallenges',
        labelKey: 'admin.nav.partnerChallenges',
        icon: Trophy,
        children: [
          leaf('partnerCampaigns', 'admin.nav.partnerCampaigns', ADMIN_PARTNER_CAMPAIGNS_PATH, 'partners'),
          leaf('partnerRanking', 'admin.nav.partnerRanking', ADMIN_PARTNER_CHALLENGES_PATH, 'partners'),
          leaf('partnerWorkReview', 'admin.nav.partnerWorkReview', ADMIN_PARTNER_WORK_REVIEW_PATH, 'partners'),
        ],
      },
      {
        id: 'partnerPr',
        labelKey: 'admin.nav.partnerPr',
        icon: Gift,
        leaf: leaf('partnerPr', 'admin.nav.partnerPr', ADMIN_PARTNER_PR_PATH, 'partners'),
      },
      {
        id: 'partnerContent',
        labelKey: 'admin.nav.partnerContent',
        icon: Clapperboard,
        children: [
          leaf('partnerContentReview', 'admin.nav.partnerContentReview', ADMIN_PARTNER_CONTENT_PATH, 'partnerContent', { end: true, badge: 'contentReview', icon: ClipboardCheck, hintKey: 'admin.nav.hint.review' }),
          leaf('partnerDeliveries', 'admin.nav.partnerDeliveries', ADMIN_PARTNER_DELIVERIES_PATH, 'partnerContent', { badge: 'contentDeliveries', icon: PackageCheck, hintKey: 'admin.nav.hint.deliveries' }),
          leaf('partnerLoose', 'admin.nav.partnerLoose', ADMIN_PARTNER_LOOSE_PATH, 'partnerContent', { badge: 'contentLoose', icon: AtSign, hintKey: 'admin.nav.hint.loose' }),
          leaf('partnerUnowned', 'admin.nav.partnerUnowned', ADMIN_PARTNER_UNOWNED_PATH, 'partnerContent', { badge: 'contentUnowned', icon: UserRoundSearch, hintKey: 'admin.nav.hint.unowned' }),
          leaf('partnerContest', 'admin.nav.partnerContest', ADMIN_PARTNER_CONTEST_PATH, 'partnerContent', { icon: Trophy, hintKey: 'admin.nav.hint.contest' }),
          leaf('partnerContentSettings', 'admin.nav.partnerContentSettings', ADMIN_PARTNER_CONTENT_SETTINGS_PATH, 'partnerContent', { icon: Settings, quiet: true }),
        ],
      },
      {
        id: 'partnerKnowledge',
        labelKey: 'admin.nav.partnerKnowledge',
        icon: BookOpen,
        children: [
          leaf('knowledgeBrowse', 'admin.nav.knowledgeBrowse', ADMIN_PARTNER_KNOWLEDGE_PATH, 'knowledge'),
          leaf('knowledgeFaqs', 'admin.nav.knowledgeFaqs', ADMIN_PARTNER_KNOWLEDGE_FAQS_PATH, 'knowledge'),
          leaf('knowledgeHow', 'admin.nav.knowledgeHow', ADMIN_PARTNER_KNOWLEDGE_HOW_PATH, 'knowledge'),
          leaf('knowledgeGuides', 'admin.nav.knowledgeGuides', ADMIN_PARTNER_KNOWLEDGE_GUIDES_PATH, 'knowledge'),
          leaf('knowledgeMedia', 'admin.nav.knowledgeMedia', ADMIN_PARTNER_KNOWLEDGE_MEDIA_PATH, 'knowledge'),
          leaf('knowledgeTemplates', 'admin.nav.knowledgeTemplates', ADMIN_PARTNER_KNOWLEDGE_TEMPLATES_PATH, 'knowledge'),
        ],
      },
      {
        id: 'partnerMoney',
        labelKey: 'admin.nav.partnerMoney',
        icon: Wallet,
        children: [
          leaf('partnerWithdrawals', 'admin.nav.partnerWithdrawals', ADMIN_PARTNER_WITHDRAWALS_PATH, 'partnerPayouts', { end: true, orPermission: 'partnerTransfers' }),
          leaf('partnerPaid', 'admin.nav.partnerPaid', ADMIN_PARTNER_PAID_PATH, 'partnerPayouts', { orPermission: 'partnerTransfers' }),
        ],
      },
      {
        id: 'partnerSettings',
        labelKey: 'admin.nav.partnerSettings',
        icon: SlidersHorizontal,
        leaf: leaf('partnerRules', 'admin.nav.partnerSettings', ADMIN_PARTNER_RULES_PATH, 'partners'),
      },
    ],
  },
  {
    id: 'insights',
    labelKey: 'admin.nav.groups.insights',
    items: [
      {
        id: 'reportsHub',
        labelKey: 'admin.nav.reports',
        icon: BarChart3,
        children: [
          leaf('reportsOverview', 'admin.nav.reportsOverview', ADMIN_REPORTS_PATH, 'reports', { end: true }),
          leaf('reportsProducts', 'admin.nav.reportsProducts', ADMIN_REPORTS_PRODUCTS_PATH, 'reports'),
          leaf('reportsCoupons', 'admin.nav.reportsCoupons', ADMIN_REPORTS_COUPONS_PATH, 'reports'),
          leaf('reportsPoints', 'admin.nav.reportsPoints', ADMIN_REPORTS_POINTS_PATH, 'reports'),
          leaf('reportsPartners', 'admin.nav.reportsPartners', ADMIN_REPORTS_PARTNERS_PATH, 'reports'),
        ],
      },
    ],
  },
  {
    id: 'content',
    labelKey: 'admin.nav.groups.content',
    items: [
      {
        id: 'websiteContent',
        labelKey: 'admin.nav.websiteContent',
        icon: Globe,
        children: [
          leaf('contactSocial', 'admin.websiteContent.tabs.contactSocial', ADMIN_WEBSITE_CONTENT_PATH, 'websiteContent', { end: true }),
          leaf('utilityBar', 'admin.websiteContent.tabs.utilityBar', adminWebsiteContentTabPath('utility-bar'), 'websiteContent'),
          leaf('howItWorks', 'admin.websiteContent.tabs.howItWorks', adminWebsiteContentTabPath('how-it-works'), 'websiteContent'),
          leaf('instagram', 'admin.websiteContent.tabs.instagram', adminWebsiteContentTabPath('instagram'), 'websiteContent'),
          leaf('certificate', 'admin.websiteContent.tabs.certificate', adminWebsiteContentTabPath('certificate'), 'websiteContent'),
          leaf('partnerBanners', 'admin.websiteContent.tabs.partnerBanners', adminWebsiteContentTabPath('partner-banners'), 'websiteContent'),
          leaf('seo', 'admin.websiteContent.tabs.seo', adminWebsiteContentTabPath('seo'), 'websiteContent'),
          leaf('faqs', 'admin.nav.faqs', ADMIN_FAQS_PATH, 'faqs'),
        ],
      },
    ],
  },
  {
    id: 'admin',
    labelKey: 'admin.nav.groups.admin',
    items: [
      {
        id: 'settingsHub',
        labelKey: 'admin.nav.settings',
        icon: Cog,
        children: [
          leaf('settingsGeneral', 'admin.nav.settingsGeneral', ADMIN_SETTINGS_PATH, 'settings', { end: true }),
          leaf('roles', 'admin.nav.roles', ADMIN_SETTINGS_ROLES_PATH, 'roles'),
          leaf('activityLog', 'admin.nav.activityLog', ADMIN_ACTIVITY_LOG_PATH, null, {
            superAdminOnly: true,
          }),
        ],
      },
    ],
  },
]

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

export function itemLeaves(item: AdminNavItem): AdminNavLeaf[] {
  return item.children ?? (item.leaf ? [item.leaf] : [])
}

export function allNavLeaves(tree: readonly AdminNavGroup[] = ADMIN_NAV_TREE): AdminNavLeaf[] {
  return tree.flatMap((group) => group.items.flatMap(itemLeaves))
}

export function leafMatches(leafNode: AdminNavLeaf, pathname: string): boolean {
  const path = pathname.replace(/\/$/, '') || '/'
  if (path === leafNode.to) return true
  if (leafNode.end) return false
  return path.startsWith(`${leafNode.to}/`)
}

/** The most specific leaf for a path (longest matching route). */
export function findNavLeaf(
  pathname: string,
  tree: readonly AdminNavGroup[] = ADMIN_NAV_TREE,
): AdminNavLeaf | null {
  let best: AdminNavLeaf | null = null
  for (const candidate of allNavLeaves(tree)) {
    if (leafMatches(candidate, pathname) && (!best || candidate.to.length > best.to.length)) {
      best = candidate
    }
  }
  return best
}

export interface ActiveAdminNav {
  group: AdminNavGroup
  item: AdminNavItem
  leaf: AdminNavLeaf
}

export function findActiveNav(
  pathname: string,
  tree: readonly AdminNavGroup[] = ADMIN_NAV_TREE,
): ActiveAdminNav | null {
  const target = findNavLeaf(pathname, tree)
  if (!target) return null
  for (const group of tree) {
    for (const item of group.items) {
      if (itemLeaves(item).some((l) => l.id === target.id)) {
        return { group, item, leaf: target }
      }
    }
  }
  return null
}

/** Any one of these, readable, opens the leaf. */
export const leafPermissions = (leafNode: AdminNavLeaf): AdminTabKey[] => [leafNode.permission, leafNode.orPermission].filter((tab) => tab != null)

function canSeeLeaf(
  leafNode: AdminNavLeaf,
  permissions: AdminPermissionsMap,
  isSuperAdmin: boolean,
): boolean {
  if (leafNode.superAdminOnly && !isSuperAdmin) return false
  if (!leafNode.permission) return true
  return leafPermissions(leafNode).some((tab) => permissions[tab]?.read)
}

/** Drops leaves the admin cannot read; drops items/groups left empty. */
export function filterAdminNavTree(
  permissions: AdminPermissionsMap | null,
  isSuperAdmin: boolean,
  tree: readonly AdminNavGroup[] = ADMIN_NAV_TREE,
): AdminNavGroup[] {
  if (!permissions) return []
  return tree
    .map((group) => ({
      ...group,
      items: group.items
        .map((item): AdminNavItem | null => {
          if (item.children) {
            const children = item.children.filter((c) => canSeeLeaf(c, permissions, isSuperAdmin))
            return children.length ? { ...item, children } : null
          }
          return item.leaf && canSeeLeaf(item.leaf, permissions, isSuperAdmin) ? item : null
        })
        .filter((item): item is AdminNavItem => item !== null),
    }))
    .filter((group) => group.items.length > 0)
}

/** Where a parent item links to: its first visible sub-tab. */
export function itemHref(item: AdminNavItem): string {
  return itemLeaves(item)[0]?.to ?? ADMIN_DASHBOARD_PATH
}
