// src/components/admin/loyalty/RewardsManagerCard.tsx
import { Eye, Gift, Loader2, Pencil, Plus, Trash2, type LucideIcon } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { getAdminProducts } from '../../../api/admin/products'
import {
  createAdminReward,
  deleteAdminReward,
  getAdminRewards,
  getLoyaltySettings,
  updateAdminReward,
} from '../../../api/loyalty'
import { useToast } from '../../../context/ToastContext'
import { useRewardLabel } from '../../../hooks/useRewardLabel'
import { ApiError } from '../../../lib/api'
import { cn } from '../../../lib/cn'
import type { ApiProduct } from '../../../types/catalog'
import type { ApiReward, LoyaltyRules, RewardPayload, RewardType } from '../../../types/loyalty'
import { formatCartPrice } from '../../../utils/formatProductPrice'
import { RewardCard } from '../../loyalty/RewardCard'
import { focusRingClasses } from '../../ui/interactionStyles'
import { AdminCan } from '../AdminCan'
import { AdminButton } from '../ui/AdminButton'
import { AdminChoiceCards } from '../ui/AdminChoiceCards'
import { AdminField, AdminNumberInput } from '../ui/AdminField'
import { adminInputClass } from '../ui/adminInputStyles'
import { AdminSwitch } from '../ui/AdminSwitch'
import { DataTable, type DataTableColumn } from '../ui/DataTable'
import { Dialog } from '../ui/Dialog'
import { Drawer } from '../ui/Drawer'
import { Select } from '../ui/Select'
import { StatusBadge } from '../ui/StatusBadge'
import { RewardTypeBadge } from './RewardTypeBadge'
import { REWARD_TYPES, REWARD_TYPE_META } from './rewardTypeMeta'
import { StorePreviewDialog } from './StorePreviewDialog'

interface RewardForm {
  nameEn: string
  nameAr: string
  descriptionEn: string
  descriptionAr: string
  type: RewardType
  value: string
  product: string
  pointsCost: string
  minOrderAmount: string
  validityDays: string
  isActive: boolean
  partnersOnly: boolean
}

const emptyRewardForm = (): RewardForm => ({
  nameEn: '',
  nameAr: '',
  descriptionEn: '',
  descriptionAr: '',
  type: 'fixed',
  value: '50',
  product: '',
  pointsCost: '200',
  minOrderAmount: '0',
  validityDays: '30',
  isActive: true,
  partnersOnly: false,
})

function rewardToForm(reward: ApiReward): RewardForm {
  return {
    nameEn: reward.nameEn,
    nameAr: reward.nameAr,
    descriptionEn: reward.descriptionEn ?? '',
    descriptionAr: reward.descriptionAr ?? '',
    type: reward.type,
    value: String(reward.value ?? 0),
    product: reward.product?._id ?? '',
    pointsCost: String(reward.pointsCost),
    minOrderAmount: String(reward.minOrderAmount ?? 0),
    validityDays: String(reward.validityDays ?? 30),
    isActive: reward.isActive,
    partnersOnly: reward.audience === 'partners',
  }
}

function FormSection({ step, icon: Icon, title, hint, children }: { step: number; icon?: LucideIcon; title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-start gap-3">
        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent/15 text-xs font-semibold text-accent" aria-hidden>
          {Icon ? <Icon size={12} /> : step}
        </span>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-primary-text">{title}</h3>
          {hint ? <p className="mt-0.5 text-xs leading-5 text-secondary-text">{hint}</p> : null}
        </div>
      </div>
      <div className="flex flex-col gap-4 ps-9">{children}</div>
    </section>
  )
}

