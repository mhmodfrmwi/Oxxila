// src/components/admin/customers/CustomerPartnerSection.tsx
//
// Customer drawer → certified partner: turn it on/off, commission and discount overrides (or the
// program defaults), notes, balance, payout methods (read-only: the partner manages them),
// challenges with per-partner hide, recent code orders, the money ledger and a manual ± amount.
import { BadgeCheck, Crown, Download, EyeOff, Landmark, Loader2, Smartphone, Zap } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import {
  adjustPartnerBalance,
  downloadPartnersExcel,
  getAdminPartner,
  setPartnerChallengeHidden,
  updateAdminPartner,
} from '../../../api/partners'
import { useToast } from '../../../context/ToastContext'
import { useAdminPermissions } from '../../../hooks/useAdminPermissions'
import { ApiError } from '../../../lib/api'
import { cn } from '../../../lib/cn'
import { isAbortError } from '../../../lib/isAbortError'
import type { AdminPartnerDetail, CommissionStatus, PayoutType } from '../../../types/partner'
import { formatMoney } from '../../../utils/formatProductPrice'
import { focusRingClasses } from '../../ui/interactionStyles'
import { AdminButton } from '../ui/AdminButton'
import { AdminSwitch } from '../ui/AdminSwitch'
import { adminInputClass } from '../ui/adminInputStyles'
import { Dialog } from '../ui/Dialog'
import { GlassCard } from '../ui/GlassCard'
import { Skeleton } from '../ui/Skeleton'
import { StatusBadge, type StatusBadgeTone } from '../ui/StatusBadge'

const STATUS_TONE: Record<CommissionStatus, StatusBadgeTone> = {
  pending: 'warning',
  holding: 'info',
  available: 'success',
  reversed: 'neutral',
}
const METHOD_ICON: Record<PayoutType, typeof Smartphone> = { wallet: Smartphone, instapay: Zap, bank: Landmark }

function Metric({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="min-w-0">
      <p className="text-[0.6875rem] leading-4 text-primary-text/40">{label}</p>
      <p className={cn('truncate text-sm font-semibold tabular-nums leading-5', accent ? 'text-accent' : 'text-primary-text')}>{value}</p>
    </div>
  )
}

