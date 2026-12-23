import { BrowserRouter } from 'react-router-dom'
import { OAuthCallbackHandler } from './components/auth/OAuthCallbackHandler'
import { AdminLandingRedirect } from './components/routing/AdminLandingRedirect'
import { HashScrollHandler } from './components/routing/HashScrollHandler'
import { PageViews } from './components/routing/PageViews'
import { SeoTags } from './components/routing/SeoTags'
import { ScrollToTop } from './components/routing/ScrollToTop'
import { AuthProvider } from './context/AuthContext'
import { CartDrawer } from './components/cart/CartDrawer'
import { InviteCapture } from './components/loyalty/InviteCapture'
import { ProductTour } from './components/onboarding/ProductTour'
import { CartProvider } from './context/CartContext'
import { LandingCatalogProvider } from './context/LandingCatalogContext'
import { ThemeProvider } from './context/ThemeContext'
import { ToastProvider } from './context/ToastContext'
import { WishlistProvider } from './context/WishlistContext'
import { BASENAME } from './config/languagePath'
import App from './App.tsx'
import './index.css'

export function AppRoot() {
  return (
    <BrowserRouter basename={BASENAME || undefined}>
      <ScrollToTop />
      <HashScrollHandler />
      <SeoTags />
      <PageViews />
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <CartProvider>
              <WishlistProvider>
                <LandingCatalogProvider>
                  <OAuthCallbackHandler />
                  <AdminLandingRedirect />
                  <App />
                  <CartDrawer />
                  <InviteCapture />
                  <ProductTour />
                </LandingCatalogProvider>
              </WishlistProvider>
            </CartProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </BrowserRouter>
  )
}
