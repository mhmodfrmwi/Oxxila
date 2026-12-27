// src/App.tsx
import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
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
  LEGACY_HOME_PATH,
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
} from './config/routes'
import { loadTexts } from './i18n'
import { currentRoutePath } from './config/languagePath'
import { AppErrorBoundary } from './components/ui/AppErrorBoundary'
import { adminPartnerRoutes } from './routes/adminPartnerRoutes'
import { partnerRoutes } from './routes/partnerRoutes'
import { AppRouteFallback } from './components/ui/AppRouteFallback'

// Every dashboard page renders inside this gate, so its texts come with it.
const loadRequireAdmin = () =>
  Promise.all([import('./components/admin/RequireAdmin'), loadTexts('admin')]).then(([module]) => module)
const loadAdminLayout = () => import('./components/admin/layout/AdminLayout')
const loadAdminDashboardPage = () => import('./pages/admin/AdminDashboardPage')

// Opening the dashboard directly: fetch the admin gate, layout and home page in parallel
// instead of one after another as each lazy component renders.
if (typeof window !== 'undefined' && currentRoutePath().startsWith(ADMIN_PATH)) {
  void loadRequireAdmin()
  void loadAdminLayout()
  if (currentRoutePath().replace(/\/+$/, '') === ADMIN_PATH.replace(/\/+$/, '')) void loadAdminDashboardPage()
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
const AccountPartnerPage = lazy(() =>
  Promise.all([import('./pages/partners/AccountPartnerPage'), loadTexts('partners')]).then(([module]) => ({ default: module.AccountPartnerPage })),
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
const FindOrderPage = lazy(() =>
  import('./pages/FindOrderPage').then((module) => ({ default: module.FindOrderPage })),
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
const AdminMediaPage = lazy(() =>
  import('./pages/admin/AdminMediaPage').then((module) => ({
    default: module.AdminMediaPage,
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
const AdminPartnersReportPage = lazy(() =>
  import('./pages/admin/AdminPartnersReportPage').then((module) => ({ default: module.AdminPartnersReportPage })),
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

/** /home → / with its invite code and anchor. */
function LegacyHomeRedirect() {
  const { search, hash } = useLocation()
  return <Navigate to={{ pathname: HOME_PATH, search, hash }} replace />
}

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
        <Route path={ACCOUNT_PARTNER_PATH} element={<AccountPartnerPage />} />
        <Route path={CHECKOUT_PATH} element={<CheckoutPage />} />
        <Route path={PAYMENT_PATH} element={<PaymentPage />} />
        <Route path={PAYMENT_CALLBACK_PATH} element={<PaymentCallbackPage />} />
        <Route path={`${ORDER_CONFIRMATION_PATH}/:orderId`} element={<OrderConfirmationPage />} />
        <Route path={TRACK_ORDER_PATH} element={<FindOrderPage />} />
        <Route path={`${TRACK_ORDER_PATH}/:orderId`} element={<TrackOrderPage />} />
        <Route path={ADD_ADDRESS_PATH} element={<AddAddressPage />} />
        <Route path={SEARCH_PATH} element={<SearchPage />} />
        <Route path={CATEGORIES_PATH} element={<CategoriesPage />} />
        <Route path={`${CATEGORIES_PATH}/:slug`} element={<CategoryPage />} />
        <Route path={`${COLLECTIONS_PATH}/:slug`} element={<CollectionPage />} />
        <Route path={`${PRODUCTS_PATH}/:slug`} element={<ProductPage />} />
        <Route path={LEGACY_HOME_PATH} element={<LegacyHomeRedirect />} />
        <Route path={LOGIN_PATH} element={<LoginPage />} />
        <Route path={REGISTER_PATH} element={<RegisterPage />} />
        <Route path={FORGOT_PASSWORD_PATH} element={<ForgotPasswordPage />} />
        <Route path={VERIFY_OTP_PATH} element={<VerifyOtpPage />} />
        <Route path={`${RESET_PASSWORD_PATH}/:token`} element={<ChangePasswordPage />} />
        <Route path={CHANGE_PASSWORD_PATH} element={<ChangePasswordPage />} />
        <Route path={RETURNS_PATH} element={<ReturnsPage />} />
        <Route path={RETURNS_HISTORY_PATH} element={<ReturnsHistoryPage />} />
        <Route path={WISHLIST_PATH} element={<WishlistPage />} />

        {partnerRoutes()}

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
          <Route path="media" element={<AdminMediaPage />} />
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
          {adminPartnerRoutes()}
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
