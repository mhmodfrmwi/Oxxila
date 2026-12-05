// src/pages/admin/AdminMarketingPages.tsx
import { useTranslation } from 'react-i18next'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { BannersManagerCard } from '../../components/admin/settings/BannersManagerCard'
import { CouponManagerCard } from '../../components/admin/settings/CouponManagerCard'
import { OffersManagerCard } from '../../components/admin/settings/OffersManagerCard'

/** Marketing → Coupons (moved out of Settings). */
export function AdminCouponsPage() {
  const { t } = useTranslation()
  return (
    <>
      <AdminPageHeader title={t('admin.nav.coupons')} subtitle={t('admin.marketing.couponsSubtitle')} />
      <CouponManagerCard />
    </>
  )
}

/** Marketing → Offers. */
export function AdminOffersPage() {
  const { t } = useTranslation()
  return (
    <>
      <AdminPageHeader title={t('admin.nav.offers')} subtitle={t('admin.marketing.offersSubtitle')} />
      <OffersManagerCard />
    </>
  )
}

/** Marketing → Banners. */
export function AdminBannersPage() {
  const { t } = useTranslation()
  return (
    <>
      <AdminPageHeader title={t('admin.nav.banners')} subtitle={t('admin.marketing.bannersSubtitle')} />
      <BannersManagerCard />
    </>
  )
}
