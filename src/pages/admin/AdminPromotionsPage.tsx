// src/pages/admin/AdminPromotionsPage.tsx
import { Gift, Layers, Loader2, Pencil, Percent, Plus, Trash2, Truck, type LucideIcon } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { AdminCan } from '../../components/admin/AdminCan'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { DataTable, type DataTableColumn } from '../../components/admin/ui/DataTable'
import { Dialog } from '../../components/admin/ui/Dialog'
import { Drawer } from '../../components/admin/ui/Drawer'
import { StatusBadge, type StatusBadgeTone } from '../../components/admin/ui/StatusBadge'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { focusRingClasses } from '../../components/ui/interactionStyles'
import { MultiPicker } from '../../components/admin/promotions/MultiPicker'
import { useCatalogOptions } from '../../hooks/useCatalogOptions'
import { TopBarChip, TopBarSwitchRow } from '../../components/admin/top-bar/TopBarSwitch'
import { getTopBarLinks, setTopBarLink } from '../../api/topBar'
import { useToast } from '../../context/ToastContext'
import {
  createAdminPromotion,
  deleteAdminPromotion,
  getAdminPromotions,
  updateAdminPromotion,
} from '../../api/promotions'
import { ApiError } from '../../lib/api'
import { cn } from '../../lib/cn'
import { isAbortError } from '../../lib/isAbortError'
import { PROMOTION_TYPES, type ApiPromotion, type PromotionPayload, type PromotionScope, type PromotionType } from '../../types/promotions'
import { formatCartPrice } from '../../utils/formatProductPrice'

type PromotionPhase = 'live' | 'scheduled' | 'ended' | 'paused'

const PHASE_TONE: Record<PromotionPhase, StatusBadgeTone> = {
  live: 'success',
  scheduled: 'info',
  ended: 'neutral',
  paused: 'warning',
}

const fieldClass = cn(
  'w-full rounded-xl border border-primary-text/10 bg-card px-[13.6px] py-[10.4px]',
  'text-sm text-primary-text placeholder:text-primary-text/40',
  'focus:outline-none focus:ring-2 focus:ring-accent/40',
  'disabled:cursor-not-allowed disabled:opacity-60',
)
const labelClass = 'block text-xs font-medium leading-4 text-primary-text/60'

const TYPE_ICON: Record<PromotionType, LucideIcon> = {
  percentOff: Percent,
  bundleDiscount: Layers,
  buyXGetY: Gift,
  freeShipping: Truck,
}
const hasQuantities = (type: PromotionType) => type === 'buyXGetY' || type === 'bundleDiscount'
const hasPercent = (type: PromotionType) => type === 'percentOff' || type === 'bundleDiscount'

function promotionPhase(promo: ApiPromotion, now = Date.now()): PromotionPhase {
  if (promo.isActive === false) return 'paused'
  if (new Date(promo.startDate).getTime() > now) return 'scheduled'
  if (new Date(promo.endDate).getTime() <= now) return 'ended'
  return 'live'
}

/** ISO → value for <input type="datetime-local"> in the admin's local time. */
function toLocalInput(iso: string | Date) {
  const date = new Date(iso)
  const offset = date.getTimezoneOffset() * 60_000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}

interface FormState {
  type: PromotionType
  nameEn: string
  nameAr: string
  buyQuantity: string
  freeQuantity: string
  minSubtotal: string
  discountPercent: string
  scope: PromotionScope
  products: string[]
  categories: string[]
  startDate: string
  endDate: string
  isActive: boolean
  /** Has a top-bar slide (TopBarSlide linked to this promotion). */
  showBanner: boolean
}

function emptyForm(): FormState {
  const start = new Date()
  const end = new Date(start.getTime() + 3 * 24 * 60 * 60 * 1000)
  return {
    type: 'buyXGetY',
    nameEn: '',
    nameAr: '',
    buyQuantity: '2',
    freeQuantity: '1',
    minSubtotal: '500',
    discountPercent: '50',
    scope: 'all',
    products: [],
    categories: [],
    startDate: toLocalInput(start),
    endDate: toLocalInput(end),
    isActive: true,
    showBanner: true,
  }
}

