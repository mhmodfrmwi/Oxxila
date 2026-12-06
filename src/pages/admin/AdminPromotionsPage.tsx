// src/pages/admin/AdminPromotionsPage.tsx
import { Eye, EyeOff, Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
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
import type { ApiPromotion, PromotionPayload, PromotionType } from '../../types/promotions'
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

/** "In the top bar" on/off switch: shows the current state, flips it when clicked. */
function BannerChip({ shown, onToggle }: { shown: boolean; onToggle?: () => void }) {
  const { t } = useTranslation()
  const Icon = shown ? Eye : EyeOff
  const content = (
    <>
      <Icon size={12} aria-hidden />
      {shown ? t('admin.promotions.bannerShown') : t('admin.promotions.bannerHidden')}
      {onToggle ? (
        <span
          aria-hidden
          className={cn(
            'relative ms-1 inline-block h-3.5 w-6 rounded-full transition-colors',
            shown ? 'bg-accent' : 'bg-primary-text/25',
          )}
        >
          <span
            className={cn(
              'absolute top-0.5 size-2.5 rounded-full bg-white transition-all',
              shown ? 'end-0.5' : 'start-0.5',
            )}
          />
        </span>
      ) : null}
    </>
  )
  const chipClass = cn(
    'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px]',
    shown ? 'bg-accent/12 text-accent' : 'bg-primary-text/[0.06] text-primary-text/60',
  )
  if (!onToggle) return <span className={chipClass}>{content}</span>
  return (
    <button
      type="button"
      role="switch"
      aria-checked={shown}
      onClick={onToggle}
      title={shown ? t('admin.promotions.hideBanner') : t('admin.promotions.showBanner')}
      className={cn(chipClass, 'hover:brightness-110', focusRingClasses)}
    >
      {content}
    </button>
  )
}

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
  startDate: string
  endDate: string
  isActive: boolean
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
    startDate: toLocalInput(start),
    endDate: toLocalInput(end),
    isActive: true,
    showBanner: true,
  }
}

function formFromPromotion(promo: ApiPromotion): FormState {
  return {
    type: promo.type,
    nameEn: promo.nameEn,
    nameAr: promo.nameAr,
    buyQuantity: String(promo.buyQuantity ?? 2),
    freeQuantity: String(promo.freeQuantity ?? 1),
    minSubtotal: String(promo.minSubtotal ?? 500),
    startDate: toLocalInput(promo.startDate),
    endDate: toLocalInput(promo.endDate),
    isActive: promo.isActive !== false,
    showBanner: promo.showBanner !== false,
  }
}

function toPayload(form: FormState): PromotionPayload {
  return {
    type: form.type,
    nameEn: form.nameEn.trim(),
    nameAr: form.nameAr.trim(),
    buyQuantity: form.type === 'buyXGetY' ? Number(form.buyQuantity) : null,
    freeQuantity: form.type === 'buyXGetY' ? Number(form.freeQuantity) : null,
    minSubtotal: form.type === 'freeShipping' ? Number(form.minSubtotal) : null,
    startDate: new Date(form.startDate).toISOString(),
    endDate: new Date(form.endDate).toISOString(),
    isActive: form.isActive,
    showBanner: form.showBanner,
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

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    getAdminPromotions({ signal: controller.signal })
      .then((response) => {
        setPromotions(response.data ?? [])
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

  const openEdit = useCallback((promo: ApiPromotion) => {
    setForm(formFromPromotion(promo))
    setFormError(null)
    setEditing(promo)
  }, [])

  const ruleLabel = useCallback(
    (promo: Pick<ApiPromotion, 'type' | 'buyQuantity' | 'freeQuantity' | 'minSubtotal'>) =>
      promo.type === 'buyXGetY'
        ? t('admin.promotions.rule.buyXGetY', { buy: promo.buyQuantity, free: promo.freeQuantity })
        : t('admin.promotions.rule.freeShipping', {
            amount: formatCartPrice(promo.minSubtotal ?? 0, locale),
          }),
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
    setSaving(true)
    setFormError(null)
    try {
      const payload = toPayload(form)
      if (editing === 'new') await createAdminPromotion(payload)
      else if (editing) await updateAdminPromotion(editing._id, payload)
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
      await updateAdminPromotion(promo._id, { showBanner: promo.showBanner === false })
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
              <AdminCan
                tab="promotions"
                action="update"
                fallback={<BannerChip shown={row.showBanner !== false} />}
              >
                <BannerChip shown={row.showBanner !== false} onToggle={() => void toggleBanner(row)} />
              </AdminCan>
              {row.showBanner !== false && phase !== 'live' && phase !== 'ended' ? (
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
    [isAr, locale, openEdit, ruleLabel, t],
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
              {(['buyXGetY', 'freeShipping'] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  role="radio"
                  aria-checked={form.type === type}
                  onClick={() => setForm((prev) => ({ ...prev, type }))}
                  className={cn(
                    'rounded-xl border px-3 py-3 text-start text-sm transition-colors',
                    focusRingClasses,
                    form.type === type
                      ? 'border-[rgb(163_148_255_/_0.5)] bg-[rgb(163_148_255_/_0.12)] text-primary-text'
                      : 'border-primary-text/10 bg-card text-primary-text/60 hover:text-primary-text',
                  )}
                >
                  <span className="block font-semibold">{t(`admin.promotions.types.${type}`)}</span>
                  <span className="mt-0.5 block text-xs text-primary-text/50">{t(`admin.promotions.types.${type}Hint`)}</span>
                </button>
              ))}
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

          {form.type === 'buyXGetY' ? (
            <div className="grid grid-cols-2 gap-3">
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
                <span className={labelClass}>{t('admin.promotions.form.freeQuantity')}</span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  className={cn(fieldClass, 'mt-2')}
                  value={form.freeQuantity}
                  onChange={(event) => setForm((prev) => ({ ...prev, freeQuantity: event.target.value }))}
                />
              </label>
              <p className="col-span-2 text-xs text-primary-text/45">{t('admin.promotions.form.buyXGetYHelp')}</p>
            </div>
          ) : (
            <label className="block">
              <span className={labelClass}>{t('admin.promotions.form.minSubtotal')}</span>
              <input
                type="number"
                min={0}
                step="1"
                className={cn(fieldClass, 'mt-2')}
                value={form.minSubtotal}
                onChange={(event) => setForm((prev) => ({ ...prev, minSubtotal: event.target.value }))}
              />
            </label>
          )}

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

          <label className="flex items-start gap-3 text-sm text-primary-text/80">
            <input
              type="checkbox"
              className="mt-0.5 size-4 accent-accent"
              checked={form.showBanner}
              onChange={(event) => setForm((prev) => ({ ...prev, showBanner: event.target.checked }))}
            />
            <span>
              {t('admin.promotions.form.showBanner')}
              <span className="block text-xs text-primary-text/50">{t('admin.promotions.form.showBannerHint')}</span>
            </span>
          </label>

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