export function CustomerPartnerSection({ customerId }: { customerId: string }) {
  const { t, i18n } = useTranslation('partner')
  const locale = i18n.language
  const isAr = locale.startsWith('ar')
  const toast = useToast()
  const { can } = useAdminPermissions()
  const canEdit = can('partners', 'update')
  const money = (v: number) => formatMoney(v, locale)

  const [data, setData] = useState<AdminPartnerDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reload, setReload] = useState(0)
  const [saving, setSaving] = useState(false)
  const [useDefaultRate, setUseDefaultRate] = useState(true)
  const [rate, setRate] = useState('')
  const [useDefaultDiscount, setUseDefaultDiscount] = useState(true)
  const [discount, setDiscount] = useState('')
  const [notes, setNotes] = useState('')
  const [adjustOpen, setAdjustOpen] = useState(false)
  const [adjustAmount, setAdjustAmount] = useState('')
  const [adjustNote, setAdjustNote] = useState('')
  const [adjusting, setAdjusting] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    getAdminPartner(customerId, { signal: controller.signal })
      .then((response) => {
        const d = response.data ?? null
        setData(d)
        setError(null)
        if (d) {
          setUseDefaultRate(d.commissionRate == null)
          setRate(String(d.commissionRate ?? d.defaults.partnerCommissionRate))
          setUseDefaultDiscount(d.discountValue == null)
          setDiscount(String(d.discountValue ?? d.defaults.referralDiscountValue))
          setNotes(d.notes ?? '')
        }
      })
      .catch((err) => {
        if (isAbortError(err)) return
        setError(err instanceof ApiError ? err.message : t('admin.customer.loadFailed'))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [customerId, reload, t])

  async function save(patch: Parameters<typeof updateAdminPartner>[1], message: string) {
    setSaving(true)
    try {
      await updateAdminPartner(customerId, patch)
      toast.success(message)
      setReload((n) => n + 1)
    } catch (err) {
      toast.error(t('admin.customer.saveFailed'), err instanceof ApiError ? err.message : undefined)
    } finally {
      setSaving(false)
    }
  }

  async function toggleHidden(challengeId: string, hidden: boolean) {
    try {
      await setPartnerChallengeHidden(customerId, challengeId, hidden)
      setReload((n) => n + 1)
    } catch (err) {
      toast.error(t('admin.customer.saveFailed'), err instanceof ApiError ? err.message : undefined)
    }
  }

  async function submitAdjust(event: FormEvent) {
    event.preventDefault()
    const amount = Number(adjustAmount)
    if (!amount || !adjustNote.trim()) return
    setAdjusting(true)
    try {
      await adjustPartnerBalance(customerId, amount, adjustNote.trim())
      toast.success(t('admin.customer.adjusted'))
      setAdjustOpen(false)
      setAdjustAmount('')
      setAdjustNote('')
      setReload((n) => n + 1)
    } catch (err) {
      toast.error(t('admin.customer.saveFailed'), err instanceof ApiError ? err.message : undefined)
    } finally {
      setAdjusting(false)
    }
  }

  if (loading && !data) {
    return (
      <div className="space-y-3" aria-hidden>
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-20 w-full rounded-2xl" />
      </div>
    )
  }
  if (error || !data) return <p className="text-xs text-primary-text/40">{error ?? t('admin.customer.loadFailed')}</p>

  const defaults = data.defaults

  return (
    <section className="flex flex-col gap-4" aria-labelledby="customer-partner-heading">
      <h4 id="customer-partner-heading" className="flex items-center gap-2 text-sm font-bold leading-5 text-primary-text">
        <BadgeCheck size={15} className="text-accent" aria-hidden />
        {t('admin.customer.title')}
        {data.isPartner && <StatusBadge tone="accent">{t('badge')}</StatusBadge>}
      </h4>

      <GlassCard className="flex flex-col gap-4 rounded-2xl border border-primary-text/10 bg-card p-4" padding="none">
        <AdminSwitch
          checked={data.isPartner}
          disabled={!canEdit || saving}
          onChange={(next) =>
            void save({ isPartner: next }, next ? t('admin.customer.madePartner') : t('admin.customer.removedPartner'))
          }
          label={t('admin.customer.toggle')}
          description={data.isPartner && data.since ? t('admin.customer.since', { date: new Date(data.since).toLocaleDateString(locale, { dateStyle: 'medium' }) }) : t('admin.customer.toggleHelp')}
        />

        {data.isPartner && (
          <form
            className="grid gap-3 border-t border-primary-text/10 pt-4"
            onSubmit={(e) => {
              e.preventDefault()
              void save(
                {
                  commissionRate: useDefaultRate ? null : Number(rate),
                  discountValue: useDefaultDiscount ? null : Number(discount),
                  notes,
                },
                t('admin.customer.saved'),
              )
            }}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <label className="text-xs font-medium text-primary-text" htmlFor="partner-rate">
                  {t('admin.customer.rate')}
                </label>
                <div className="relative">
                  <input
                    id="partner-rate"
                    type="number"
                    min={0}
                    max={100}
                    step="0.5"
                    dir="ltr"
                    disabled={!canEdit || useDefaultRate}
                    value={useDefaultRate ? defaults.partnerCommissionRate : rate}
                    onChange={(e) => setRate(e.target.value)}
                    className={cn(adminInputClass, 'pe-8')}
                  />
                  <span className="pointer-events-none absolute inset-y-0 end-3 flex items-center text-xs text-primary-text/40">%</span>
                </div>
                <label className="flex items-center gap-2 text-xs text-primary-text/60">
                  <input type="checkbox" className="accent-[#7b65fb]" checked={useDefaultRate} disabled={!canEdit} onChange={(e) => setUseDefaultRate(e.target.checked)} />
                  {t('admin.customer.useDefault', { value: `${defaults.partnerCommissionRate}%` })}
                </label>
              </div>
              <div className="grid gap-1.5">
                <label className="text-xs font-medium text-primary-text" htmlFor="partner-discount">
                  {t('admin.customer.discount')}
                </label>
                <div className="relative">
                  <input
                    id="partner-discount"
                    type="number"
                    min={0}
                    max={100}
                    dir="ltr"
                    disabled={!canEdit || useDefaultDiscount}
                    value={useDefaultDiscount ? (defaults.referralDiscountType === 'percentage' ? defaults.referralDiscountValue : '') : discount}
                    onChange={(e) => setDiscount(e.target.value)}
                    className={cn(adminInputClass, 'pe-8')}
                  />
                  <span className="pointer-events-none absolute inset-y-0 end-3 flex items-center text-xs text-primary-text/40">%</span>
                </div>
                <label className="flex items-center gap-2 text-xs text-primary-text/60">
                  <input type="checkbox" className="accent-[#7b65fb]" checked={useDefaultDiscount} disabled={!canEdit} onChange={(e) => setUseDefaultDiscount(e.target.checked)} />
                  {t('admin.customer.useDefault', {
                    value: defaults.referralDiscountType === 'percentage' ? `${defaults.referralDiscountValue}%` : money(defaults.referralDiscountValue),
                  })}
                </label>
              </div>
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-primary-text" htmlFor="partner-notes">
                {t('admin.customer.notes')}
              </label>
              <textarea
                id="partner-notes"
                rows={2}
                disabled={!canEdit}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className={cn(adminInputClass, 'h-auto py-2')}
                placeholder={t('admin.customer.notesHint')}
              />
            </div>
            {canEdit && (
              <AdminButton type="submit" size="sm" disabled={saving} className="justify-self-start">
                {saving && <Loader2 size={14} className="animate-spin" aria-hidden />}
                {t('admin.customer.save')}
              </AdminButton>
            )}
          </form>
        )}
      </GlassCard>

      {data.isPartner && data.balance && (
        <>
          <GlassCard className="flex flex-col gap-4 rounded-2xl border border-[rgb(163_148_255_/_0.25)] bg-[rgb(163_148_255_/_0.06)] p-4" padding="none">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-primary-text/60">
                {t('admin.customer.rateNow', { rate: data.rate?.total ?? 0 })}
                {data.rate && data.rate.boost > 0 ? ` · ${t('admin.customer.boost', { value: data.rate.boost })}` : ''}
              </p>
              <div className="flex gap-1">
                {canEdit && (
                  <button type="button" onClick={() => setAdjustOpen(true)} className={cn('rounded-lg px-2.5 py-1 text-xs text-accent hover:bg-primary-text/10', focusRingClasses)}>
                    {t('admin.customer.adjust')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void downloadPartnersExcel({ partner: customerId, period: 365 }).catch(() => toast.error(t('admin.customer.exportFailed')))}
                  className={cn('inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs text-accent hover:bg-primary-text/10', focusRingClasses)}
                >
                  <Download size={13} aria-hidden />
                  Excel
                </button>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Metric label={t('admin.customer.available')} value={money(data.balance.available)} accent />
              <Metric label={t('admin.customer.pending')} value={money(data.balance.pending + data.balance.holding)} />
              <Metric label={t('admin.customer.paid')} value={money(data.balance.withdrawn)} />
              <Metric label={t('admin.customer.orders')} value={String(data.orderCount ?? 0)} />
              <Metric label={t('admin.customer.customers')} value={String(data.customers ?? 0)} />
              <Metric label={t('admin.customer.challengeCash')} value={money(data.challengeEarnings ?? 0)} />
            </div>
          </GlassCard>

          <div className="grid gap-2">
            <p className="text-xs font-semibold text-primary-text">{t('admin.customer.methods')}</p>
            {data.payoutMethods.length === 0 ? (
              <p className="text-xs text-primary-text/40">{t('admin.customer.noMethods')}</p>
            ) : (
              data.payoutMethods.map((m) => {
                const Icon = METHOD_ICON[m.type]
                return (
                  <div key={m._id} className="flex items-center gap-2.5 rounded-xl border border-primary-text/10 px-3 py-2 text-xs">
                    <Icon size={15} className="text-accent" aria-hidden />
                    <span className="font-semibold text-primary-text">{t(`methods.type.${m.type}`)}</span>
                    <span dir="ltr" className="font-mono text-primary-text/80">
                      {m.account}
                    </span>
                    <span className="truncate text-primary-text/50">{[m.bankName, m.provider, m.holderName].filter(Boolean).join(' · ')}</span>
                  </div>
                )
              })
            )}
          </div>

          {(data.challenges ?? []).length > 0 && (
            <div className="grid gap-2">
              <p className="text-xs font-semibold text-primary-text">{t('admin.customer.challenges')}</p>
              {(data.challenges ?? []).map((c) => {
                const goal = c.levels[c.levels.length - 1].target
                return (
                  <div key={c._id} className={cn('flex items-center gap-2.5 rounded-xl border border-primary-text/10 px-3 py-2 text-xs', c.hidden && 'opacity-55')}>
                    {c.exclusive ? <Crown size={14} className="text-support-warning" aria-hidden /> : <span className="size-3.5" />}
                    <span className="min-w-0 flex-1 truncate font-medium text-primary-text">{isAr ? c.nameAr : c.nameEn}</span>
                    <span className="tabular-nums text-primary-text/60">
                      {c.progress}/{goal}
                    </span>
                    {c.exclusive ? (
                      <StatusBadge tone="warning">{t('admin.customer.exclusive')}</StatusBadge>
                    ) : (
                      canEdit && (
                        <button
                          type="button"
                          onClick={() => void toggleHidden(c._id, !c.hidden)}
                          className={cn('inline-flex items-center gap-1 rounded-lg px-2 py-1 text-accent hover:bg-primary-text/10', focusRingClasses)}
                        >
                          {c.hidden ? null : <EyeOff size={13} aria-hidden />}
                          {c.hidden ? t('admin.customer.show') : t('admin.customer.hide')}
                        </button>
                      )
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {(data.orders ?? []).length > 0 && (
            <div className="grid gap-1">
              <p className="text-xs font-semibold text-primary-text">{t('admin.customer.recentOrders')}</p>
              <ul className="divide-y divide-primary-text/5">
                {(data.orders ?? []).slice(0, 8).map((o) => (
                  <li key={o._id} className="flex items-center justify-between gap-3 py-2 text-xs">
                    <span className="min-w-0">
                      <span className="block truncate text-primary-text/85">{o.customer}</span>
                      <span className="text-primary-text/40">
                        {new Date(o.createdAt).toLocaleDateString(locale, { dateStyle: 'medium' })} · {money(o.base)} × {o.rate}%
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      <StatusBadge tone={STATUS_TONE[o.status]}>{t(`status.${o.status}`)}</StatusBadge>
                      <b className="tabular-nums text-primary-text">{money(o.amount)}</b>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(data.history ?? []).length > 0 && (
            <div className="grid gap-1">
              <p className="text-xs font-semibold text-primary-text">{t('ledger.title')}</p>
              <ul className="divide-y divide-primary-text/5">
                {(data.history ?? []).slice(0, 10).map((row) => (
                  <li key={row._id} className="flex items-center justify-between gap-3 py-2 text-xs">
                    <span className="min-w-0 truncate text-primary-text/80">
                      {row.kind === 'order'
                        ? t('ledger.order', { rate: row.rate })
                        : row.kind === 'challenge'
                          ? t('ledger.challengeNamed', { name: (isAr ? row.award?.challenge?.nameAr : row.award?.challenge?.nameEn) ?? '' })
                          : `${t(`ledger.${row.kind}`)}${row.note ? ` · ${row.note}` : ''}${row.createdBy?.name ? ` (${row.createdBy.name})` : ''}`}
                    </span>
                    <span className={cn('shrink-0 font-semibold tabular-nums', row.status === 'reversed' ? 'text-primary-text/30 line-through' : row.amount < 0 ? 'text-support-error' : 'text-support-success')} dir="ltr">
                      {row.amount > 0 ? '+' : ''}
                      {row.amount}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}

      <Dialog
        open={adjustOpen}
        onClose={() => setAdjustOpen(false)}
        title={t('admin.customer.adjustTitle')}
        description={t('admin.customer.adjustHelp')}
        footer={
          <>
            <AdminButton variant="secondary" onClick={() => setAdjustOpen(false)}>
              {t('admin.cancel')}
            </AdminButton>
            <AdminButton type="submit" form="partner-adjust-form" disabled={adjusting || !Number(adjustAmount) || !adjustNote.trim()}>
              {adjusting && <Loader2 size={14} className="animate-spin" aria-hidden />}
              {t('admin.customer.save')}
            </AdminButton>
          </>
        }
      >
        <form id="partner-adjust-form" onSubmit={(e) => void submitAdjust(e)} className="grid gap-3">
          <label className="grid gap-1.5 text-sm font-medium text-primary-text">
            {t('admin.customer.adjustAmount')}
            <input type="number" dir="ltr" step="0.01" value={adjustAmount} onChange={(e) => setAdjustAmount(e.target.value)} className={adminInputClass} placeholder="+100 / -50" />
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-primary-text">
            {t('admin.customer.adjustReason')}
            <input value={adjustNote} onChange={(e) => setAdjustNote(e.target.value)} className={adminInputClass} maxLength={200} />
          </label>
        </form>
      </Dialog>
    </section>
  )
}