function formFromPromotion(promo: ApiPromotion, inTopBar: boolean): FormState {
  return {
    type: promo.type,
    nameEn: promo.nameEn,
    nameAr: promo.nameAr,
    buyQuantity: String(promo.buyQuantity ?? 2),
    freeQuantity: String(promo.freeQuantity ?? 1),
    minSubtotal: promo.minSubtotal == null ? (promo.type === 'freeShipping' ? '500' : '') : String(promo.minSubtotal),
    discountPercent: String(promo.discountPercent ?? 50),
    scope: promo.scope ?? 'all',
    products: promo.products ?? [],
    categories: promo.categories ?? [],
    startDate: toLocalInput(promo.startDate),
    endDate: toLocalInput(promo.endDate),
    isActive: promo.isActive !== false,
    showBanner: inTopBar,
  }
}

function toPayload(form: FormState): PromotionPayload {
  return {
    type: form.type,
    nameEn: form.nameEn.trim(),
    nameAr: form.nameAr.trim(),
    buyQuantity: hasQuantities(form.type) ? Number(form.buyQuantity) : null,
    freeQuantity: hasQuantities(form.type) ? Number(form.freeQuantity) : null,
    minSubtotal:
      form.type === 'freeShipping' || (form.type === 'percentOff' && form.minSubtotal.trim() !== '')
        ? Number(form.minSubtotal)
        : null,
    discountPercent: hasPercent(form.type) ? Number(form.discountPercent) : null,
    scope: form.type === 'freeShipping' ? 'all' : form.scope,
    products: form.type !== 'freeShipping' && form.scope === 'products' ? form.products : [],
    categories: form.type !== 'freeShipping' && form.scope === 'categories' ? form.categories : [],
    startDate: new Date(form.startDate).toISOString(),
    endDate: new Date(form.endDate).toISOString(),
    isActive: form.isActive,
  }
}

