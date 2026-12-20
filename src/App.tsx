// src/App.tsx
import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import {
  ACCOUNT_CHANGE_PASSWORD_PATH,
  ACCOUNT_GIFT_CARDS_PATH,
  ACCOUNT_PARTNER_PATH,
  ACCOUNT_REWARDS_PATH,
  ACCOUNT_ORDERS_PATH,
  ADD_ADDRESS_PATH,
  ADDRESSES_PATH,
  accountSettingsPath,
  CART_PATH,
  CATEGORIES_PATH,
  CHANGE_PASSWORD_PATH,
  CHECKOUT_PATH,
  DOCS_PATH,
  ABOUT_PATH,
  TERMS_PATH,
  PRIVACY_PATH,
  LEGAL_PATH,
  LEGAL_PRIVACY_PATH,
  LEGAL_TERMS_PATH,
  REFUND_POLICY_PATH,
  SHIPPING_POLICY_PATH,
  FORGOT_PASSWORD_PATH,
  HOME_PATH,
  LOGIN_PATH,
  MY_ACCOUNT_PATH,
  ORDER_CONFIRMATION_PATH,
  PAYMENT_PATH,
  PAYMENT_CALLBACK_PATH,
  PRODUCTS_PATH,
  REGISTER_PATH,
  RESET_PASSWORD_PATH,
  COLLECTIONS_PATH,
  SEARCH_PATH,
  SHOP_PATH,
  TRACK_ORDER_PATH,
  VERIFY_OTP_PATH,
  RETURNS_PATH,
  RETURNS_HISTORY_PATH,
  WISHLIST_PATH,
  ADMIN_PATH,
  PARTNERS_ACCOUNT_PATH,
  PARTNERS_APP_PATH,
  PARTNERS_CAMPAIGNS_PATH,
  PARTNERS_CHALLENGES_PATH,
  PARTNERS_DELIVERIES_PATH,
  PARTNERS_LEVELS_PATH,
  PARTNERS_MONEY_PATH,
  PARTNERS_PRODUCTS_PATH,
  PARTNERS_APPLY_PATH,
  PARTNERS_FORGOT_PATH,
  PARTNERS_LOGIN_PATH,
  PARTNERS_NEW_PASSWORD_PATH,
  PARTNERS_NOTIFICATIONS_PATH,
  PARTNERS_PATH,
  PARTNERS_RESEND_PATH,
  PARTNERS_RESET_PATH,
  PARTNERS_WELCOME_PATH,
} from './config/routes'
import { AppErrorBoundary } from './components/ui/AppErrorBoundary'
import { AppRouteFallback } from './components/ui/AppRouteFallback'

const loadRequireAdmin = () => import('./components/admin/RequireAdmin')
const loadAdminLayout = () => import('./components/admin/layout/AdminLayout')
const loadAdminDashboardPage = () => import('./pages/admin/AdminDashboardPage')

// Opening the dashboard directly: fetch the admin gate, layout and home page in parallel
// instead of one after another as each lazy component renders.
if (typeof window !== 'undefined' && window.location.pathname.startsWith(ADMIN_PATH)) {
  void loadRequireAdmin()
  void loadAdminLayout()
  if (window.location.pathname.replace(/\/+$/, '') === ADMIN_PATH.replace(/\/+$/, '')) void loadAdminDashboardPage()
}

const RequireAdmin = lazy(() =>
  loadRequireAdmin().then((module) => ({
    default: module.RequireAdmin,
  })),
)
const AdminLayout = lazy(() =>
  loadAdminLayout().then((module) => ({
    default: module.AdminLayout,
  })),
)

