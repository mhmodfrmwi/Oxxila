// src/components/admin/customers/CustomerLoyaltySection.tsx
import { Check, Copy, Loader2, Sparkles } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { adjustCustomerPoints, getAdminCustomerLoyalty } from '../../../api/loyalty'
import { useToast } from '../../../context/ToastContext'
import { useAdminPermissions } from '../../../hooks/useAdminPermissions'
import { ApiError } from '../../../lib/api'
import { cn } from '../../../lib/cn'
import { isAbortError } from '../../../lib/isAbortError'
import type { AdminCustomerLoyalty, CouponSource } from '../../../types/loyalty'
import { formatCartPrice } from '../../../utils/formatProductPrice'
import { AdminButton } from '../ui/AdminButton'
import { focusRingClasses } from '../../ui/interactionStyles'
import { Dialog } from '../ui/Dialog'
import { GlassCard } from '../ui/GlassCard'
import { Skeleton } from '../ui/Skeleton'
import { StatusBadge, type StatusBadgeTone } from '../ui/StatusBadge'
import { CustomerCodeDiscount } from './CustomerCodeDiscount'

const SOURCE_TONE: Record<CouponSource, StatusBadgeTone> = {
  admin: 'info',
  referral: 'success',
  reward: 'warning',
}

function Metric({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="min-w-0">
      <p className="text-[0.6875rem] leading-4 tracking-[0.1em] text-primary-text/30">{label}</p>
      <p className={cn('truncate text-sm font-semibold tabular-nums leading-5', accent ? 'text-accent' : 'text-primary-text')}>
        {value}
      </p>
    </div>
  )
}

