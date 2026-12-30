/** localStorage / sessionStorage keys — keep in sync with index.html inline scripts. */
export const STORAGE_KEYS = {
  theme: 'oxxila-theme',
  language: 'oxxila-language',
  /** Admin dashboard colour theme: 'dark' | 'light'. */
  adminTheme: 'oxxila-admin-theme',
  /** Admin desktop sidebar rail: '1' collapsed, '0' expanded. */
  adminSidebarCollapsed: 'oxxila-admin-sidebar-collapsed',
  authToken: 'oxxila_access_token',
  user: 'oxxila_user',
  /** The partner dashboard's name, code and menu as last read, so it opens with its frame ready. Gone at sign-out. */
  partnerShell: 'oxxila_partner_shell',
  oauthError: 'oxxila_oauth_error',
  /** Guest cart lines `{ productId, quantity }[]` until the shopper signs in. */
  guestCart: 'oxxila_guest_cart',
  /** Names and photos of the guest cart's lines, for the first screen (boot/firstScreen.js). No prices: those come fresh. */
  guestCartLook: 'oxxila_guest_cart_look',
  /** Keys of orders placed without an account (lib/guestAccess.ts). */
  guestKeys: 'oxxila_guest_keys',
  /** The top bar as last read, so pages the server does not fill in (cart, checkout) open with it in place. */
  topBar: 'oxxila_top_bar',
  /** The visitor's answer to the TikTok question, 'granted' | 'denied'. Written by the Tag Manager tag that shows it. */
  tiktokConsent: 'oxxila_tiktok_marketing_v1',
  /** Orders already reported to the ad pixel from this browser. */
  trackedOrders: 'oxxila_tracked_orders',
  /** Guest browsing history: product ids, newest first (max 20). */
  guestBrowsingHistory: 'oxxila_guest_browsing_history',
  /** Guest wishlist: product ids, newest first. Merged into the account on login. */
  guestWishlist: 'oxxila_guest_wishlist',
  /** Promo code a guest entered; applied automatically after they sign in. */
  pendingCoupon: 'oxxila_pending_coupon',
  /** Random number of a browser that opened a partner's link (lib/invite.ts). */
  visitor: 'oxxila_visitor',
  /** Partner dashboard sidebar: '1' shows icons only. */
  partnerSidebarSlim: 'oxxila_partner_sidebar_slim',
  /** «Later» on the «how you want to be paid» card, until the tab closes. */
  partnerPayLater: 'oxxila_partner_pay_later',
  /** Path to return to after login/register/OAuth (e.g. checkout). */
  authReturnTo: 'oxxila_auth_return_to',
  /** Last dashboard page an admin had open; the storefront "Dashboard" button returns there. */
  adminLastPath: 'oxxila_admin_last_path',
  /** Path a fresh sign-in landed on before the role was known (OAuth); corrected once the profile loads. */
  postLoginLanding: 'oxxila_post_login_landing',
  /** Session-only dashboard low-stock threshold preference. */
  dashboardLowStockThreshold: 'oxxila_dashboard_low_stock_threshold',
} as const
