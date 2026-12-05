// src/pages/WishlistPage.tsx
import { useTranslation } from 'react-i18next'
import { AccountLayout } from '../components/account/AccountLayout'
import { Footer } from '../components/landing/footer/Footer'
import { Layout } from '../components/layout/Layout'
import { PageBleed } from '../components/layout/PageBleed'
import { WishlistPageContent } from '../components/wishlist/WishlistPageContent'
import { useAuth } from '../context/AuthContext'

export function WishlistPage() {
  const { t } = useTranslation()
  const { isAuthenticated } = useAuth()

  // Signed-in shoppers get the account shell; guests keep a standalone page
  // (their wishlist lives in localStorage and AccountLayout would bounce them to login).
  if (isAuthenticated) {
    return (
      <AccountLayout breadcrumbLabel={t('wishlist.title')}>
        <WishlistPageContent embedded />
      </AccountLayout>
    )
  }

  return (
    <Layout>
      <PageBleed>
        <WishlistPageContent />
        <Footer />
      </PageBleed>
    </Layout>
  )
}