const LandingPage = lazy(() =>
  import('./pages/LandingPage').then((module) => ({ default: module.LandingPage })),
)
const LegalPage = lazy(() =>
  import('./pages/LegalPage').then((module) => ({ default: module.LegalPage })),
)
const DocsPage = lazy(() =>
  import('./pages/DocsPage').then((module) => ({ default: module.DocsPage })),
)
const ShopPage = lazy(() =>
  import('./pages/ShopPage').then((module) => ({ default: module.ShopPage })),
)
const CartPage = lazy(() =>
  import('./pages/CartPage').then((module) => ({ default: module.CartPage })),
)
const AccountPage = lazy(() =>
  import('./pages/AccountPage').then((module) => ({ default: module.AccountPage })),
)
const AccountOrdersPage = lazy(() =>
  import('./pages/AccountOrdersPage').then((module) => ({
    default: module.AccountOrdersPage,
  })),
)
const RewardsPage = lazy(() =>
  import('./pages/RewardsPage').then((module) => ({ default: module.RewardsPage })),
)
const PartnerPage = lazy(() =>
  import('./pages/PartnerPage').then((module) => ({ default: module.PartnerPage })),
)
const GiftCardsPage = lazy(() =>
  import('./pages/GiftCardsPage').then((module) => ({ default: module.GiftCardsPage })),
)
const CheckoutPage = lazy(() =>
  import('./pages/CheckoutPage').then((module) => ({ default: module.CheckoutPage })),
)
const PaymentPage = lazy(() =>
  import('./pages/PaymentPage').then((module) => ({ default: module.PaymentPage })),
)
const PaymentCallbackPage = lazy(() =>
  import('./pages/PaymentCallbackPage').then((module) => ({
    default: module.PaymentCallbackPage,
  })),
)
const OrderConfirmationPage = lazy(() =>
  import('./pages/OrderConfirmationPage').then((module) => ({
    default: module.OrderConfirmationPage,
  })),
)
const TrackOrderPage = lazy(() =>
  import('./pages/TrackOrderPage').then((module) => ({ default: module.TrackOrderPage })),
)
const AddAddressPage = lazy(() =>
  import('./pages/AddAddressPage').then((module) => ({ default: module.AddAddressPage })),
)
const SearchPage = lazy(() =>
  import('./pages/SearchPage').then((module) => ({ default: module.SearchPage })),
)
const CategoriesPage = lazy(() =>
  import('./pages/CategoriesPage').then((module) => ({ default: module.CategoriesPage })),
)
const CategoryPage = lazy(() =>
  import('./pages/CategoryPage').then((module) => ({ default: module.CategoryPage })),
)
const CollectionPage = lazy(() =>
  import('./pages/CollectionPage').then((module) => ({ default: module.CollectionPage })),
)
const ProductPage = lazy(() =>
  import('./pages/ProductPage').then((module) => ({ default: module.ProductPage })),
)
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((module) => ({ default: module.LoginPage })),
)
const RegisterPage = lazy(() =>
  import('./pages/RegisterPage').then((module) => ({ default: module.RegisterPage })),
)
const ForgotPasswordPage = lazy(() =>
  import('./pages/ForgotPasswordPage').then((module) => ({ default: module.ForgotPasswordPage })),
)
const VerifyOtpPage = lazy(() =>
  import('./pages/VerifyOtpPage').then((module) => ({ default: module.VerifyOtpPage })),
)
const ChangePasswordPage = lazy(() =>
  import('./pages/ChangePasswordPage').then((module) => ({ default: module.ChangePasswordPage })),
)
const ReturnsPage = lazy(() =>
  import('./pages/ReturnsPage').then((module) => ({ default: module.ReturnsPage })),
)
const ReturnsHistoryPage = lazy(() =>
  import('./pages/ReturnsHistoryPage').then((module) => ({
    default: module.ReturnsHistoryPage,
  })),
)
const WishlistPage = lazy(() =>
  import('./pages/WishlistPage').then((module) => ({
    default: module.WishlistPage,
  })),
)
const ProgramPage = lazy(() =>
  import('./pages/partners/ProgramPage').then((module) => ({ default: module.ProgramPage })),
)
const ApplyPage = lazy(() =>
  import('./pages/partners/ApplyPage').then((module) => ({ default: module.ApplyPage })),
)
const PartnerLoginPage = lazy(() =>
  import('./pages/partners/PartnerAuthPages').then((module) => ({ default: module.PartnerLoginPage })),
)
const PartnerForgotPage = lazy(() =>
  import('./pages/partners/PartnerAuthPages').then((module) => ({ default: module.PartnerForgotPage })),
)
const PartnerResetPasswordPage = lazy(() =>
  import('./pages/partners/PartnerAuthPages').then((module) => ({ default: module.PartnerResetPasswordPage })),
)
const PartnerNewPasswordPage = lazy(() =>
  import('./pages/partners/PartnerAuthPages').then((module) => ({ default: module.PartnerNewPasswordPage })),
)
const PartnerResendPage = lazy(() =>
  import('./pages/partners/PartnerAuthPages').then((module) => ({ default: module.PartnerResendPage })),
)
const PartnerWelcomePage = lazy(() =>
  import('./pages/partners/PartnerAppPages').then((module) => ({ default: module.PartnerWelcomePage })),
)
const PartnerHomePage = lazy(() =>
  import('./pages/partners/PartnerHomePage').then((module) => ({ default: module.PartnerHomePage })),
)
const PartnerMoneyPage = lazy(() =>
  import('./pages/partners/PartnerMoneyPage').then((module) => ({ default: module.PartnerMoneyPage })),
)
const PartnerChallengesPage = lazy(() =>
  import('./pages/partners/PartnerChallengesPage').then((module) => ({ default: module.PartnerChallengesPage })),
)
const PartnerChallengePage = lazy(() =>
  import('./pages/partners/PartnerChallengePage').then((module) => ({ default: module.PartnerChallengePage })),
)
const PartnerLevelsPage = lazy(() =>
  import('./pages/partners/PartnerLevelsPage').then((module) => ({ default: module.PartnerLevelsPage })),
)
const PartnerAccountPage = lazy(() =>
  import('./pages/partners/PartnerAccountPage').then((module) => ({ default: module.PartnerAccountPage })),
)
const PartnerMessagePage = lazy(() =>
  import('./pages/partners/PartnerNoticePages').then((module) => ({ default: module.PartnerMessagePage })),
)
const PartnerCampaignsPage = lazy(() =>
  import('./pages/partners/PartnerCampaignsPage').then((module) => ({ default: module.PartnerCampaignsPage })),
)
const PartnerWorkPage = lazy(() =>
  import('./pages/partners/PartnerWorkPage').then((module) => ({ default: module.PartnerWorkPage })),
)
const PartnerIdeaPage = lazy(() =>
  import('./pages/partners/PartnerIdeaPage').then((module) => ({ default: module.PartnerIdeaPage })),
)
const PartnerInvitePage = lazy(() =>
  import('./pages/partners/PartnerInvitePage').then((module) => ({ default: module.PartnerInvitePage })),
)
const PartnerEntryPage = lazy(() =>
  import('./pages/partners/PartnerEntryPage').then((module) => ({ default: module.PartnerEntryPage })),
)
const PartnerProductsPage = lazy(() =>
  import('./pages/partners/PartnerProductsPage').then((module) => ({ default: module.PartnerProductsPage })),
)
const PartnerGiftPage = lazy(() =>
  import('./pages/partners/PartnerGiftPage').then((module) => ({ default: module.PartnerGiftPage })),
)
const PartnerTrackPage = lazy(() =>
  import('./pages/partners/PartnerTrackPage').then((module) => ({ default: module.PartnerTrackPage })),
)
const PartnerNotificationsPage = lazy(() =>
  import('./pages/partners/PartnerNoticePages').then((module) => ({ default: module.PartnerNotificationsPage })),
)
const PartnerGuard = lazy(() =>
  import('./components/partners/PartnerGuard').then((module) => ({ default: module.PartnerGuard })),
)
const DashShell = lazy(() =>
  import('./components/partners/DashShell').then((module) => ({ default: module.DashShell })),
)
const AdminDashboardPage = lazy(() =>
  loadAdminDashboardPage().then((module) => ({
    default: module.AdminDashboardPage,
  })),
)
const AdminProductSalesReportPage = lazy(() =>
  import('./pages/admin/AdminProductSalesReportPage').then((module) => ({
    default: module.AdminProductSalesReportPage,
  })),
)
const AdminSingleProductSalesReportPage = lazy(() =>
  import('./pages/admin/AdminSingleProductSalesReportPage').then((module) => ({
    default: module.AdminSingleProductSalesReportPage,
  })),
)
const AdminProductsPage = lazy(() =>
  import('./pages/admin/AdminProductsPage').then((module) => ({
    default: module.AdminProductsPage,
  })),
)
const AdminCategoriesPage = lazy(() =>
  import('./pages/admin/AdminCategoriesPage').then((module) => ({
    default: module.AdminCategoriesPage,
  })),
)
const AdminBrandsPage = lazy(() =>
  import('./pages/admin/AdminBrandsPage').then((module) => ({
    default: module.AdminBrandsPage,
  })),
)
const AdminSubcategoriesPage = lazy(() =>
  import('./pages/admin/AdminSubcategoriesPage').then((module) => ({
    default: module.AdminSubcategoriesPage,
  })),
)
const AdminFaqsPage = lazy(() =>
  import('./pages/admin/AdminFaqsPage').then((module) => ({
    default: module.AdminFaqsPage,
  })),
)
const AdminOrdersPage = lazy(() =>
  import('./pages/admin/AdminOrdersPage').then((module) => ({
    default: module.AdminOrdersPage,
  })),
)
const AdminCustomersPage = lazy(() =>
  import('./pages/admin/AdminCustomersPage').then((module) => ({
    default: module.AdminCustomersPage,
  })),
)
const AdminReviewsPage = lazy(() =>
  import('./pages/admin/AdminReviewsPage').then((module) => ({
    default: module.AdminReviewsPage,
  })),
)
const AdminShippingPage = lazy(() =>
  import('./pages/admin/AdminShippingPage').then((module) => ({
    default: module.AdminShippingPage,
  })),
)
const AdminReportsIndexPage = lazy(() =>
  import('./pages/admin/AdminReportsIndexPage').then((module) => ({
    default: module.AdminReportsIndexPage,
  })),
)
const AdminCouponsReportPage = lazy(() =>
  import('./pages/admin/AdminCouponsReportPage').then((module) => ({
    default: module.AdminCouponsReportPage,
  })),
)
const AdminPointsReportPage = lazy(() =>
  import('./pages/admin/AdminPointsReportPage').then((module) => ({
    default: module.AdminPointsReportPage,
  })),
)
const AdminLoyaltyPage = lazy(() =>
  import('./pages/admin/AdminLoyaltyPage').then((module) => ({
    default: module.AdminLoyaltyPage,
  })),
)
const AdminTopBarPage = lazy(() =>
  import('./pages/admin/AdminTopBarPage').then((module) => ({
    default: module.AdminTopBarPage,
  })),
)
const AdminPromotionsPage = lazy(() =>
  import('./pages/admin/AdminPromotionsPage').then((module) => ({
    default: module.AdminPromotionsPage,
  })),
)
const AdminReturnsPage = lazy(() =>
  import('./pages/admin/AdminReturnsPage').then((module) => ({
    default: module.AdminReturnsPage,
  })),
)
const AdminSettingsPage = lazy(() =>
  import('./pages/admin/AdminSettingsPage').then((module) => ({
    default: module.AdminSettingsPage,
  })),
)
const AdminPartnerOverviewPage = lazy(() =>
  import('./pages/admin/AdminPartnerOverviewPage').then((module) => ({ default: module.AdminPartnerOverviewPage })),
)
const AdminPartnerDirectoryPage = lazy(() =>
  import('./pages/admin/AdminPartnerDirectoryPage').then((module) => ({ default: module.AdminPartnerDirectoryPage })),
)
const AdminPartnerPage = lazy(() =>
  import('./pages/admin/AdminPartnerPage').then((module) => ({ default: module.AdminPartnerPage })),
)
const AdminPartnerLevelsPage = lazy(() =>
  import('./pages/admin/AdminPartnerLevelsPage').then((module) => ({ default: module.AdminPartnerLevelsPage })),
)
const AdminPartnerViewPage = lazy(() =>
  import('./pages/admin/AdminPartnerViewPage').then((module) => ({ default: module.AdminPartnerViewPage })),
)
const AdminPartnerMessagesPage = lazy(() =>
  import('./pages/admin/AdminPartnerMessagesPage').then((module) => ({ default: module.AdminPartnerMessagesPage })),
)
const AdminPartnerRulesPage = lazy(() =>
  import('./pages/admin/AdminPartnerRulesPage').then((module) => ({ default: module.AdminPartnerRulesPage })),
)
const AdminPartnerMoneyPage = lazy(() =>
  import('./pages/admin/AdminPartnerMoneyPage').then((module) => ({ default: module.AdminPartnerMoneyPage })),
)
const AdminPartnerApplicationsPage = lazy(() =>
  import('./pages/admin/AdminPartnerApplicationsPage').then((module) => ({ default: module.AdminPartnerApplicationsPage })),
)
const AdminPartnerChallengesPage = lazy(() =>
  import('./pages/admin/AdminPartnerChallengesPage').then((module) => ({ default: module.AdminPartnerChallengesPage })),
)
const AdminPartnerChallengesRoundsPage = lazy(() =>
  import('./pages/admin/AdminPartnerChallengesRoundsPage').then((module) => ({ default: module.AdminPartnerChallengesRoundsPage })),
)
const AdminPartnerChallengesRoundPage = lazy(() =>
  import('./pages/admin/AdminPartnerChallengesRoundPage').then((module) => ({ default: module.AdminPartnerChallengesRoundPage })),
)
const AdminPartnerChallengesManagePage = lazy(() =>
  import('./pages/admin/AdminPartnerChallengesManagePage').then((module) => ({ default: module.AdminPartnerChallengesManagePage })),
)
const AdminPartnerCampaignsPage = lazy(() =>
  import('./pages/admin/AdminPartnerCampaignsPage').then((module) => ({ default: module.AdminPartnerCampaignsPage })),
)
const AdminPartnerCampaignPage = lazy(() =>
  import('./pages/admin/AdminPartnerCampaignPage').then((module) => ({ default: module.AdminPartnerCampaignPage })),
)
const AdminPartnerCampaignFormPage = lazy(() =>
  import('./pages/admin/AdminPartnerCampaignFormPage').then((module) => ({ default: module.AdminPartnerCampaignFormPage })),
)
const AdminPartnerPrBatchesPage = lazy(() =>
  import('./pages/admin/AdminPartnerPrBatchesPage').then((module) => ({ default: module.AdminPartnerPrBatchesPage })),
)
const AdminPartnerPrBatchPage = lazy(() =>
  import('./pages/admin/AdminPartnerPrBatchPage').then((module) => ({ default: module.AdminPartnerPrBatchPage })),
)
const AdminPartnerPrBatchFormPage = lazy(() =>
  import('./pages/admin/AdminPartnerPrBatchFormPage').then((module) => ({ default: module.AdminPartnerPrBatchFormPage })),
)
const AdminPartnerPrStockPage = lazy(() =>
  import('./pages/admin/AdminPartnerPrStockPage').then((module) => ({ default: module.AdminPartnerPrStockPage })),
)
const PartnerDeliveriesPage = lazy(() =>
  import('./pages/partners/PartnerDeliveriesPage').then((module) => ({ default: module.PartnerDeliveriesPage })),
)
const PartnerDeliveryPage = lazy(() =>
  import('./pages/partners/PartnerDeliveryPage').then((module) => ({ default: module.PartnerDeliveryPage })),
)
const PartnerAddContentPage = lazy(() =>
  import('./pages/partners/PartnerAddContentPage').then((module) => ({ default: module.PartnerAddContentPage })),
)
const PartnerTaskActionPage = lazy(() =>
  import('./pages/partners/PartnerTaskActionPage').then((module) => ({ default: module.PartnerTaskActionPage })),
)
const AdminPartnerContentPage = lazy(() =>
  import('./pages/admin/AdminPartnerContentPage').then((module) => ({ default: module.AdminPartnerContentPage })),
)
const AdminPartnerContentItemPage = lazy(() =>
  import('./pages/admin/AdminPartnerContentItemPage').then((module) => ({ default: module.AdminPartnerContentItemPage })),
)
const AdminPartnerDeliveriesPage = lazy(() =>
  import('./pages/admin/AdminPartnerDeliveriesPage').then((module) => ({ default: module.AdminPartnerDeliveriesPage })),
)
const AdminPartnerUploadsPage = lazy(() =>
  import('./pages/admin/AdminPartnerUploadsPage').then((module) => ({ default: module.AdminPartnerUploadsPage })),
)
const AdminPartnerLibraryPage = lazy(() =>
  import('./pages/admin/AdminPartnerLibraryPage').then((module) => ({ default: module.AdminPartnerLibraryPage })),
)
const AdminPartnerLibraryFolderPage = lazy(() =>
  import('./pages/admin/AdminPartnerLibraryFolderPage').then((module) => ({ default: module.AdminPartnerLibraryFolderPage })),
)
const AdminPartnerContentSettingsPage = lazy(() =>
  import('./pages/admin/AdminPartnerContentSettingsPage').then((module) => ({ default: module.AdminPartnerContentSettingsPage })),
)
const AdminPartnersReportPage = lazy(() =>
  import('./pages/admin/AdminPartnersPages').then((module) => ({ default: module.AdminPartnersReportPage })),
)
const AdminLoyaltyRewardsPage = lazy(() =>
  import('./pages/admin/AdminLoyaltyPage').then((module) => ({
    default: module.AdminLoyaltyRewardsPage,
  })),
)
const AdminSettingsRolesPage = lazy(() =>
  import('./pages/admin/AdminSettingsPage').then((module) => ({
    default: module.AdminSettingsRolesPage,
  })),
)
const AdminCouponsPage = lazy(() =>
  import('./pages/admin/AdminMarketingPages').then((module) => ({
    default: module.AdminCouponsPage,
  })),
)
const AdminOffersPage = lazy(() =>
  import('./pages/admin/AdminMarketingPages').then((module) => ({
    default: module.AdminOffersPage,
  })),
)
const AdminBannersPage = lazy(() =>
  import('./pages/admin/AdminMarketingPages').then((module) => ({
    default: module.AdminBannersPage,
  })),
)
const AdminWebsiteContentPage = lazy(() =>
  import('./pages/admin/AdminWebsiteContentPage').then((module) => ({
    default: module.AdminWebsiteContentPage,
  })),
)
const AdminActivityLogPage = lazy(() =>
  import('./pages/admin/AdminActivityLogPage').then((module) => ({
    default: module.AdminActivityLogPage,
  })),
)

