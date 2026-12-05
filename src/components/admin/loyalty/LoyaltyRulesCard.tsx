// src/components/admin/loyalty/LoyaltyRulesCard.tsx
import {
  BadgePercent,
  Banknote,
  Eye,
  Gift,
  Loader2,
  Power,
  Save,
  ShoppingBag,
  Sparkles,
  TicketPercent,
  UserPlus,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { getLoyaltySettings, updateLoyaltySettings } from '../../../api/loyalty'
import { useToast } from '../../../context/ToastContext'
import { useAdminPermissions } from '../../../hooks/useAdminPermissions'
import { ApiError } from '../../../lib/api'
import { cn } from '../../../lib/cn'
import type { LoyaltyRules } from '../../../types/loyalty'
import { formatCartPrice } from '../../../utils/formatProductPrice'
import { AdminButton } from '../ui/AdminButton'
import { AdminChoiceCards } from '../ui/AdminChoiceCards'
import { AdminField, AdminNumberInput } from '../ui/AdminField'
import { AdminSwitch } from '../ui/AdminSwitch'
import { EmptyState } from '../ui/EmptyState'
import { GlassCard } from '../ui/GlassCard'
import { StorePreviewDialog } from './StorePreviewDialog'

type PointField = 'firstOrderPoints' | 'repeatCustomerPoints' | 'selfUsePoints' | 'ownPurchasePoints' | 'signupBonusPoints'

const INVITE_FIELDS: PointField[] = ['firstOrderPoints', 'repeatCustomerPoints', 'selfUsePoints']
const OWN_FIELDS: PointField[] = ['ownPurchasePoints', 'signupBonusPoints']

const FIELD_ICON: Record<PointField, LucideIcon> = {
  firstOrderPoints: UserPlus,
  repeatCustomerPoints: Users,
  selfUsePoints: TicketPercent,
  ownPurchasePoints: ShoppingBag,
  signupBonusPoints: Gift,
}

function Section({
  step,
  icon: Icon,
  title,
  description,
  children,
}: {
  step: number
  icon: LucideIcon
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <GlassCard strong className="flex flex-col gap-5 rounded-[var(--admin-radius-2xl)]">
      <div className="flex items-start gap-3">
        <span className="relative flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/12 text-accent" aria-hidden>
          <Icon size={18} />
          <span className="absolute -top-1.5 -end-1.5 flex size-5 items-center justify-center rounded-full bg-accent text-[0.625rem] font-semibold text-on-emphasis">
            {step}
          </span>
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-primary-text">{title}</h2>
          <p className="mt-0.5 text-sm leading-6 text-secondary-text">{description}</p>
        </div>
      </div>
      {children}
    </GlassCard>
  )
}

/** Loyalty → Points rules: what customers earn, what invited friends get, and a live summary. */
export function LoyaltyRulesCard() {
  const { t, i18n } = useTranslation()
  const locale = i18n.language
  const toast = useToast()
  const { can } = useAdminPermissions()
  const canEdit = can('loyalty', 'update')
  const [saved, setSaved] = useState<LoyaltyRules | null>(null)
  const [rules, setRules] = useState<LoyaltyRules | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [previewOpen, setPreviewOpen] = useState(false)

  useEffect(() => {
    getLoyaltySettings()
      .then((response) => {
        setSaved(response.data ?? null)
        setRules(response.data ?? null)
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : t('admin.loyalty.loadFailed')))
  }, [t])

  function update<K extends keyof LoyaltyRules>(key: K, value: LoyaltyRules[K]) {
    setRules((prev) => (prev ? { ...prev, [key]: value } : prev))
  }

  const wholeNumber = (raw: string) => Math.max(0, Math.trunc(Number(raw) || 0))
  const dirty = Boolean(rules && saved && JSON.stringify(rules) !== JSON.stringify(saved))
  const percentTooHigh = rules?.referralDiscountType === 'percentage' && rules.referralDiscountValue > 100

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!rules || saving || percentTooHigh) return
    setSaving(true)
    try {
      const response = await updateLoyaltySettings(rules)
      const next = response.data ?? rules
      setRules(next)
      setSaved(next)
      toast.success(t('admin.loyalty.settings.saved'))
    } catch (err) {
      toast.error(t('admin.loyalty.settings.saveFailed'), err instanceof ApiError ? err.message : undefined)
    } finally {
      setSaving(false)
    }
  }

  if (error) return <EmptyState title={t('admin.loyalty.loadFailed')} description={error} />
  if (!rules) {
    return (
      <div className="grid gap-[var(--admin-content-gap-tight)] lg:grid-cols-[minmax(0,1fr)_20rem]" aria-busy>
        <GlassCard strong className="h-96 animate-pulse rounded-[var(--admin-radius-2xl)]">
          <span className="sr-only">…</span>
        </GlassCard>
        <GlassCard strong className="h-72 animate-pulse rounded-[var(--admin-radius-2xl)]">
          <span className="sr-only">…</span>
        </GlassCard>
      </div>
    )
  }

  const pts = t('admin.loyalty.units.points')
  const egp = t('admin.loyalty.units.egp')
  const discountLabel =
    rules.referralDiscountType === 'percentage'
      ? `${rules.referralDiscountValue}%`
      : formatCartPrice(rules.referralDiscountValue, locale)

  const pointField = (field: PointField) => {
    const Icon = FIELD_ICON[field]
    return (
      <AdminField
        key={field}
        label={
          <span className="inline-flex items-center gap-2">
            <Icon size={14} className="text-accent" aria-hidden />
            {t(`admin.loyalty.settings.fields.${field}`)}
          </span>
        }
        help={t(`admin.loyalty.rules.help.${field}`)}
      >
        {({ id, describedBy }) => (
          <AdminNumberInput
            id={id}
            aria-describedby={describedBy}
            min={0}
            step={1}
            value={rules[field]}
            onValueChange={(raw) => update(field, wholeNumber(raw))}
            suffix={pts}
          />
        )}
      </AdminField>
    )
  }

  const summary: { icon: LucideIcon; text: string; muted?: boolean }[] = [
    {
      icon: TicketPercent,
      text: t('admin.loyalty.rules.summary.friend', {
        discount: discountLabel,
        min: rules.referralMinOrder > 0 ? t('admin.loyalty.rules.summary.minOrder', { amount: formatCartPrice(rules.referralMinOrder, locale) }) : '',
      }),
    },
    { icon: UserPlus, text: t('admin.loyalty.rules.summary.owner', { first: rules.firstOrderPoints, repeat: rules.repeatCustomerPoints }) },
    { icon: ShoppingBag, text: t('admin.loyalty.rules.summary.buyer', { own: rules.ownPurchasePoints }) },
    { icon: Gift, text: t('admin.loyalty.rules.summary.signup', { bonus: rules.signupBonusPoints }), muted: rules.signupBonusPoints === 0 },
  ]

  return (
    <form onSubmit={save} className="grid items-start gap-[var(--admin-content-gap-tight)] lg:grid-cols-[minmax(0,1fr)_20rem]">
      <fieldset disabled={!canEdit} className="flex min-w-0 flex-col gap-[var(--admin-content-gap-tight)]">
        <Section step={1} icon={Power} title={t('admin.loyalty.rules.program.title')} description={t('admin.loyalty.rules.program.description')}>
          <AdminSwitch
            checked={rules.enabled}
            onChange={(value) => update('enabled', value)}
            label={rules.enabled ? t('admin.loyalty.rules.program.on') : t('admin.loyalty.rules.program.off')}
            description={rules.enabled ? t('admin.loyalty.rules.program.onHint') : t('admin.loyalty.rules.program.offHint')}
          />
        </Section>

        <Section step={2} icon={Sparkles} title={t('admin.loyalty.rules.earn.title')} description={t('admin.loyalty.rules.earn.description')}>
          <div className="flex flex-col gap-3">
            <p className="text-xs font-semibold text-secondary-text">{t('admin.loyalty.rules.earn.fromInvites')}</p>
            <div className="grid gap-5 sm:grid-cols-3">{INVITE_FIELDS.map(pointField)}</div>
          </div>
          <div className="h-px bg-primary-text/10" aria-hidden />
          <div className="flex flex-col gap-3">
            <p className="text-xs font-semibold text-secondary-text">{t('admin.loyalty.rules.earn.fromOwn')}</p>
            <div className="grid gap-5 sm:grid-cols-2">{OWN_FIELDS.map(pointField)}</div>
          </div>
          <p className="rounded-xl bg-support-info/10 px-3 py-2.5 text-xs leading-5 text-primary-text/80">
            {t('admin.loyalty.rules.earn.pendingNote')}
          </p>
        </Section>

        <Section step={3} icon={BadgePercent} title={t('admin.loyalty.rules.invite.title')} description={t('admin.loyalty.rules.invite.description')}>
          <AdminChoiceCards<LoyaltyRules['referralDiscountType']>
            aria-label={t('admin.loyalty.settings.discountType')}
            value={rules.referralDiscountType}
            onChange={(value) => update('referralDiscountType', value)}
            disabled={!canEdit}
            options={[
              {
                value: 'percentage',
                icon: BadgePercent,
                title: t('admin.loyalty.settings.percentage'),
                description: t('admin.loyalty.rules.invite.percentageHint'),
              },
              {
                value: 'fixed',
                icon: Banknote,
                title: t('admin.loyalty.settings.fixed'),
                description: t('admin.loyalty.rules.invite.fixedHint'),
              },
            ]}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <AdminField
              label={t('admin.loyalty.settings.discountValue')}
              help={t('admin.loyalty.rules.invite.valueHelp')}
              error={percentTooHigh ? t('admin.loyalty.rules.invite.percentMax') : null}
            >
              {({ id, describedBy }) => (
                <AdminNumberInput
                  id={id}
                  aria-describedby={describedBy}
                  min={0}
                  max={rules.referralDiscountType === 'percentage' ? 100 : undefined}
                  value={rules.referralDiscountValue}
                  onValueChange={(raw) => update('referralDiscountValue', Math.max(0, Number(raw) || 0))}
                  suffix={rules.referralDiscountType === 'percentage' ? '%' : egp}
                />
              )}
            </AdminField>
            <AdminField label={t('admin.loyalty.settings.minOrder')} help={t('admin.loyalty.rules.invite.minOrderHelp')}>
              {({ id, describedBy }) => (
                <AdminNumberInput
                  id={id}
                  aria-describedby={describedBy}
                  min={0}
                  value={rules.referralMinOrder}
                  onValueChange={(raw) => update('referralMinOrder', Math.max(0, Number(raw) || 0))}
                  suffix={egp}
                />
              )}
            </AdminField>
          </div>
          <p className="rounded-xl bg-support-warning/10 px-3 py-2.5 text-xs leading-5 text-primary-text/80">
            {t('admin.loyalty.rules.invite.appliesToAll')}
          </p>
        </Section>
      </fieldset>

      <aside className="lg:sticky lg:top-32">
        <GlassCard strong className="flex flex-col gap-5 rounded-[var(--admin-radius-2xl)]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-primary-text">{t('admin.loyalty.rules.summary.title')}</h2>
            <span
              className={cn(
                'rounded-full px-2 py-0.5 text-[0.6875rem] font-medium',
                rules.enabled ? 'bg-support-success/12 text-support-success' : 'bg-primary-text/10 text-secondary-text',
              )}
            >
              {rules.enabled ? t('admin.loyalty.rules.program.onShort') : t('admin.loyalty.rules.program.offShort')}
            </span>
          </div>
          <ul className="flex flex-col gap-3">
            {summary.map((line) => {
              const Icon = line.icon
              return (
                <li key={line.text} className={cn('flex items-start gap-3 text-sm leading-6', line.muted ? 'text-secondary-text' : 'text-primary-text')}>
                  <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-accent/12 text-accent" aria-hidden>
                    <Icon size={14} />
                  </span>
                  {line.text}
                </li>
              )
            })}
          </ul>
          <AdminButton type="button" variant="secondary" onClick={() => setPreviewOpen(true)}>
            <Eye size={15} aria-hidden />
            {t('admin.loyalty.preview.open')}
          </AdminButton>
          {canEdit ? (
            <div className="flex flex-col gap-2 border-t border-primary-text/10 pt-4">
              <AdminButton type="submit" variant="primary" disabled={saving || !dirty || percentTooHigh}>
                {saving ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Save size={15} aria-hidden />}
                {t('admin.loyalty.settings.save')}
              </AdminButton>
              <p className="text-center text-xs text-secondary-text" aria-live="polite">
                {dirty ? t('admin.loyalty.rules.unsaved') : t('admin.loyalty.rules.allSaved')}
              </p>
              {dirty ? (
                <button
                  type="button"
                  className="text-xs text-secondary-text underline-offset-2 hover:text-primary-text hover:underline"
                  onClick={() => setRules(saved)}
                >
                  {t('admin.loyalty.rules.discard')}
                </button>
              ) : null}
            </div>
          ) : null}
        </GlassCard>
      </aside>

      <StorePreviewDialog open={previewOpen} onClose={() => setPreviewOpen(false)} rules={rules} />
    </form>
  )
}
