// src/pages/admin/AdminLoyaltyPage.tsx
import { Gift } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { LoyaltyRulesCard } from '../../components/admin/loyalty/LoyaltyRulesCard'
import { RewardsManagerCard } from '../../components/admin/loyalty/RewardsManagerCard'

function LoyaltyHeader({ subtitleKey }: { subtitleKey: string }) {
  const { t } = useTranslation()
  return (
    <AdminPageHeader
      title={t('admin.loyalty.title')}
      subtitle={t(subtitleKey)}
      actions={
        <span className="inline-flex items-center gap-2 rounded-full border border-[var(--admin-nav-active-border)] bg-[var(--admin-nav-active-bg)] px-4 py-2 text-xs text-accent">
          <Gift size={14} aria-hidden />
          {t('admin.loyalty.badge')}
        </span>
      }
    />
  )
}

/** Loyalty → Points rules. */
export function AdminLoyaltyPage() {
  return (
    <>
      <LoyaltyHeader subtitleKey="admin.loyalty.rules.pageSubtitle" />
      <LoyaltyRulesCard />
    </>
  )
}

/** Loyalty → Rewards catalogue. */
export function AdminLoyaltyRewardsPage() {
  return (
    <>
      <LoyaltyHeader subtitleKey="admin.loyalty.form.pageSubtitle" />
      <RewardsManagerCard />
    </>
  )
}