export default function App() {
  return (
    <AppErrorBoundary>
    <Suspense fallback={<AppRouteFallback />}>
      <Routes>
        <Route path={HOME_PATH} element={<LandingPage />} />
        <Route path={DOCS_PATH} element={<DocsPage />} />
        <Route path={LEGAL_PATH} element={<LegalPage />} />
        <Route path={ABOUT_PATH} element={<Navigate to={DOCS_PATH} replace />} />
        <Route path={TERMS_PATH} element={<Navigate to={LEGAL_TERMS_PATH} replace />} />
        <Route path={PRIVACY_PATH} element={<Navigate to={LEGAL_PRIVACY_PATH} replace />} />
        <Route
          path={REFUND_POLICY_PATH}
          element={<Navigate to={`${DOCS_PATH}#refund-policy`} replace />}
        />
        <Route
          path={SHIPPING_POLICY_PATH}
          element={<Navigate to={`${DOCS_PATH}#shipping-policy`} replace />}
        />
        <Route path={SHOP_PATH} element={<ShopPage />} />
        <Route path={CART_PATH} element={<CartPage />} />
        <Route path={MY_ACCOUNT_PATH} element={<AccountPage />} />
        <Route path={ACCOUNT_ORDERS_PATH} element={<AccountOrdersPage />} />
        {/* Addresses + password now live as tabs on the settings page. */}
        <Route
          path={ADDRESSES_PATH}
          element={<Navigate to={accountSettingsPath('addresses')} replace />}
        />
        <Route
          path={ACCOUNT_CHANGE_PASSWORD_PATH}
          element={<Navigate to={accountSettingsPath('security')} replace />}
        />
        <Route path={ACCOUNT_GIFT_CARDS_PATH} element={<GiftCardsPage />} />
        <Route path={ACCOUNT_REWARDS_PATH} element={<RewardsPage />} />
        <Route path={ACCOUNT_PARTNER_PATH} element={<PartnerPage />} />
        <Route path={CHECKOUT_PATH} element={<CheckoutPage />} />
        <Route path={PAYMENT_PATH} element={<PaymentPage />} />
        <Route path={PAYMENT_CALLBACK_PATH} element={<PaymentCallbackPage />} />
        <Route path={`${ORDER_CONFIRMATION_PATH}/:orderId`} element={<OrderConfirmationPage />} />
        <Route path={`${TRACK_ORDER_PATH}/:orderId`} element={<TrackOrderPage />} />
        <Route path={ADD_ADDRESS_PATH} element={<AddAddressPage />} />
        <Route path={SEARCH_PATH} element={<SearchPage />} />
        <Route path={CATEGORIES_PATH} element={<CategoriesPage />} />
        <Route path={`${CATEGORIES_PATH}/:slug`} element={<CategoryPage />} />
        <Route path={`${COLLECTIONS_PATH}/:slug`} element={<CollectionPage />} />
        <Route path={`${PRODUCTS_PATH}/:slug`} element={<ProductPage />} />
        <Route path="/" element={<Navigate to={HOME_PATH} replace />} />
        <Route path={LOGIN_PATH} element={<LoginPage />} />
        <Route path={REGISTER_PATH} element={<RegisterPage />} />
        <Route path={FORGOT_PASSWORD_PATH} element={<ForgotPasswordPage />} />
        <Route path={VERIFY_OTP_PATH} element={<VerifyOtpPage />} />
        <Route path={`${RESET_PASSWORD_PATH}/:token`} element={<ChangePasswordPage />} />
        <Route path={CHANGE_PASSWORD_PATH} element={<ChangePasswordPage />} />
        <Route path={RETURNS_PATH} element={<ReturnsPage />} />
        <Route path={RETURNS_HISTORY_PATH} element={<ReturnsHistoryPage />} />
        <Route path={WISHLIST_PATH} element={<WishlistPage />} />

        <Route path={PARTNERS_PATH} element={<ProgramPage />} />
        <Route path={PARTNERS_APPLY_PATH} element={<ApplyPage />} />
        <Route path={PARTNERS_LOGIN_PATH} element={<PartnerLoginPage />} />
        <Route path={PARTNERS_FORGOT_PATH} element={<PartnerForgotPage />} />
        <Route path={`${PARTNERS_RESET_PATH}/:token`} element={<PartnerResetPasswordPage />} />
        <Route path={PARTNERS_NEW_PASSWORD_PATH} element={<PartnerNewPasswordPage />} />
        <Route path={PARTNERS_RESEND_PATH} element={<PartnerResendPage />} />
        <Route element={<PartnerGuard />}>
          <Route path={PARTNERS_WELCOME_PATH} element={<PartnerWelcomePage />} />
          <Route element={<DashShell />}>
            <Route path={PARTNERS_APP_PATH} element={<PartnerHomePage />} />
            <Route path={PARTNERS_NOTIFICATIONS_PATH} element={<PartnerNotificationsPage />} />
            <Route path={`${PARTNERS_NOTIFICATIONS_PATH}/:id`} element={<PartnerMessagePage />} />
            <Route path={PARTNERS_MONEY_PATH} element={<PartnerMoneyPage />} />
            <Route path={PARTNERS_LEVELS_PATH} element={<PartnerLevelsPage />} />
            <Route path={PARTNERS_ACCOUNT_PATH} element={<PartnerAccountPage />} />
            <Route path={PARTNERS_CAMPAIGNS_PATH} element={<PartnerCampaignsPage />} />
            <Route path={`${PARTNERS_CAMPAIGNS_PATH}/c/:id`} element={<PartnerWorkPage type="campaign" />} />
            <Route path={`${PARTNERS_CAMPAIGNS_PATH}/b/:id`} element={<PartnerWorkPage type="batch" />} />
            <Route path={`${PARTNERS_CAMPAIGNS_PATH}/c/:id/invite`} element={<PartnerInvitePage type="campaign" />} />
            <Route path={`${PARTNERS_CAMPAIGNS_PATH}/b/:id/invite`} element={<PartnerInvitePage type="batch" />} />
            <Route path={`${PARTNERS_CAMPAIGNS_PATH}/c/:id/status`} element={<PartnerEntryPage type="campaign" />} />
            <Route path={`${PARTNERS_CAMPAIGNS_PATH}/b/:id/status`} element={<PartnerEntryPage type="batch" />} />
            <Route path={`${PARTNERS_CAMPAIGNS_PATH}/b/:id/apply`} element={<PartnerIdeaPage />} />
            <Route path={PARTNERS_CHALLENGES_PATH} element={<PartnerChallengesPage />} />
            <Route path={`${PARTNERS_CHALLENGES_PATH}/:id`} element={<PartnerChallengePage />} />
            <Route path={PARTNERS_DELIVERIES_PATH} element={<PartnerDeliveriesPage />} />
            <Route path={`${PARTNERS_DELIVERIES_PATH}/add`} element={<PartnerAddContentPage />} />
            <Route path={`${PARTNERS_DELIVERIES_PATH}/:kind/:item`} element={<PartnerDeliveryPage />} />
            <Route path={`${PARTNERS_DELIVERIES_PATH}/:kind/:item/extend`} element={<PartnerTaskActionPage action="extend" />} />
            <Route path={`${PARTNERS_DELIVERIES_PATH}/:kind/:item/problem`} element={<PartnerTaskActionPage action="problem" />} />
            <Route path={`${PARTNERS_DELIVERIES_PATH}/:kind/:item/quit`} element={<PartnerTaskActionPage action="quit" />} />
            <Route path={PARTNERS_PRODUCTS_PATH} element={<PartnerProductsPage />} />
            <Route path={`${PARTNERS_PRODUCTS_PATH}/gift/:id`} element={<PartnerGiftPage />} />
            <Route path={`${PARTNERS_PRODUCTS_PATH}/track/:id`} element={<PartnerTrackPage />} />
            <Route path={`${PARTNERS_APP_PATH}/*`} element={<Navigate to={PARTNERS_APP_PATH} replace />} />
          </Route>
        </Route>

        <Route
          path={ADMIN_PATH}
          element={
            <RequireAdmin>
              <AdminLayout />
            </RequireAdmin>
          }
        >
          <Route index element={<AdminDashboardPage />} />
          <Route path="reports" element={<AdminReportsIndexPage />} />
          <Route path="reports/products" element={<AdminProductSalesReportPage />} />
          <Route path="reports/coupons" element={<AdminCouponsReportPage />} />
          <Route path="reports/points" element={<AdminPointsReportPage />} />
          <Route path="reports/partners" element={<AdminPartnersReportPage />} />
          <Route
            path="reports/products/:productId"
            element={<AdminSingleProductSalesReportPage />}
          />
          <Route path="products" element={<AdminProductsPage />} />
          <Route path="categories" element={<AdminCategoriesPage />} />
          <Route path="brands" element={<AdminBrandsPage />} />
          <Route path="subcategories" element={<AdminSubcategoriesPage />} />
          <Route path="faqs" element={<AdminFaqsPage />} />
          <Route path="orders" element={<AdminOrdersPage />} />
          <Route path="customers" element={<AdminCustomersPage />} />
          <Route path="reviews" element={<AdminReviewsPage />} />
          <Route path="shipping" element={<AdminShippingPage />} />
          <Route path="returns" element={<AdminReturnsPage />} />
          <Route path="promotions" element={<AdminPromotionsPage />} />
          <Route path="loyalty" element={<AdminLoyaltyPage />} />
          <Route path="loyalty/rewards" element={<AdminLoyaltyRewardsPage />} />
          <Route path="partners" element={<AdminPartnerOverviewPage />} />
          <Route path="partners/list" element={<AdminPartnerDirectoryPage />} />
          <Route path="partners/list/:id" element={<AdminPartnerPage />} />
          <Route path="partners/applications" element={<AdminPartnerApplicationsPage />} />
          <Route path="partners/levels" element={<AdminPartnerLevelsPage />} />
          <Route path="partners/view" element={<AdminPartnerViewPage />} />
          <Route path="partners/messages" element={<AdminPartnerMessagesPage />} />
          <Route path="partners/challenges" element={<AdminPartnerChallengesPage />} />
          <Route path="partners/challenges/rounds" element={<AdminPartnerChallengesRoundsPage />} />
          <Route path="partners/challenges/rounds/:id" element={<AdminPartnerChallengesRoundPage />} />
          <Route path="partners/challenges/manage" element={<AdminPartnerChallengesManagePage />} />
          <Route path="partners/campaigns" element={<AdminPartnerCampaignsPage mode="active" />} />
          <Route path="partners/campaigns/done" element={<AdminPartnerCampaignsPage mode="done" />} />
          <Route path="partners/campaigns/new" element={<AdminPartnerCampaignFormPage />} />
          <Route path="partners/campaigns/:id" element={<AdminPartnerCampaignPage />} />
          <Route path="partners/campaigns/:id/edit" element={<AdminPartnerCampaignFormPage />} />
          <Route path="partners/pr" element={<AdminPartnerPrBatchesPage />} />
          <Route path="partners/pr/new" element={<AdminPartnerPrBatchFormPage />} />
          <Route path="partners/pr/stock" element={<AdminPartnerPrStockPage />} />
          <Route path="partners/pr/batches/:id" element={<AdminPartnerPrBatchPage />} />
          <Route path="partners/pr/batches/:id/edit" element={<AdminPartnerPrBatchFormPage />} />
          <Route path="partners/content" element={<AdminPartnerContentPage />} />
          <Route path="partners/content/item/:id" element={<AdminPartnerContentItemPage />} />
          <Route path="partners/content/deliveries" element={<AdminPartnerDeliveriesPage />} />
          <Route path="partners/content/deliveries/:kind/:ref" element={<AdminPartnerDeliveriesPage />} />
          <Route path="partners/content/uploads" element={<AdminPartnerUploadsPage />} />
          <Route path="partners/content/library" element={<AdminPartnerLibraryPage />} />
          <Route path="partners/content/library/:by/:key" element={<AdminPartnerLibraryFolderPage />} />
          <Route path="partners/content/settings" element={<AdminPartnerContentSettingsPage />} />
          <Route path="partners/withdrawals" element={<AdminPartnerMoneyPage mode="open" />} />
          <Route path="partners/withdrawals/paid" element={<AdminPartnerMoneyPage mode="paid" />} />
          <Route path="partners/rules" element={<AdminPartnerRulesPage />} />
          <Route path="marketing" element={<Navigate to="coupons" replace />} />
          <Route path="marketing/coupons" element={<AdminCouponsPage />} />
          <Route path="marketing/offers" element={<AdminOffersPage />} />
          <Route path="marketing/banners" element={<AdminBannersPage />} />
          <Route path="marketing/top-bar" element={<AdminTopBarPage />} />
          <Route path="website-content" element={<AdminWebsiteContentPage />} />
          <Route path="website-content/:tab" element={<AdminWebsiteContentPage />} />
          <Route path="activity-log" element={<AdminActivityLogPage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
          <Route path="settings/roles" element={<AdminSettingsRolesPage />} />
        </Route>
      </Routes>
    </Suspense>
    </AppErrorBoundary>
  )
}
