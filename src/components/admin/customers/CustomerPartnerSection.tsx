// Customer drawer → partner: the short facts, and the way to their partner page.
import { ArrowLeft, BadgeCheck, UserPlus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { getPartnerSummary } from '../../../api/partners'
import { ADMIN_PARTNER_APPLICATIONS_PATH, adminPartnerPath } from '../../../config/routes'
import { useAdminPermissions } from '../../../hooks/useAdminPermissions'
import { formatMoney } from '../../../utils/formatProductPrice'
import { useApi } from '../partners/hub/hooks'
import { adminButtonClasses } from '../ui/adminButtonStyles'
import { GlassCard } from '../ui/GlassCard'
import { Skeleton } from '../ui/Skeleton'
import { StatusBadge } from '../ui/StatusBadge'

export function CustomerPartnerSection({ customerId, email }: { customerId: string; email: string }) {
  const { t, i18n } = useTranslation('partner')
  const { can } = useAdminPermissions()
  const { data, error } = useApi((signal) => getPartnerSummary(customerId, { signal }), [customerId])

  if (!data) {
    return error ? <p className="text-xs text-primary-text/70">{t('admin.customer.loadFailed')}</p> : <Skeleton className="h-24 w-full rounded-2xl" />
  }
  const known = data.isPartner || data.suspended
  const money = (v: number) => formatMoney(v, i18n.language)
  const facts: [string, string][] = known
    ? [
        [t('admin.customer.code'), data.code || '—'],
        [t('admin.customer.rate'), `${data.rate ?? 0}%`],
        [t('admin.customer.sales'), money(data.sales ?? 0)],
        [t('admin.customer.orders'), String(data.orders ?? 0)],
        ...(data.available !== undefined ? ([[t('admin.customer.available'), money(data.available)]] as [string, string][]) : []),
      ]
    : []

  return (
    <section className="flex flex-col gap-4" aria-labelledby="customer-partner-heading">
      <h4 id="customer-partner-heading" className="flex items-center gap-2 text-sm font-bold leading-5 text-primary-text">
        <BadgeCheck size={15} className="text-accent" aria-hidden />
        {t('admin.customer.title')}
        {data.isPartner ? <StatusBadge tone="accent">{t('badge')}</StatusBadge> : null}
        {data.suspended ? <StatusBadge tone="danger">{t('admin.customer.suspended')}</StatusBadge> : null}
      </h4>
      <GlassCard className="flex flex-col items-start gap-4 rounded-2xl border border-primary-text/10 bg-card p-4" padding="none">
        {known ? (
          <>
            <dl className="grid w-full grid-cols-2 gap-3 sm:grid-cols-3">
              {facts.map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-xs text-primary-text/70">{label}</dt>
                  <dd className="truncate text-sm font-bold tabular-nums text-primary-text"><bdi>{value}</bdi></dd>
                </div>
              ))}
            </dl>
            {can('partners', 'read') ? (
              <Link to={adminPartnerPath(customerId)} className={adminButtonClasses({ variant: 'secondary', size: 'sm' })}>
                {t('admin.customer.openPage')}
                <ArrowLeft size={14} aria-hidden className="ltr:rotate-180" />
              </Link>
            ) : null}
          </>
        ) : (
          <>
            <p className="text-sm text-primary-text/70">{t('admin.customer.notPartner')}</p>
            {can('partners', 'create') ? (
              <Link to={ADMIN_PARTNER_APPLICATIONS_PATH} state={{ addPartner: email }} className={adminButtonClasses({ variant: 'secondary', size: 'sm' })}>
                <UserPlus size={14} aria-hidden />
                {t('admin.customer.makePartner')}
              </Link>
            ) : null}
          </>
        )}
      </GlassCard>
    </section>
  )
}