/** Customer drawer: points balance + ledger, personal invite coupon performance, coupons used. */
export function CustomerLoyaltySection({ customerId }: { customerId: string }) {
  const { t, i18n } = useTranslation()
  const locale = i18n.language
  const isAr = locale.startsWith('ar')
  const toast = useToast()
  const { can } = useAdminPermissions()
  const [data, setData] = useState<AdminCustomerLoyalty | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)
  const [copied, setCopied] = useState(false)
  const [adjustOpen, setAdjustOpen] = useState(false)
  const [adjustPoints, setAdjustPoints] = useState('')
  const [adjustNote, setAdjustNote] = useState('')
  const [adjusting, setAdjusting] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    getAdminCustomerLoyalty(customerId, { signal: controller.signal })
      .then((response) => {
        setData(response.data ?? null)
        setError(null)
      })
      .catch((err) => {
        if (isAbortError(err)) return
        setError(err instanceof ApiError ? err.message : t('admin.loyalty.customer.loadFailed'))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [customerId, reloadToken, t])

  async function submitAdjust(event: FormEvent) {
    event.preventDefault()
    const points = Math.trunc(Number(adjustPoints))
    if (!points || !adjustNote.trim()) return
    setAdjusting(true)
    try {
      await adjustCustomerPoints(customerId, points, adjustNote.trim())
      toast.success(t('admin.loyalty.customer.adjusted'))
      setAdjustOpen(false)
      setAdjustPoints('')
      setAdjustNote('')
      setReloadToken((token) => token + 1)
    } catch (err) {
      toast.error(t('admin.loyalty.customer.adjustFailed'), err instanceof ApiError ? err.message : undefined)
    } finally {
      setAdjusting(false)
    }
  }

  if (loading && !data) {
    return (
      <div className="space-y-3" aria-hidden>
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-28 w-full rounded-2xl" />
      </div>
    )
  }
  if (error || !data) {
    return <p className="text-xs text-primary-text/40">{error ?? t('admin.loyalty.customer.loadFailed')}</p>
  }

  const pts = (value: number) => t('admin.loyalty.pointsValue', { count: value })
  const money = (value: number) => formatCartPrice(value, locale)
  const stats = data.referral?.stats

  return (
    <>
      <section className="flex flex-col gap-4" aria-labelledby="customer-points-heading">
        <div className="flex items-center justify-between gap-3">
          <h4 id="customer-points-heading" className="flex items-center gap-2 text-sm font-bold leading-5 text-primary-text">
            <Sparkles size={15} className="text-accent" aria-hidden />
            {t('admin.loyalty.customer.points')}
          </h4>
          {can('loyalty', 'update') && (
            <button
              type="button"
              onClick={() => setAdjustOpen(true)}
              className={cn('rounded-lg px-2.5 py-1 text-xs text-accent hover:bg-primary-text/10', focusRingClasses)}
            >
              {t('admin.loyalty.customer.adjust')}
            </button>
          )}
        </div>
        <GlassCard className="flex flex-col gap-4 rounded-2xl border border-primary-text/10 bg-card p-4" padding="none">
          <div className="grid grid-cols-3 gap-3">
            <Metric label={t('admin.loyalty.customer.available')} value={pts(data.balance)} accent />
            <Metric label={t('admin.loyalty.customer.pending')} value={pts(data.pending)} />
            <Metric label={t('admin.loyalty.customer.lifetime')} value={pts(data.lifetime)} />
          </div>
          {data.referredBy && (
            <p className="text-xs text-primary-text/50">
              {t('admin.loyalty.customer.referredBy', { name: data.referredBy.name })}
            </p>
          )}
          {data.history.length > 0 && (
            <ul className="divide-y divide-primary-text/5 border-t border-primary-text/10 pt-1">
              {data.history.slice(0, 8).map((row) => (
                <li key={row._id} className="flex items-center justify-between gap-3 py-2 text-xs">
                  <span className="min-w-0">
                    <span className="block truncate text-primary-text/80">
                      {t(`admin.loyalty.kinds.${row.kind}`)}
                      {row.kind === 'redeem' && row.reward ? ` · ${isAr ? row.reward.nameAr : row.reward.nameEn}` : ''}
                      {row.note && row.kind === 'admin_adjust' ? ` · ${row.note}` : ''}
                    </span>
                    <span className="text-primary-text/35">
                      {new Date(row.createdAt).toLocaleDateString(locale, { dateStyle: 'medium' })}
                      {row.status !== 'confirmed' ? ` · ${t(`admin.loyalty.status.${row.status}`)}` : ''}
                    </span>
                  </span>
                  <span
                    className={cn(
                      'shrink-0 font-semibold tabular-nums',
                      row.status === 'reversed'
                        ? 'text-primary-text/30 line-through'
                        : row.points >= 0
                          ? row.status === 'pending'
                            ? 'text-primary-text/50'
                            : 'text-support-success'
                          : 'text-support-error',
                    )}
                  >
                    {row.points > 0 ? '+' : ''}
                    {row.points}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </GlassCard>
      </section>

      {data.referral && (
        <section className="flex flex-col gap-4" aria-labelledby="customer-invite-heading">
          <h4 id="customer-invite-heading" className="text-sm font-bold leading-5 text-primary-text">
            {t('admin.loyalty.customer.inviteCoupon')}
          </h4>
          <GlassCard className="flex flex-col gap-4 rounded-2xl border border-[rgb(163_148_255_/_0.25)] bg-[rgb(163_148_255_/_0.06)] p-4" padding="none">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p dir="ltr" className="font-mono text-lg font-bold tracking-[0.18em] text-primary-text">
                  {data.referral.code}
                </p>
                <p className="text-xs text-primary-text/50">
                  {t('admin.loyalty.customer.inviteTerms', {
                    discount:
                      data.referral.discountType === 'percentage'
                        ? `${data.referral.discountValue}%`
                        : money(data.referral.discountValue),
                  })}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(data.referral!.link)
                  setCopied(true)
                  window.setTimeout(() => setCopied(false), 1500)
                }}
                className={cn('inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-primary-text/70 hover:bg-primary-text/10', focusRingClasses)}
              >
                {copied ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
                {copied ? t('admin.loyalty.customer.copied') : t('admin.loyalty.customer.copyLink')}
              </button>
            </div>
            {data.referral.managedByPartner ? (
              <p className="border-t border-primary-text/10 pt-3 text-xs text-primary-text/70">{t('admin.loyalty.customer.partnerDiscount')}</p>
            ) : can('loyalty', 'update') ? (
              <CustomerCodeDiscount
                key={String(data.referral.ownDiscount)}
                customerId={customerId}
                own={data.referral.ownDiscount}
                shared={data.referral.sharedDiscount.type === 'percentage' ? `${data.referral.sharedDiscount.value}%` : money(data.referral.sharedDiscount.value)}
                onSaved={() => setReloadToken((token) => token + 1)}
              />
            ) : null}
            <div className="grid grid-cols-3 gap-3 border-t border-primary-text/10 pt-3">
              <Metric label={t('admin.loyalty.customer.uses')} value={String(stats?.orders ?? 0)} />
              <Metric label={t('admin.loyalty.customer.buyers')} value={String(stats?.uniqueBuyers ?? 0)} />
              <Metric label={t('admin.loyalty.customer.salesGenerated')} value={money(stats?.netSales ?? 0)} accent />
              <Metric label={t('admin.loyalty.customer.grossSales')} value={money(stats?.grossSales ?? 0)} />
              <Metric label={t('admin.loyalty.customer.discountGiven')} value={money(stats?.discountGiven ?? 0)} />
              <Metric
                label={t('admin.loyalty.customer.pointsEarned')}
                value={`${pts(stats?.pointsConfirmed ?? 0)}${stats?.pointsPending ? ` (+${stats.pointsPending})` : ''}`}
              />
            </div>
          </GlassCard>
        </section>
      )}

      <section className="flex flex-col gap-4" aria-labelledby="customer-coupons-heading">
        <h4 id="customer-coupons-heading" className="text-sm font-bold leading-5 text-primary-text">
          {t('admin.loyalty.customer.couponsUsed')}
        </h4>
        {data.couponsUsed.length === 0 ? (
          <p className="text-xs text-primary-text/40">{t('admin.loyalty.customer.noCoupons')}</p>
        ) : (
          <GlassCard className="rounded-2xl border border-primary-text/10 bg-card p-2" padding="none">
            <ul className="divide-y divide-primary-text/5">
              {data.couponsUsed.map((row) => (
                <li key={row.orderId} className="flex items-center justify-between gap-3 px-2 py-2.5 text-xs">
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span dir="ltr" className="font-mono font-semibold text-primary-text">{row.code}</span>
                      {row.source && (
                        <StatusBadge tone={SOURCE_TONE[row.source]} className="px-1.5 py-0">
                          {t(`admin.loyalty.sources.${row.source}`)}
                        </StatusBadge>
                      )}
                    </span>
                    <span className="text-primary-text/35">
                      #{row.orderId.slice(-6).toUpperCase()} · {new Date(row.createdAt).toLocaleDateString(locale, { dateStyle: 'medium' })}
                    </span>
                  </span>
                  <span className="shrink-0 text-end">
                    <span className="block font-semibold tabular-nums text-support-success">−{money(row.discount)}</span>
                    <span className="text-primary-text/40 tabular-nums">{money(row.total)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </GlassCard>
        )}
      </section>

      <Dialog
        open={adjustOpen}
        title={t('admin.loyalty.customer.adjustTitle')}
        description={t('admin.loyalty.customer.adjustDescription', { balance: data.balance })}
        onClose={() => !adjusting && setAdjustOpen(false)}
        size="sm"
        footer={
          <div className="flex justify-end gap-3">
            <AdminButton type="button" variant="secondary" onClick={() => setAdjustOpen(false)} disabled={adjusting}>
              {t('admin.loyalty.cancel')}
            </AdminButton>
            <AdminButton type="submit" form="adjust-points-form" variant="primary" disabled={adjusting || !Number(adjustPoints) || !adjustNote.trim()}>
              {adjusting ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null}
              {t('admin.loyalty.customer.applyAdjust')}
            </AdminButton>
          </div>
        }
      >
        <form id="adjust-points-form" onSubmit={submitAdjust} className="flex flex-col gap-4">
          <label className="block text-xs text-primary-text/60">
            {t('admin.loyalty.customer.adjustPoints')}
            <input
              type="number"
              step={1}
              className="mt-2 w-full rounded-xl border border-primary-text/10 bg-card px-3.5 py-2.5 text-sm text-primary-text focus:outline-none focus:ring-2 focus:ring-accent/40"
              value={adjustPoints}
              onChange={(event) => setAdjustPoints(event.target.value)}
              placeholder="+50 / -20"
            />
          </label>
          <label className="block text-xs text-primary-text/60">
            {t('admin.loyalty.customer.adjustReason')}
            <input
              className="mt-2 w-full rounded-xl border border-primary-text/10 bg-card px-3.5 py-2.5 text-sm text-primary-text focus:outline-none focus:ring-2 focus:ring-accent/40"
              value={adjustNote}
              maxLength={200}
              onChange={(event) => setAdjustNote(event.target.value)}
            />
          </label>
        </form>
      </Dialog>
    </>
  )
}