export function AdminPromotionsPage() {
  const { t, i18n } = useTranslation()
  const toast = useToast()
  const locale = i18n.language
  const isAr = locale.startsWith('ar')
  const [promotions, setPromotions] = useState<ApiPromotion[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)
  const [editing, setEditing] = useState<ApiPromotion | 'new' | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<ApiPromotion | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [inTopBar, setInTopBar] = useState<Set<string>>(new Set())
  const catalog = useCatalogOptions(editing !== null, isAr)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    Promise.all([
      getAdminPromotions({ signal: controller.signal }),
      getTopBarLinks('promotion', { signal: controller.signal }).catch(() => ({ data: [] })),
    ])
      .then(([response, links]) => {
        setPromotions(response.data ?? [])
        setInTopBar(new Set((links.data ?? []).filter((l) => l.isActive).map((l) => l.ref)))
        setError(null)
      })
      .catch((err) => {
        if (isAbortError(err)) return
        setError(err instanceof ApiError ? err.message : t('admin.promotions.loadFailed'))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [reloadToken, t])

  const reload = useCallback(() => setReloadToken((token) => token + 1), [])

  const openCreate = useCallback(() => {
    setForm(emptyForm())
    setFormError(null)
    setEditing('new')
  }, [])

  const openEdit = useCallback(
    (promo: ApiPromotion) => {
      setForm(formFromPromotion(promo, inTopBar.has(promo._id)))
      setFormError(null)
      setEditing(promo)
    },
    [inTopBar],
  )

  const ruleLabel = useCallback(
    (promo: Pick<ApiPromotion, 'type' | 'buyQuantity' | 'freeQuantity' | 'minSubtotal' | 'discountPercent' | 'scope' | 'products' | 'categories'>) => {
      const where =
        promo.type === 'freeShipping'
          ? ''
          : promo.scope === 'products'
            ? t('admin.promotions.scopeLabel.products', { count: promo.products?.length ?? 0 })
            : promo.scope === 'categories'
              ? t('admin.promotions.scopeLabel.categories', { count: promo.categories?.length ?? 0 })
              : t('admin.promotions.scopeLabel.all')
      const rule =
        promo.type === 'buyXGetY'
          ? t('admin.promotions.rule.buyXGetY', { buy: promo.buyQuantity, free: promo.freeQuantity })
          : promo.type === 'bundleDiscount'
            ? t('admin.promotions.rule.bundleDiscount', { count: promo.freeQuantity ?? 1, buy: promo.buyQuantity, get: promo.freeQuantity, percent: promo.discountPercent })
            : promo.type === 'percentOff'
              ? promo.minSubtotal
                ? t('admin.promotions.rule.percentOffMin', { percent: promo.discountPercent, amount: formatCartPrice(promo.minSubtotal, locale) })
                : t('admin.promotions.rule.percentOff', { percent: promo.discountPercent })
              : t('admin.promotions.rule.freeShipping', { amount: formatCartPrice(promo.minSubtotal ?? 0, locale) })
      return where ? `${rule} · ${where}` : rule
    },
    [locale, t],
  )

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (saving) return
    if (!form.nameEn.trim() || !form.nameAr.trim()) {
      setFormError(t('admin.promotions.form.namesRequired'))
      return
    }
    if (new Date(form.endDate) <= new Date(form.startDate)) {
      setFormError(t('admin.promotions.form.endAfterStart'))
      return
    }
    if (hasPercent(form.type) && !(Number(form.discountPercent) >= 1 && Number(form.discountPercent) <= 100)) {
      setFormError(t('admin.promotions.form.percentRequired'))
      return
    }
    if (form.type !== 'freeShipping' && form.scope === 'products' && form.products.length === 0) {
      setFormError(t('admin.promotions.form.pickProducts'))
      return
    }
    if (form.type !== 'freeShipping' && form.scope === 'categories' && form.categories.length === 0) {
      setFormError(t('admin.promotions.form.pickCategories'))
      return
    }
    setSaving(true)
    setFormError(null)
    try {
      const payload = toPayload(form)
      let id: string | null = null
      if (editing === 'new') id = (await createAdminPromotion(payload)).data?._id ?? null
      else if (editing) id = (await updateAdminPromotion(editing._id, payload)).data?._id ?? editing._id
      if (id && form.showBanner !== inTopBar.has(id)) {
        await setTopBarLink('promotion', id, form.showBanner).catch(() => toast.error(t('admin.topBar.switch.failed')))
      }
      toast.success(t('admin.promotions.saved'))
      setEditing(null)
      reload()
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : t('admin.promotions.saveFailed'))
    } finally {
      setSaving(false)
    }
  }

  async function toggleActive(promo: ApiPromotion) {
    try {
      await updateAdminPromotion(promo._id, { isActive: promo.isActive === false })
      reload()
    } catch (err) {
      toast.error(t('admin.promotions.saveFailed'), err instanceof ApiError ? err.message : undefined)
    }
  }

  async function toggleBanner(promo: ApiPromotion) {
    try {
      await setTopBarLink('promotion', promo._id, !inTopBar.has(promo._id))
      reload()
    } catch (err) {
      toast.error(t('admin.promotions.saveFailed'), err instanceof ApiError ? err.message : undefined)
    }
  }

  async function confirmDelete() {
    if (!deleteTarget || deleting) return
    setDeleting(true)
    try {
      await deleteAdminPromotion(deleteTarget._id)
      toast.success(t('admin.promotions.deleted'))
      setDeleteTarget(null)
      reload()
    } catch (err) {
      toast.error(t('admin.promotions.deleteFailed'), err instanceof ApiError ? err.message : undefined)
    } finally {
      setDeleting(false)
    }
  }

  const columns = useMemo<DataTableColumn<ApiPromotion>[]>(
    () => [
      {
        id: 'name',
        header: t('admin.promotions.columns.name'),
        cell: (row) => (
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-primary-text">{isAr ? row.nameAr : row.nameEn}</p>
            <p className="text-xs text-accent">{ruleLabel(row)}</p>
          </div>
        ),
      },
      {
        id: 'dates',
        header: t('admin.promotions.columns.dates'),
        cell: (row) => (
          <span className="text-xs tabular-nums text-primary-text/70">
            {new Date(row.startDate).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })}
            <span className="text-primary-text/40"> → </span>
            {new Date(row.endDate).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })}
          </span>
        ),
      },
      {
        id: 'status',
        header: t('admin.promotions.columns.status'),
        cell: (row) => {
          const phase = promotionPhase(row)
          return (
            <div className="flex flex-wrap items-center gap-1.5">
              <StatusBadge tone={PHASE_TONE[phase]} className="px-2 py-0.5">
                {t(`admin.promotions.phase.${phase}`)}
              </StatusBadge>
              <AdminCan tab="promotions" action="update" fallback={<TopBarChip shown={inTopBar.has(row._id)} />}>
                <TopBarChip shown={inTopBar.has(row._id)} onToggle={() => void toggleBanner(row)} />
              </AdminCan>
              {inTopBar.has(row._id) && phase !== 'live' && phase !== 'ended' ? (
                <p className="basis-full text-[11px] text-primary-text/55">
                  {t(`admin.promotions.bannerWaits.${phase}`)}
                </p>
              ) : null}
            </div>
          )
        },
      },
      {
        id: 'actions',
        header: t('admin.promotions.columns.actions'),
        headerClassName: 'text-end',
        className: 'text-end',
        cell: (row) => (
          <div className="inline-flex items-center gap-1">
            <AdminCan tab="promotions" action="update">
              <button
                type="button"
                onClick={() => void toggleActive(row)}
                className={cn('rounded-lg px-2 py-1 text-xs text-primary-text/70 hover:bg-primary-text/10', focusRingClasses)}
              >
                {row.isActive === false ? t('admin.promotions.resume') : t('admin.promotions.pause')}
              </button>
              <button
                type="button"
                onClick={() => openEdit(row)}
                aria-label={t('admin.promotions.edit')}
                className={cn('rounded-lg p-2 text-primary-text/70 hover:bg-primary-text/10', focusRingClasses)}
              >
                <Pencil size={14} aria-hidden />
              </button>
            </AdminCan>
            <AdminCan tab="promotions" action="delete">
              <button
                type="button"
                onClick={() => setDeleteTarget(row)}
                aria-label={t('admin.promotions.delete')}
                className={cn('rounded-lg p-2 text-support-error hover:bg-[rgba(255,100,103,0.12)]', focusRingClasses)}
              >
                <Trash2 size={14} aria-hidden />
              </button>
            </AdminCan>
          </div>
        ),
      },
    ],
    // toggleActive / toggleBanner are plain functions over stable setters + reload.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [inTopBar, isAr, locale, openEdit, ruleLabel, t],
  )

  return (
    <>
      <AdminPageHeader
        title={t('admin.promotions.title')}
        subtitle={t('admin.promotions.subtitle')}
        actions={
          <AdminCan tab="promotions" action="create">
            <AdminButton type="button" variant="primary" onClick={openCreate}>
              <Plus size={16} aria-hidden />
              {t('admin.promotions.create')}
            </AdminButton>
          </AdminCan>
        }
      />

      <DataTable
        aria-label={t('admin.promotions.title')}
        columns={columns}
        rows={promotions}
        getRowId={(row) => row._id}
        loading={loading}
        emptyTitle={error ?? t('admin.promotions.emptyTitle')}
        emptyDescription={error ? undefined : t('admin.promotions.emptyDescription')}
        emptyAction={
          error ? (
            <AdminButton type="button" variant="secondary" onClick={reload}>
              {t('admin.promotions.retry')}
            </AdminButton>
          ) : undefined
        }
      />

      <Drawer
        open={editing !== null}
        title={editing === 'new' ? t('admin.promotions.create') : t('admin.promotions.edit')}
        description={ruleLabel({
          type: form.type,
          buyQuantity: Number(form.buyQuantity) || 0,
          freeQuantity: Number(form.freeQuantity) || 0,
          minSubtotal: Number(form.minSubtotal) || 0,
          discountPercent: Number(form.discountPercent) || 0,
          scope: form.scope,
          products: form.products,
          categories: form.categories,
        })}
        onClose={() => !saving && setEditing(null)}
        width="settings"
        footer={
          <div className="flex gap-3">
            <AdminButton type="button" variant="secondary" className="flex-1" onClick={() => setEditing(null)} disabled={saving}>
              {t('admin.promotions.cancel')}
            </AdminButton>
            <AdminButton type="submit" form="promotion-form" variant="primary" className="flex-1" disabled={saving}>
              {saving ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null}
              {t('admin.promotions.save')}
            </AdminButton>
          </div>
        }
      >
        <form id="promotion-form" className="flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
          <div>
            <span className={labelClass}>{t('admin.promotions.form.type')}</span>
            <div className="mt-2 grid grid-cols-2 gap-2" role="radiogroup">
              {PROMOTION_TYPES.map((type) => {
                const Icon = TYPE_ICON[type]
                const on = form.type === type
                return (
                  <button
                    key={type}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setForm((prev) => ({ ...prev, type, ...(type === 'buyXGetY' ? { freeQuantity: '1' } : {}) }))}
                    className={cn(
                      'flex items-start gap-2.5 rounded-xl border px-3 py-3 text-start text-sm transition-colors',
                      focusRingClasses,
                      on
                        ? 'border-[rgb(163_148_255_/_0.5)] bg-[rgb(163_148_255_/_0.12)] text-primary-text'
                        : 'border-primary-text/10 bg-card text-primary-text/60 hover:text-primary-text',
                    )}
                  >
                    <span className={cn('grid size-8 shrink-0 place-items-center rounded-lg', on ? 'bg-accent text-white' : 'bg-primary-text/[0.07]')}>
                      <Icon size={16} aria-hidden />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-semibold">{t(`admin.promotions.types.${type}`)}</span>
                      <span className="mt-0.5 block text-xs text-primary-text/50">{t(`admin.promotions.types.${type}Hint`)}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className={labelClass}>{t('admin.promotions.form.nameAr')}</span>
              <input
                dir="rtl"
                className={cn(fieldClass, 'mt-2')}
                value={form.nameAr}
                onChange={(event) => setForm((prev) => ({ ...prev, nameAr: event.target.value }))}
                placeholder="اشتري ٢ واحصل على الثالث مجاناً"
              />
            </label>
            <label className="block">
              <span className={labelClass}>{t('admin.promotions.form.nameEn')}</span>
              <input
                dir="ltr"
                className={cn(fieldClass, 'mt-2')}
                value={form.nameEn}
                onChange={(event) => setForm((prev) => ({ ...prev, nameEn: event.target.value }))}
                placeholder="Buy 2, get the 3rd free"
              />
            </label>
          </div>

          {hasQuantities(form.type) ? (
            <div className={cn('grid gap-3', form.type === 'bundleDiscount' ? 'grid-cols-3' : 'grid-cols-2')}>
              <label className="block">
                <span className={labelClass}>{t('admin.promotions.form.buyQuantity')}</span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  className={cn(fieldClass, 'mt-2')}
                  value={form.buyQuantity}
                  onChange={(event) => setForm((prev) => ({ ...prev, buyQuantity: event.target.value }))}
                  
                />
              </label>
              <label className="block">
                <span className={labelClass}>{t(form.type === 'bundleDiscount' ? 'admin.promotions.form.discountedQuantity' : 'admin.promotions.form.freeQuantity')}</span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  className={cn(fieldClass, 'mt-2')}
                  value={form.freeQuantity}
                  onChange={(event) => setForm((prev) => ({ ...prev, freeQuantity: event.target.value }))}
                  
                />
              </label>
              {form.type === 'bundleDiscount' ? (
                <label className="block">
                <span className={labelClass}>{t('admin.promotions.form.discountPercent')}</span>
                <input
                  type="number"
                  min={1}
                  max={100}
                  className={cn(fieldClass, 'mt-2')}
                  value={form.discountPercent}
                  onChange={(event) => setForm((prev) => ({ ...prev, discountPercent: event.target.value }))}
                  
                />
              </label>
              ) : null}
              <p className={cn('text-xs text-primary-text/45', form.type === 'bundleDiscount' ? 'col-span-3' : 'col-span-2')}>
                {t(form.type === 'bundleDiscount' ? 'admin.promotions.form.bundleHelp' : 'admin.promotions.form.buyXGetYHelp')}
              </p>
            </div>
          ) : form.type === 'percentOff' ? (
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className={labelClass}>{t('admin.promotions.form.discountPercent')}</span>
                <input
                  type="number"
                  min={1}
                  max={100}
                  className={cn(fieldClass, 'mt-2')}
                  value={form.discountPercent}
                  onChange={(event) => setForm((prev) => ({ ...prev, discountPercent: event.target.value }))}
                  
                />
              </label>
              <label className="block">
                <span className={labelClass}>{t('admin.promotions.form.minSubtotalOptional')}</span>
                <input
                  type="number"
                  min={0}
                  
                  className={cn(fieldClass, 'mt-2')}
                  value={form.minSubtotal}
                  onChange={(event) => setForm((prev) => ({ ...prev, minSubtotal: event.target.value }))}
                  placeholder={t('admin.promotions.form.noMinimum')}
                />
              </label>
              <p className="col-span-2 text-xs text-primary-text/45">{t('admin.promotions.form.percentOffHelp')}</p>
            </div>
          ) : (
            <label className="block">
                <span className={labelClass}>{t('admin.promotions.form.minSubtotal')}</span>
                <input
                  type="number"
                  min={0}
                  
                  className={cn(fieldClass, 'mt-2')}
                  value={form.minSubtotal}
                  onChange={(event) => setForm((prev) => ({ ...prev, minSubtotal: event.target.value }))}
                  step="1"
                />
              </label>
          )}

          {form.type !== 'freeShipping' ? (
            <div>
              <span className={labelClass}>{t('admin.promotions.form.scope')}</span>
              <div className="mt-2 inline-flex flex-wrap gap-1 rounded-xl border border-primary-text/10 bg-card p-1" role="radiogroup">
                {(['all', 'products', 'categories'] as const).map((scope) => (
                  <button
                    key={scope}
                    type="button"
                    role="radio"
                    aria-checked={form.scope === scope}
                    onClick={() => setForm((prev) => ({ ...prev, scope }))}
                    className={cn(
                      'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                      form.scope === scope ? 'bg-accent text-white' : 'text-primary-text/60 hover:text-primary-text',
                      focusRingClasses,
                    )}
                  >
                    {t(`admin.promotions.form.scopes.${scope}`)}
                  </button>
                ))}
              </div>
              {form.scope === 'products' ? (
                <div className="mt-3">
                  <MultiPicker
                    options={catalog.products}
                    loading={catalog.loading}
                    value={form.products}
                    onChange={(products) => setForm((prev) => ({ ...prev, products }))}
                    placeholder={t('admin.promotions.form.searchProducts')}
                  />
                </div>
              ) : form.scope === 'categories' ? (
                <div className="mt-3">
                  <MultiPicker
                    options={catalog.categories}
                    loading={catalog.loading}
                    value={form.categories}
                    onChange={(categories) => setForm((prev) => ({ ...prev, categories }))}
                    placeholder={t('admin.promotions.form.searchCategories')}
                  />
                </div>
              ) : null}
              {form.type === 'percentOff' ? (
                <p className="mt-2 text-xs text-primary-text/45">{t('admin.promotions.form.skipOffers')}</p>
              ) : null}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className={labelClass}>{t('admin.promotions.form.startDate')}</span>
              <input
                type="datetime-local"
                className={cn(fieldClass, 'mt-2 [color-scheme:dark]')}
                value={form.startDate}
                onChange={(event) => setForm((prev) => ({ ...prev, startDate: event.target.value }))}
              />
            </label>
            <label className="block">
              <span className={labelClass}>{t('admin.promotions.form.endDate')}</span>
              <input
                type="datetime-local"
                className={cn(fieldClass, 'mt-2 [color-scheme:dark]')}
                value={form.endDate}
                onChange={(event) => setForm((prev) => ({ ...prev, endDate: event.target.value }))}
              />
            </label>
          </div>

          <label className="flex items-center gap-3 text-sm text-primary-text/80">
            <input
              type="checkbox"
              className="size-4 accent-accent"
              checked={form.isActive}
              onChange={(event) => setForm((prev) => ({ ...prev, isActive: event.target.checked }))}
            />
            {t('admin.promotions.form.isActive')}
          </label>

          <AdminCan tab="promotions" action="update">
            <TopBarSwitchRow checked={form.showBanner} onChange={(v) => setForm((prev) => ({ ...prev, showBanner: v }))} />
          </AdminCan>

          {formError ? (
            <p className="rounded-xl border border-support-error/30 bg-support-error/10 px-4 py-3 text-sm text-support-error" role="alert">
              {formError}
            </p>
          ) : null}
        </form>
      </Drawer>

      <Dialog
        open={deleteTarget !== null}
        title={t('admin.promotions.deleteTitle')}
        description={deleteTarget ? (isAr ? deleteTarget.nameAr : deleteTarget.nameEn) : undefined}
        onClose={() => !deleting && setDeleteTarget(null)}
        size="sm"
        footer={
          <div className="flex justify-end gap-3">
            <AdminButton type="button" variant="secondary" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              {t('admin.promotions.cancel')}
            </AdminButton>
            <AdminButton
              type="button"
              variant="primary"
              className="bg-support-error hover:bg-support-error/90"
              onClick={() => void confirmDelete()}
              disabled={deleting}
            >
              {t('admin.promotions.delete')}
            </AdminButton>
          </div>
        }
      >
        <p className="text-sm text-primary-text/70">{t('admin.promotions.deleteWarning')}</p>
      </Dialog>
    </>
  )
}
