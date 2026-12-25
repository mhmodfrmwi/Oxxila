/** Landing page. */
export const HOME_PATH = '/'

/** Old landing address: still the backend's OAUTH_SUCCESS_REDIRECT, and in shared invite links. */
export const LEGACY_HOME_PATH = '/home'

export const DOCS_PATH = '/docs'

/** CMS About page — redirects to /docs (designed About + policies hub). */
export const ABOUT_PATH = '/about'

export const TERMS_PATH = '/terms'

export const PRIVACY_PATH = '/privacy'

/** Privacy, terms and data deletion in one page, in the site design. The same text is also served as
 * plain HTML at /legal.html, which is what Meta's crawler reads (see vite.config.ts). */
export const LEGAL_PATH = '/legal'
export const LEGAL_PRIVACY_PATH = `${LEGAL_PATH}#privacy`
export const LEGAL_TERMS_PATH = `${LEGAL_PATH}#terms`
export const LEGAL_DATA_DELETION_PATH = `${LEGAL_PATH}#data-deletion`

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

/** Partners programme: public page, application, and the one-time onboarding after acceptance. */
export const PARTNERS_PATH = '/partners'
export const PARTNERS_APPLY_PATH = `${PARTNERS_PATH}/apply`
export const PARTNERS_ONBOARDING_PATH = `${PARTNERS_PATH}/onboarding`
/** Partner dashboard (signed-in partners only). */
export const PARTNERS_APP_PATH = `${PARTNERS_PATH}/app`
export const PARTNERS_NOTIFICATIONS_PATH = `${PARTNERS_APP_PATH}/notifications`
export const PARTNERS_MESSAGES_PATH = `${PARTNERS_APP_PATH}/messages`
export const PARTNERS_MONEY_PATH = `${PARTNERS_APP_PATH}/money`
/** The partner's store points, swapped for rewards without leaving the dashboard. */
export const PARTNERS_POINTS_PATH = `${PARTNERS_APP_PATH}/points`
export const PARTNERS_LEVELS_PATH = `${PARTNERS_APP_PATH}/levels`
export const PARTNERS_KNOWLEDGE_PATH = `${PARTNERS_APP_PATH}/knowledge`
/** One system's «how it works» guide, or one step in it. */
export const partnerHowPath = (topic: string, step?: string) => `${PARTNERS_KNOWLEDGE_PATH}/how/${topic}${step ? `#${step}` : ''}`
export const PARTNERS_ACCOUNT_PATH = `${PARTNERS_APP_PATH}/account`
export const PARTNERS_CAMPAIGNS_PATH = `${PARTNERS_APP_PATH}/campaigns`
export const PARTNERS_CHALLENGES_PATH = `${PARTNERS_APP_PATH}/challenges`
export const PARTNERS_DELIVERIES_PATH = `${PARTNERS_APP_PATH}/deliveries`
/** Phase 5: one task, adding content, and the task's actions. */
export const partnerTaskPath = (kind: 'campaign' | 'batch', item: string) => `${PARTNERS_DELIVERIES_PATH}/${kind}/${item}`
export const PARTNERS_ADD_CONTENT_PATH = `${PARTNERS_DELIVERIES_PATH}/add`
export const partnerTaskActionPath = (kind: 'campaign' | 'batch', item: string, action: 'extend' | 'problem' | 'quit') => `${partnerTaskPath(kind, item)}/${action}`
export const PARTNERS_PRODUCTS_PATH = `${PARTNERS_APP_PATH}/products`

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
export const ADMIN_MEDIA_PATH = `${ADMIN_PATH}/media`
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
export const ADMIN_PARTNER_APPLICATIONS_PATH = `${ADMIN_PARTNERS_PATH}/applications`
export const ADMIN_PARTNER_CHALLENGES_PATH = `${ADMIN_PARTNERS_PATH}/challenges`
export const ADMIN_PARTNER_CHALLENGE_ROUNDS_PATH = `${ADMIN_PARTNER_CHALLENGES_PATH}/rounds`
/** One challenge; `tab` = now | past | best. */
export const adminChallengePath = (id: string, tab?: string) => `${ADMIN_PARTNER_CHALLENGES_PATH}/${id}${tab ? `?tab=${tab}` : ''}`
/** One finished round. */
export const adminChallengeRoundPath = (id: string) => `${ADMIN_PARTNER_CHALLENGE_ROUNDS_PATH}/${id}`
export const ADMIN_PARTNER_WITHDRAWALS_PATH = `${ADMIN_PARTNERS_PATH}/withdrawals`
export const ADMIN_PARTNER_PAID_PATH = `${ADMIN_PARTNER_WITHDRAWALS_PATH}/paid`
export const ADMIN_PARTNER_LIST_PATH = `${ADMIN_PARTNERS_PATH}/list`
export const ADMIN_PARTNER_LEVELS_PATH = `${ADMIN_PARTNERS_PATH}/levels`
export const ADMIN_PARTNER_VIEW_PATH = `${ADMIN_PARTNERS_PATH}/view`
export const ADMIN_PARTNER_MESSAGES_PATH = `${ADMIN_PARTNERS_PATH}/messages`
export const ADMIN_PARTNER_AUTOMATION_PATH = `${ADMIN_PARTNERS_PATH}/automation`
export const ADMIN_PARTNER_GROUPS_PATH = `${ADMIN_PARTNERS_PATH}/groups`
export const ADMIN_PARTNER_ACTIVITY_PATH = `${ADMIN_PARTNERS_PATH}/activity`
export const ADMIN_PARTNER_WORK_REVIEW_PATH = `${ADMIN_PARTNERS_PATH}/work-review`
export const ADMIN_PARTNER_CONTEST_PATH = `${ADMIN_PARTNERS_PATH}/contest`
export const ADMIN_PARTNER_RISK_PATH = `${ADMIN_PARTNERS_PATH}/review`
export const ADMIN_PARTNER_RULES_PATH = `${ADMIN_PARTNERS_PATH}/rules`
/** One partner's page. */
export const adminPartnerPath = (id: string) => `${ADMIN_PARTNER_LIST_PATH}/${id}`
/** Phase 4: campaigns, PR batches and PR stock. */
export const ADMIN_PARTNER_CAMPAIGNS_PATH = `${ADMIN_PARTNERS_PATH}/campaigns`
export const ADMIN_PARTNER_CAMPAIGNS_DONE_PATH = `${ADMIN_PARTNER_CAMPAIGNS_PATH}/done`
export const ADMIN_PARTNER_CAMPAIGN_NEW_PATH = `${ADMIN_PARTNER_CAMPAIGNS_PATH}/new`
export const adminCampaignPath = (id: string) => `${ADMIN_PARTNER_CAMPAIGNS_PATH}/${id}`
export const adminCampaignEditPath = (id: string) => `${ADMIN_PARTNER_CAMPAIGNS_PATH}/${id}/edit`
export const ADMIN_PARTNER_PR_PATH = `${ADMIN_PARTNERS_PATH}/pr`
export const ADMIN_PARTNER_PR_NEW_PATH = `${ADMIN_PARTNER_PR_PATH}/new`
export const ADMIN_PARTNER_PR_STOCK_PATH = `${ADMIN_PARTNER_PR_PATH}/stock`
export const adminBatchPath = (id: string) => `${ADMIN_PARTNER_PR_PATH}/batches/${id}`
export const adminBatchEditPath = (id: string) => `${ADMIN_PARTNER_PR_PATH}/batches/${id}/edit`
/** Phase 5: content review, deliveries, upload tasks, media library, Meta and AI settings. */
export const ADMIN_PARTNER_CONTENT_PATH = `${ADMIN_PARTNERS_PATH}/content`
export const adminContentPath = (id: string) => `${ADMIN_PARTNER_CONTENT_PATH}/item/${id}`
export const ADMIN_PARTNER_DELIVERIES_PATH = `${ADMIN_PARTNER_CONTENT_PATH}/deliveries`
export const adminDeliveriesPath = (kind: 'campaign' | 'batch', ref: string) => `${ADMIN_PARTNER_DELIVERIES_PATH}/${kind}/${ref}`
export const ADMIN_PARTNER_UPLOADS_PATH = `${ADMIN_PARTNER_CONTENT_PATH}?status=files`
export const adminLibraryFolderPath = (by: 'task' | 'partner' | 'day', key: string) => `${ADMIN_MEDIA_PATH}/partners/${by}/${encodeURIComponent(key)}`
/** Posts that tag us and belong to no task. */
export const ADMIN_PARTNER_LOOSE_PATH = `${ADMIN_PARTNER_CONTENT_PATH}/loose`
export const ADMIN_PARTNER_UNOWNED_PATH = `${ADMIN_PARTNER_CONTENT_PATH}/unowned`
export const ADMIN_PARTNER_CONTENT_SETTINGS_PATH = `${ADMIN_PARTNER_CONTENT_PATH}/settings`
/** مركز المعرفة: reading it as the partner does, and editing its questions, product guides, pictures and ready texts. */
export const ADMIN_PARTNER_KNOWLEDGE_PATH = `${ADMIN_PARTNERS_PATH}/knowledge`
export const ADMIN_PARTNER_KNOWLEDGE_FAQS_PATH = `${ADMIN_PARTNER_KNOWLEDGE_PATH}/faqs`
export const ADMIN_PARTNER_KNOWLEDGE_GUIDES_PATH = `${ADMIN_PARTNER_KNOWLEDGE_PATH}/guides`
export const adminGuidePath = (productId: string) => `${ADMIN_PARTNER_KNOWLEDGE_GUIDES_PATH}/${productId}`
/** Editing the «how it works» guides; reading them is under /knowledge/how. */
export const ADMIN_PARTNER_KNOWLEDGE_HOW_PATH = `${ADMIN_PARTNER_KNOWLEDGE_PATH}/systems`
export const adminHowPath = (topic: string) => `${ADMIN_PARTNER_KNOWLEDGE_HOW_PATH}/${topic}`
export const ADMIN_PARTNER_KNOWLEDGE_MEDIA_PATH = `${ADMIN_PARTNER_KNOWLEDGE_PATH}/media`
export const ADMIN_PARTNER_KNOWLEDGE_TEMPLATES_PATH = `${ADMIN_PARTNER_KNOWLEDGE_PATH}/templates`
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