/** Loyalty → Rewards: the catalogue customers can spend points on. */
export function RewardsManagerCard() {
  const { t, i18n } = useTranslation()
  const toast = useToast()
  const locale = i18n.language
  const isAr = locale.startsWith('ar')
  const rewardLabel = useRewardLabel()
  const [rewards, setRewards] = useState<ApiReward[]>([])
  const [loading, setLoading] = useState(true)
  const [reloadToken, setReloadToken] = useState(0)
  const [editing, setEditing] = useState<ApiReward | 'new' | null>(null)
  const [form, setForm] = useState<RewardForm>(emptyRewardForm)
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<ApiReward | null>(null)
  const [products, setProducts] = useState<ApiProduct[]>([])
  const [rules, setRules] = useState<LoyaltyRules | null>(null)
  const [previewOpen, setPreviewOpen] = useState(false)

  useEffect(() => {
    setLoading(true)
    getAdminRewards()
      .then((response) => setRewards(response.data ?? []))
      .catch(() => setRewards([]))
      .finally(() => setLoading(false))
  }, [reloadToken])

  useEffect(() => {
    getLoyaltySettings()
      .then((response) => setRules(response.data ?? null))
      .catch(() => setRules(null))
  }, [])

  useEffect(() => {
    if (editing === null || products.length > 0) return
    getAdminProducts({ limit: 100, sort: 'nameEn' })
      .then((response) => setProducts(response.data ?? []))
      .catch(() => setProducts([]))
  }, [editing, products.length])

  const reload = useCallback(() => setReloadToken((token) => token + 1), [])
  const set = <K extends keyof RewardForm>(key: K, value: RewardForm[K]) => setForm((prev) => ({ ...prev, [key]: value }))

  const selectedProduct = products.find((product) => product._id === form.product) ?? null

  /** The reward as the customer will see it, built from the unsaved form. */
  const draftReward = useMemo<ApiReward>(
    () => ({
      _id: 'draft',
      nameEn: form.nameEn.trim() || t('admin.loyalty.form.untitledEn'),
      nameAr: form.nameAr.trim() || t('admin.loyalty.form.untitledAr'),
      descriptionEn: form.descriptionEn.trim(),
      descriptionAr: form.descriptionAr.trim(),
      type: form.type,
      value: Number(form.value) || 0,
      product: selectedProduct
        ? {
            _id: selectedProduct._id,
            name: selectedProduct.name,
            nameEn: selectedProduct.nameEn,
            nameAr: selectedProduct.nameAr,
            images: selectedProduct.images,
            stock: selectedProduct.stock,
          }
        : null,
      pointsCost: Math.max(1, Math.trunc(Number(form.pointsCost) || 1)),
      minOrderAmount: Math.max(0, Number(form.minOrderAmount) || 0),
      validityDays: Math.max(1, Math.trunc(Number(form.validityDays) || 30)),
      isActive: form.isActive,
      sortOrder: 0,
    }),
    [form, selectedProduct, t],
  )

  function openEditor(target: ApiReward | 'new') {
    setForm(target === 'new' ? emptyRewardForm() : rewardToForm(target))
    setFormError(null)
    setEditing(target)
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (saving) return
    if (!form.nameEn.trim() || !form.nameAr.trim()) {
      setFormError(t('admin.loyalty.rewards.form.namesRequired'))
      return
    }
    if (form.type === 'freeProduct' && !form.product) {
      setFormError(t('admin.loyalty.rewards.form.productRequired'))
      return
    }
    if (form.type === 'percentage' && Number(form.value) > 100) {
      setFormError(t('admin.loyalty.rules.invite.percentMax'))
      return
    }
    const payload: RewardPayload = {
      nameEn: form.nameEn.trim(),
      nameAr: form.nameAr.trim(),
      descriptionEn: form.descriptionEn.trim(),
      descriptionAr: form.descriptionAr.trim(),
      type: form.type,
      value: ['fixed', 'percentage'].includes(form.type) ? Number(form.value) : 0,
      product: form.type === 'freeProduct' ? form.product : null,
      pointsCost: Math.max(1, Math.trunc(Number(form.pointsCost))),
      minOrderAmount: Math.max(0, Number(form.minOrderAmount) || 0),
      validityDays: Math.max(1, Math.trunc(Number(form.validityDays) || 30)),
      isActive: form.isActive,
      audience: form.partnersOnly ? 'partners' : 'all',
    }
    setSaving(true)
    setFormError(null)
    try {
      if (editing === 'new') await createAdminReward(payload)
      else if (editing) await updateAdminReward(editing._id, payload)
      toast.success(t('admin.loyalty.rewards.saved'))
      setEditing(null)
      reload()
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : t('admin.loyalty.rewards.saveFailed'))
    } finally {
      setSaving(false)
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    try {
      await deleteAdminReward(deleteTarget._id)
      toast.success(t('admin.loyalty.rewards.deleted'))
      setDeleteTarget(null)
      reload()
    } catch (err) {
      toast.error(t('admin.loyalty.rewards.deleteFailed'), err instanceof ApiError ? err.message : undefined)
    }
  }

  const columns = useMemo<DataTableColumn<ApiReward>[]>(
    () => [
      {
        id: 'name',
        header: t('admin.loyalty.rewards.columns.reward'),
        cell: (row) => (
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-primary-text">{isAr ? row.nameAr : row.nameEn}</p>
            <p className="truncate text-xs text-secondary-text">{rewardLabel(row)}</p>
          </div>
        ),
      },
      {
        id: 'type',
        header: t('admin.reports.points.columns.type'),
        cell: (row) => <RewardTypeBadge type={row.type} />,
      },
      {
        id: 'cost',
        header: t('admin.loyalty.rewards.columns.cost'),
        cell: (row) => (
          <span className="text-sm font-semibold tabular-nums text-primary-text">
            {t('admin.loyalty.pointsValue', { count: row.pointsCost })}
          </span>
        ),
      },
      {
        id: 'redeemed',
        header: t('admin.loyalty.rewards.columns.redeemed'),
        className: 'tabular-nums',
        cell: (row) => <span className="text-sm text-secondary-text">{row.redeemedCount ?? 0}</span>,
      },
      {
        id: 'status',
        header: t('admin.loyalty.rewards.columns.status'),
        cell: (row) => (
          <span className="flex flex-wrap gap-1">
            <StatusBadge tone={row.isActive ? 'success' : 'neutral'}>
              {row.isActive ? t('admin.loyalty.rewards.active') : t('admin.loyalty.rewards.inactive')}
            </StatusBadge>
            {row.audience === 'partners' && <StatusBadge tone="accent">{t('partner:badge')}</StatusBadge>}
          </span>
        ),
      },
      {
        id: 'actions',
        header: '',
        headerClassName: 'text-end',
        className: 'text-end',
        cell: (row) => (
          <div className="inline-flex gap-1">
            <AdminCan tab="loyalty" action="update">
              <button
                type="button"
                aria-label={t('admin.loyalty.rewards.edit')}
                onClick={() => openEditor(row)}
                className={cn('inline-flex size-8 items-center justify-center rounded-lg text-primary-text/55 hover:bg-primary-text/10 hover:text-primary-text', focusRingClasses)}
              >
                <Pencil size={14} aria-hidden />
              </button>
            </AdminCan>
            <AdminCan tab="loyalty" action="delete">
              <button
                type="button"
                aria-label={t('admin.loyalty.rewards.delete')}
                onClick={() => setDeleteTarget(row)}
                className={cn('inline-flex size-8 items-center justify-center rounded-lg text-primary-text/55 hover:bg-support-error/10 hover:text-support-error', focusRingClasses)}
              >
                <Trash2 size={14} aria-hidden />
              </button>
            </AdminCan>
          </div>
        ),
      },
    ],
    [isAr, rewardLabel, t],
  )

  const valueSuffix = form.type === 'percentage' ? '%' : t('admin.loyalty.units.egp')

  return (
    <>
      <DataTable
        aria-label={t('admin.loyalty.rewards.title')}
        columns={columns}
        rows={rewards}
        getRowId={(row) => row._id}
        loading={loading}
        emptyTitle={t('admin.loyalty.rewards.emptyTitle')}
        emptyDescription={t('admin.loyalty.rewards.emptyDescription')}
        toolbar={
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent/12 text-accent" aria-hidden>
                <Gift size={17} />
              </span>
              <div className="min-w-0">
                <h2 className="text-[0.95rem] font-semibold text-primary-text">{t('admin.loyalty.rewards.title')}</h2>
                <p className="text-xs text-secondary-text">{t('admin.loyalty.rewards.subtitle')}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <AdminButton type="button" variant="secondary" size="sm" onClick={() => setPreviewOpen(true)} disabled={!rules}>
                <Eye size={14} aria-hidden />
                {t('admin.loyalty.preview.open')}
              </AdminButton>
              <AdminCan tab="loyalty" action="create">
                <AdminButton type="button" variant="primary" size="sm" onClick={() => openEditor('new')}>
                  <Plus size={14} aria-hidden />
                  {t('admin.loyalty.rewards.create')}
                </AdminButton>
              </AdminCan>
            </div>
          </div>
        }
      />

      <Drawer
        open={editing !== null}
        title={editing === 'new' ? t('admin.loyalty.rewards.create') : t('admin.loyalty.rewards.edit')}
        description={t('admin.loyalty.form.drawerHint')}
        onClose={() => !saving && setEditing(null)}
        width="settings"
        footer={
          <div className="flex gap-3">
            <AdminButton type="button" variant="secondary" className="flex-1" onClick={() => setEditing(null)} disabled={saving}>
              {t('admin.loyalty.cancel')}
            </AdminButton>
            <AdminButton type="submit" form="reward-form" variant="primary" className="flex-1" disabled={saving}>
              {saving ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null}
              {t('admin.loyalty.rewards.save')}
            </AdminButton>
          </div>
        }
      >
        <form id="reward-form" className="flex flex-col gap-7" onSubmit={submit} noValidate>
          {/* Live card */}
          <div className="flex flex-col gap-2">
            <p className="text-xs font-medium text-secondary-text">{t('admin.loyalty.form.livePreview')}</p>
            <div className="storefront-preview rounded-2xl p-4" inert>
              <div className="mx-auto max-w-xs">
                <RewardCard reward={draftReward} balance={Math.round(draftReward.pointsCost * 0.6)} onClaim={() => {}} />
              </div>
            </div>
            <p className="text-xs text-secondary-text">{t('admin.loyalty.form.livePreviewHint')}</p>
          </div>

          <FormSection step={1} title={t('admin.loyalty.form.sections.what')} hint={t('admin.loyalty.form.sections.whatHint')}>
            <AdminChoiceCards<RewardType>
              aria-label={t('admin.loyalty.rewards.form.type')}
              value={form.type}
              onChange={(type) => set('type', type)}
              options={REWARD_TYPES.map((type) => ({
                value: type,
                icon: REWARD_TYPE_META[type].icon,
                title: t(REWARD_TYPE_META[type].labelKey),
                description: t(REWARD_TYPE_META[type].hintKey),
              }))}
            />
            {(form.type === 'fixed' || form.type === 'percentage') && (
              <AdminField
                label={form.type === 'fixed' ? t('admin.loyalty.rewards.form.amount') : t('admin.loyalty.rewards.form.percent')}
                help={form.type === 'fixed' ? t('admin.loyalty.form.help.amount') : t('admin.loyalty.form.help.percent')}
              >
                {({ id, describedBy }) => (
                  <AdminNumberInput
                    id={id}
                    aria-describedby={describedBy}
                    min={1}
                    max={form.type === 'percentage' ? 100 : undefined}
                    value={form.value}
                    onValueChange={(value) => set('value', value)}
                    suffix={valueSuffix}
                  />
                )}
              </AdminField>
            )}
            {form.type === 'freeProduct' && (
              <AdminField label={t('admin.loyalty.rewards.form.product')} help={t('admin.loyalty.form.help.product')}>
                {() => (
                  <Select
                    value={form.product}
                    onValueChange={(value) => set('product', value)}
                    placeholder={t('admin.loyalty.rewards.form.productPlaceholder')}
                    options={products.map((product) => ({
                      value: product._id,
                      label: `${(isAr ? product.nameAr : product.nameEn) || product.name} · ${formatCartPrice(product.priceAfterDiscount ?? product.price, locale)}`,
                    }))}
                  />
                )}
              </AdminField>
            )}
          </FormSection>

          <FormSection step={2} title={t('admin.loyalty.form.sections.cost')} hint={t('admin.loyalty.form.sections.costHint')}>
            <AdminField label={t('admin.loyalty.rewards.form.pointsCost')} help={t('admin.loyalty.form.help.pointsCost')}>
              {({ id, describedBy }) => (
                <AdminNumberInput
                  id={id}
                  aria-describedby={describedBy}
                  min={1}
                  value={form.pointsCost}
                  onValueChange={(value) => set('pointsCost', value)}
                  suffix={t('admin.loyalty.units.points')}
                />
              )}
            </AdminField>
            <div className="grid gap-4 sm:grid-cols-2">
              <AdminField label={t('admin.loyalty.rewards.form.minOrder')} help={t('admin.loyalty.form.help.minOrder')}>
                {({ id, describedBy }) => (
                  <AdminNumberInput
                    id={id}
                    aria-describedby={describedBy}
                    min={0}
                    value={form.minOrderAmount}
                    onValueChange={(value) => set('minOrderAmount', value)}
                    suffix={t('admin.loyalty.units.egp')}
                  />
                )}
              </AdminField>
              <AdminField label={t('admin.loyalty.rewards.form.validity')} help={t('admin.loyalty.form.help.validity')}>
                {({ id, describedBy }) => (
                  <AdminNumberInput
                    id={id}
                    aria-describedby={describedBy}
                    min={1}
                    max={365}
                    value={form.validityDays}
                    onValueChange={(value) => set('validityDays', value)}
                    suffix={t('admin.loyalty.units.days')}
                  />
                )}
              </AdminField>
            </div>
          </FormSection>

          <FormSection step={3} title={t('admin.loyalty.form.sections.names')} hint={t('admin.loyalty.form.sections.namesHint')}>
            <div className="grid gap-4 sm:grid-cols-2">
              <AdminField label={t('admin.loyalty.rewards.form.nameEn')}>
                {({ id }) => (
                  <input id={id} dir="ltr" className={adminInputClass} value={form.nameEn} onChange={(e) => set('nameEn', e.target.value)} placeholder="50 EGP off" />
                )}
              </AdminField>
              <AdminField label={t('admin.loyalty.rewards.form.nameAr')}>
                {({ id }) => (
                  <input id={id} dir="rtl" className={adminInputClass} value={form.nameAr} onChange={(e) => set('nameAr', e.target.value)} placeholder="خصم ٥٠ ج.م" />
                )}
              </AdminField>
              <AdminField label={t('admin.loyalty.rewards.form.descriptionEn')}>
                {({ id }) => (
                  <textarea
                    id={id}
                    dir="ltr"
                    rows={2}
                    className={cn(adminInputClass, 'h-auto py-2')}
                    value={form.descriptionEn}
                    onChange={(e) => set('descriptionEn', e.target.value)}
                    placeholder={rewardLabel(draftReward)}
                  />
                )}
              </AdminField>
              <AdminField label={t('admin.loyalty.rewards.form.descriptionAr')}>
                {({ id }) => (
                  <textarea
                    id={id}
                    dir="rtl"
                    rows={2}
                    className={cn(adminInputClass, 'h-auto py-2')}
                    value={form.descriptionAr}
                    onChange={(e) => set('descriptionAr', e.target.value)}
                  />
                )}
              </AdminField>
            </div>
          </FormSection>

          <FormSection step={4} title={t('admin.loyalty.form.sections.visibility')}>
            <AdminSwitch
              checked={form.isActive}
              onChange={(value) => set('isActive', value)}
              label={t('admin.loyalty.rewards.form.isActive')}
              description={form.isActive ? t('admin.loyalty.form.help.activeOn') : t('admin.loyalty.form.help.activeOff')}
            />
            <AdminSwitch
              checked={form.partnersOnly}
              onChange={(value) => set('partnersOnly', value)}
              label={t('partner:admin.rewardPartnersOnly')}
              description={t('partner:admin.rewardPartnersOnlyHelp')}
            />
          </FormSection>

          {formError && (
            <p className="rounded-xl border border-support-error/30 bg-support-error/10 px-4 py-3 text-sm text-support-error" role="alert">
              {formError}
            </p>
          )}
        </form>
      </Drawer>

      <Dialog
        open={deleteTarget !== null}
        title={t('admin.loyalty.rewards.deleteTitle')}
        description={deleteTarget ? (isAr ? deleteTarget.nameAr : deleteTarget.nameEn) : undefined}
        onClose={() => setDeleteTarget(null)}
        size="sm"
        footer={
          <div className="flex justify-end gap-3">
            <AdminButton type="button" variant="secondary" onClick={() => setDeleteTarget(null)}>
              {t('admin.loyalty.cancel')}
            </AdminButton>
            <AdminButton type="button" variant="danger" onClick={() => void confirmDelete()}>
              {t('admin.loyalty.rewards.delete')}
            </AdminButton>
          </div>
        }
      >
        <p className="text-sm text-secondary-text">{t('admin.loyalty.rewards.deleteWarning')}</p>
      </Dialog>

      {rules ? <StorePreviewDialog open={previewOpen} onClose={() => setPreviewOpen(false)} rules={rules} rewards={rewards} /> : null}
    </>
  )
}
