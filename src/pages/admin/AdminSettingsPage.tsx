// src/pages/admin/AdminSettingsPage.tsx
import { useTranslation } from 'react-i18next'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { AdminRolesCard } from '../../components/admin/settings/AdminRolesCard'
import { AdminRolesManagerCard } from '../../components/admin/settings/AdminRolesManagerCard'
import { CartRecoveryCard } from '../../components/admin/settings/CartRecoveryCard'
import { DeliveryNoteCard } from '../../components/admin/settings/DeliveryNoteCard'
import { PaymentGatewaysCard } from '../../components/admin/settings/PaymentGatewaysCard'

/**
 * Settings → General: payment gateways, delivery note and cart recovery.
 * Coupons / offers / banners live under Marketing; roles under Settings → Roles.
 */
export function AdminSettingsPage() {
  const { t } = useTranslation()

  return (
    <>
      <AdminPageHeader
        title={t('admin.settings.title')}
        subtitle={t('admin.settings.subtitle')}
      />

      <div className="flex w-full flex-col gap-[var(--admin-content-gap-tight)] xl:flex-row xl:items-start xl:justify-center">
        <div className="flex w-full min-w-0 flex-col gap-[var(--admin-content-gap-tight)] xl:w-[min(var(--admin-settings-main-width),calc(100%-var(--admin-rail-width)-1.6rem))] xl:shrink-0">
          <PaymentGatewaysCard />
        </div>

        <div className="flex w-full shrink-0 flex-col gap-[var(--admin-content-gap-tight)] xl:w-[var(--admin-rail-width)]">
          <DeliveryNoteCard />
          <CartRecoveryCard />
        </div>
      </div>
    </>
  )
}

/** Settings → Admin roles (needs `roles` read; enforced by the route gate). */
export function AdminSettingsRolesPage() {
  const { t } = useTranslation()

  return (
    <>
      <AdminPageHeader
        title={t('admin.nav.roles')}
        subtitle={t('admin.settings.rolesSubtitle')}
      />
      <div className="grid w-full gap-[var(--admin-content-gap-tight)] xl:grid-cols-2 xl:items-start">
        <AdminRolesManagerCard />
        <AdminRolesCard />
      </div>
    </>
  )
}
