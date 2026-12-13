// src/pages/admin/AdminReportsIndexPage.tsx
import { ArrowUpRight, BadgeCheck, BarChart3, Sparkles, TicketPercent, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { GlassCard } from '../../components/admin/ui/GlassCard'
import { focusRingClasses } from '../../components/ui/interactionStyles'
import {
  ADMIN_REPORTS_COUPONS_PATH,
  ADMIN_REPORTS_PARTNERS_PATH,
  ADMIN_REPORTS_POINTS_PATH,
  ADMIN_REPORTS_PRODUCTS_PATH,
} from '../../config/routes'
import { cn } from '../../lib/cn'

const REPORTS: ReadonlyArray<{ id: string; to: string; icon: LucideIcon }> = [
  { id: 'products', to: ADMIN_REPORTS_PRODUCTS_PATH, icon: BarChart3 },
  { id: 'coupons', to: ADMIN_REPORTS_COUPONS_PATH, icon: TicketPercent },
  { id: 'points', to: ADMIN_REPORTS_POINTS_PATH, icon: Sparkles },
  { id: 'partners', to: ADMIN_REPORTS_PARTNERS_PATH, icon: BadgeCheck },
]

/** Reports landing — one card per report. */
export function AdminReportsIndexPage() {
  const { t } = useTranslation()
  return (
    <>
      <AdminPageHeader title={t('admin.reports.index.title')} subtitle={t('admin.reports.index.subtitle')} />
      <div className="grid gap-[var(--admin-content-gap-tight)] md:grid-cols-2 xl:grid-cols-4">
        {REPORTS.map((report) => {
          const Icon = report.icon
          return (
            <Link key={report.id} to={report.to} className={cn('group block rounded-[var(--admin-radius-2xl)]', focusRingClasses)}>
              <GlassCard
                strong
                className="flex h-full flex-col gap-4 rounded-[var(--admin-radius-2xl)] transition-colors group-hover:border-[rgb(163_148_255_/_0.4)]"
              >
                <div className="flex items-center justify-between">
                  <span className="flex size-11 items-center justify-center rounded-2xl bg-[rgb(163_148_255_/_0.15)] text-accent">
                    <Icon size={20} aria-hidden />
                  </span>
                  <ArrowUpRight size={18} className="text-primary-text/30 transition-colors group-hover:text-accent rtl:-scale-x-100" aria-hidden />
                </div>
                <div>
                  <h2 className="text-base font-bold text-primary-text">{t(`admin.reports.index.cards.${report.id}.title`)}</h2>
                  <p className="mt-1 text-sm leading-6 text-primary-text/55">{t(`admin.reports.index.cards.${report.id}.description`)}</p>
                </div>
              </GlassCard>
            </Link>
          )
        })}
      </div>
    </>
  )
}
