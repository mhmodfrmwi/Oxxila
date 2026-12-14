/** Landing page — matches backend OAUTH_SUCCESS_REDIRECT (…/home). */
export const HOME_PATH = '/home'

export const DOCS_PATH = '/docs'

/** CMS About page — redirects to /docs (designed About + policies hub). */
export const ABOUT_PATH = '/about'

export const TERMS_PATH = '/terms'

export const PRIVACY_PATH = '/privacy'

/** Static legal page (public/legal.html): privacy, terms and data deletion in one place. It is plain
 * HTML so Meta's crawler can read it without JavaScript; these are the links given to Meta. */
export const LEGAL_PAGE_URL = '/legal.html'
export const LEGAL_PRIVACY_URL = `${LEGAL_PAGE_URL}#privacy`
export const LEGAL_TERMS_URL = `${LEGAL_PAGE_URL}#terms`
export const LEGAL_DATA_DELETION_URL = `${LEGAL_PAGE_URL}#data-deletion`

export const REFUND_POLICY_PATH = '/refund-policy'

export const SHIPPING_POLICY_PATH = '/shipping-policy'

export const SHOP_PATH = '/shop'

export const CATEGORIES_PATH = '/categories'

export const PRODUCTS_PATH = '/products'

export const LOGIN_PATH = '/login'

export const REGISTER_PATH = '/register'

export const FORGOT_PASSWORD_PATH = '/forgot-password'

export const VERIFY_OTP_PATH = '/forgot-password/verify'

export const RESET_PASSWORD_PATH = '/reset-password'

export const CHANGE_PASSWORD_PATH = '/change-password'

export const SEARCH_PATH = '/search'

export const CART_PATH = '/cart'

export const MY_ACCOUNT_PATH = '/account'

export const ACCOUNT_ORDERS_PATH = '/account/orders'

export const ADDRESSES_PATH = '/account/addresses'

export const ADD_ADDRESS_PATH = '/account/addresses/add'

export const ACCOUNT_CHANGE_PASSWORD_PATH = '/account/change-password'

export type AccountSettingsTab = 'profile' | 'addresses' | 'security' | 'returns' | 'invite'

/** Settings page (`/account`) opened on a given tab. */
export function accountSettingsPath(tab: AccountSettingsTab) {
  return tab === 'profile' ? MY_ACCOUNT_PATH : `${MY_ACCOUNT_PATH}?tab=${tab}`
}

/** Points & rewards hub (balance, invite code, rewards to claim, history). */
export const ACCOUNT_REWARDS_PATH = '/account/rewards'
export const ACCOUNT_PARTNER_PATH = '/account/partner'

export const ACCOUNT_GIFT_CARDS_PATH = '/account/gift-cards'

export const CHECKOUT_PATH = '/checkout'

export const PAYMENT_PATH = '/checkout/payment'

export const PAYMENT_CALLBACK_PATH = '/payment-callback'

/** Stripe / Paymob success redirect — backend sets this as the provider success URL. */
export function paymentCallbackPath(sessionId: string) {
  return `${PAYMENT_CALLBACK_PATH}?session=${encodeURIComponent(sessionId)}`
}

export const ORDER_CONFIRMATION_PATH = '/checkout/confirmation'

export function orderConfirmationPath(orderId: string) {
  return `${ORDER_CONFIRMATION_PATH}/${orderId}`
}

export const TRACK_ORDER_PATH = '/track/order'

export function trackOrderPath(orderId: string) {
  return `${TRACK_ORDER_PATH}/${orderId}`
}

export const COLLECTIONS_PATH = '/collections'

export function collectionPath(slug: string) {
  return `${COLLECTIONS_PATH}/${slug}`
}

export const RETURNS_PATH = '/returns'

/** Settings → "Request a return" with one order pre-selected. */
export function returnRequestPath(orderId: string) {
  return `${accountSettingsPath('returns')}&order=${encodeURIComponent(orderId)}`
}

export const RETURNS_HISTORY_PATH = '/returns/history'

export const WISHLIST_PATH = '/wishlist'

/** Admin dashboard root (role-gated). */
export const ADMIN_PATH = '/admin'

export const ADMIN_DASHBOARD_PATH = ADMIN_PATH
export const ADMIN_REPORTS_PATH = `${ADMIN_PATH}/reports`
export const ADMIN_REPORTS_PRODUCTS_PATH = `${ADMIN_REPORTS_PATH}/products`
export const ADMIN_REPORTS_COUPONS_PATH = `${ADMIN_REPORTS_PATH}/coupons`
export const ADMIN_REPORTS_POINTS_PATH = `${ADMIN_REPORTS_PATH}/points`
export const ADMIN_REPORTS_PARTNERS_PATH = `${ADMIN_REPORTS_PATH}/partners`

export function adminReportProductPath(productId: string) {
  return `${ADMIN_REPORTS_PATH}/products/${productId}`
}

export const ADMIN_PRODUCTS_PATH = `${ADMIN_PATH}/products`
export const ADMIN_CATEGORIES_PATH = `${ADMIN_PATH}/categories`
export const ADMIN_BRANDS_PATH = `${ADMIN_PATH}/brands`
export const ADMIN_SUBCATEGORIES_PATH = `${ADMIN_PATH}/subcategories`
export const ADMIN_FAQS_PATH = `${ADMIN_PATH}/faqs`
export const ADMIN_ORDERS_PATH = `${ADMIN_PATH}/orders`
export const ADMIN_CUSTOMERS_PATH = `${ADMIN_PATH}/customers`
export const ADMIN_REVIEWS_PATH = `${ADMIN_PATH}/reviews`
export const ADMIN_SHIPPING_PATH = `${ADMIN_PATH}/shipping`
export const ADMIN_RETURNS_PATH = `${ADMIN_PATH}/returns`
export const ADMIN_PROMOTIONS_PATH = `${ADMIN_PATH}/promotions`
export const ADMIN_LOYALTY_PATH = `${ADMIN_PATH}/loyalty`
export const ADMIN_LOYALTY_REWARDS_PATH = `${ADMIN_LOYALTY_PATH}/rewards`
export const ADMIN_PARTNERS_PATH = `${ADMIN_PATH}/partners`
export const ADMIN_PARTNER_CHALLENGES_PATH = `${ADMIN_PARTNERS_PATH}/challenges`
export const ADMIN_PARTNER_WITHDRAWALS_PATH = `${ADMIN_PARTNERS_PATH}/withdrawals`
export const ADMIN_MARKETING_PATH = `${ADMIN_PATH}/marketing`
export const ADMIN_MARKETING_COUPONS_PATH = `${ADMIN_MARKETING_PATH}/coupons`
export const ADMIN_MARKETING_OFFERS_PATH = `${ADMIN_MARKETING_PATH}/offers`
export const ADMIN_MARKETING_BANNERS_PATH = `${ADMIN_MARKETING_PATH}/banners`
export const ADMIN_MARKETING_TOP_BAR_PATH = `${ADMIN_MARKETING_PATH}/top-bar`
export const ADMIN_SETTINGS_PATH = `${ADMIN_PATH}/settings`
export const ADMIN_SETTINGS_ROLES_PATH = `${ADMIN_SETTINGS_PATH}/roles`

export const ADMIN_ACTIVITY_LOG_PATH = `${ADMIN_PATH}/activity-log`

export const ADMIN_WEBSITE_CONTENT_PATH = `${ADMIN_PATH}/website-content`

export function adminWebsiteContentTabPath(slug: string) {
  return `${ADMIN_WEBSITE_CONTENT_PATH}/${slug}`
}
