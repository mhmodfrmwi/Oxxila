// src/pages/admin/AdminTopBarPage.tsx
//
// Marketing → Top bar: the strip above the store's navbar. A live preview on top, the bar's
// settings, and its slides (manual messages or linked offers / coupons / signup gift).
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Gift,
  Layers,
  Megaphone,
  Pencil,
  Percent,
  Plus,
  Sparkles,
  Tag,
  TicketPercent,
  Trash2,
  Truck,
  type LucideIcon,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getAdminCoupons } from '../../api/admin/coupons'
import { getAdminOffers } from '../../api/admin/offers'
import { getAdminPromotions } from '../../api/promotions'
import {
  deleteTopBarSlide,
  getAdminTopBar,
  reorderTopBarSlides,
  updateTopBarSettings,
  updateTopBarSlide,
} from '../../api/topBar'
import { AdminCan } from '../../components/admin/AdminCan'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import type { PickerOption } from '../../components/admin/promotions/MultiPicker'
import { useCatalogOptions } from '../../hooks/useCatalogOptions'
import { TopBarPreview } from '../../components/admin/top-bar/TopBarPreview'
import { TopBarSlideDrawer } from '../../components/admin/top-bar/TopBarSlideDrawer'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { Dialog } from '../../components/admin/ui/Dialog'
import { GlassCard } from '../../components/admin/ui/GlassCard'
import { StatusBadge, type StatusBadgeTone } from '../../components/admin/ui/StatusBadge'
import { focusRingClasses } from '../../components/ui/interactionStyles'
import { useToast } from '../../context/ToastContext'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { useSignupPerks } from '../../hooks/useSignupPerks'
import { ApiError } from '../../lib/api'
import { cn } from '../../lib/cn'
import type { ApiAdminCoupon } from '../../types/adminCoupons'
import type { ApiAdminOffer } from '../../types/adminOffers'
import type { ApiPromotion } from '../../types/promotions'
import type { TopBarSettings, TopBarSlideAdmin, TopBarSlideView, TopBarSource, TopBarStatus } from '../../types/topBar'
import { TOP_BAR_THEME_STYLES, topBarText } from '../../utils/topBar'
import { draftView, emptySlideForm, formFromSlide, type SlideForm } from '../../utils/topBarAdmin'

const STATUS_TONE: Record<TopBarStatus, StatusBadgeTone> = {
  live: 'success',
  scheduled: 'info',
  ended: 'neutral',
  hidden: 'neutral',
  sourceOff: 'warning',
  missing: 'danger',
}

const SOURCE_ICON: Record<TopBarSource, LucideIcon> = {
  manual: Megaphone,
  promotion: Percent,
  offer: Tag,
  coupon: TicketPercent,
  signup: Sparkles,
}
const PROMO_ICON: Record<string, LucideIcon> = { percentOff: Percent, bundleDiscount: Layers, buyXGetY: Gift, freeShipping: Truck }

const ROTATE_OPTIONS = [4, 6, 8, 10, 15]

function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50', checked ? 'bg-accent' : 'bg-primary-text/25', focusRingClasses)}
    >
      <span className={cn('absolute top-1 size-4 rounded-full bg-white shadow transition-all', checked ? 'end-1' : 'start-1')} />
    </button>
  )
}

export function AdminTopBarPage() {
  const { t, i18n } = useTranslation()
  const isAr = i18n.language.startsWith('ar')
  const toast = useToast()
  const { can } = useAdminPermissions()
  const canEdit = can('promotions', 'update')
  const { points: signupPoints } = useSignupPerks()

  const [settings, setSettings] = useState<TopBarSettings>({ enabled: true, rotateSeconds: 6, dismissible: true })
  const [slides, setSlides] = useState<TopBarSlideAdmin[]>([])
  const [loading, setLoading] = useState(true)
  const [reloadToken, setReloadToken] = useState(0)
  const [promotions, setPromotions] = useState<ApiPromotion[]>([])
  const [offers, setOffers] = useState<ApiAdminOffer[]>([])
  const [coupons, setCoupons] = useState<ApiAdminCoupon[]>([])
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState<TopBarSlideAdmin | null>(null)
  const [form, setFormState] = useState<SlideForm>(() => emptySlideForm('manual'))
  const [deleteTarget, setDeleteTarget] = useState<TopBarSlideAdmin | null>(null)
  const catalog = useCatalogOptions(drawerOpen, isAr)
  const reload = useCallback(() => setReloadToken((n) => n + 1), [])

  useEffect(() => {
    const controller = new AbortController()
    getAdminTopBar({ signal: controller.signal })
      .then((r) => {
        if (!r.data) return
        setSettings(r.data.settings)
        setSlides(r.data.slides)
      })
      .catch((err) => {
        if (!controller.signal.aborted) toast.error(t('admin.topBar.loadFailed'), err instanceof ApiError ? err.message : undefined)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [reloadToken, t, toast])

  // Sources to link (loaded once; they also feed the draft preview).
  useEffect(() => {
    const controller = new AbortController()
    void Promise.all([
      getAdminPromotions({ signal: controller.signal }).then((r) => setPromotions(r.data ?? [])),
      getAdminOffers({ page: 1, limit: 100, sort: '-endDate' }, { signal: controller.signal }).then((r) => setOffers(r.data ?? [])),
      getAdminCoupons({ page: 1, limit: 100 }, { signal: controller.signal }).then((r) =>
        setCoupons((r.data ?? []).filter((c) => !c.source || c.source === 'admin')),
      ),
    ]).catch(() => undefined)
    return () => controller.abort()
  }, [])

  const sources = useMemo(() => ({ promotions, offers, coupons, signupPoints }), [promotions, offers, coupons, signupPoints])
  const setForm = useCallback((updater: (prev: SlideForm) => SlideForm) => setFormState(updater), [])

  const [now] = useState(() => Date.now())
  const refOptions = useMemo<PickerOption[]>(() => {
    const ended = (end?: string | null) => Boolean(end && new Date(end).getTime() <= now)
    if (form.source === 'promotion')
      return promotions
        .filter((p) => !ended(p.endDate))
        .map((p) => ({ id: p._id, label: isAr ? p.nameAr : p.nameEn, hint: p.isActive === false ? t('admin.topBar.paused') : undefined }))
    if (form.source === 'offer')
      return offers
        .filter((o) => !ended(o.endDate))
        .map((o) => {
          const product = typeof o.product === 'object' ? o.product : null
          return {
            id: o._id,
            label: product?.name ?? '—',
            hint: o.discountPercent != null ? `${o.discountPercent}%` : `${o.discountAmount ?? 0}`,
            image: product?.images?.[0],
          }
        })
    if (form.source === 'coupon')
      return coupons
        .filter((c) => c.isActive !== false && !ended(c.expiresAt))
        .map((c) => ({ id: c._id, label: c.code, hint: c.discountType === 'percentage' ? `${c.discountValue}%` : c.discountType === 'freeShipping' ? t('admin.topBar.freeShipping') : `${c.discountValue}` }))
    return []
  }, [coupons, form.source, isAr, now, offers, promotions, t])

  // Preview: live slides, with the slide being edited swapped for its unsaved draft.
  const previewSlides = useMemo(() => {
    const live = slides.filter((s) => s.status === 'live' && (!editing || s._id !== editing._id))
    if (!drawerOpen) return live
    const draft = draftView(form, sources, editing?._id ?? 'draft')
    if (!form.isActive) return live
    const at = editing ? slides.findIndex((s) => s._id === editing._id) : slides.length
    const list: TopBarSlideView[] = [...live]
    list.splice(Math.min(at, list.length), 0, draft)
    return list
  }, [drawerOpen, editing, form, slides, sources])

  function openNew(source: TopBarSource) {
    setEditing(null)
    setFormState(emptySlideForm(source))
    setDrawerOpen(true)
  }
  function openEdit(slide: TopBarSlideAdmin) {
    setEditing(slide)
    setFormState(formFromSlide(slide))
    setDrawerOpen(true)
  }

  async function saveSettings(patch: Partial<TopBarSettings>) {
    const prev = settings
    setSettings({ ...settings, ...patch })
    try {
      const r = await updateTopBarSettings(patch)
      if (r.data) setSettings(r.data)
    } catch (err) {
      setSettings(prev)
      toast.error(t('admin.topBar.saveFailed'), err instanceof ApiError ? err.message : undefined)
    }
  }

  async function move(index: number, step: number) {
    const next = [...slides]
    const [item] = next.splice(index, 1)
    next.splice(index + step, 0, item!)
    setSlides(next)
    try {
      await reorderTopBarSlides(next.map((s) => s._id))
    } catch {
      toast.error(t('admin.topBar.saveFailed'))
      reload()
    }
  }

  async function toggleSlide(slide: TopBarSlideAdmin) {
    try {
      await updateTopBarSlide(slide._id, { isActive: !slide.isActive })
      reload()
    } catch (err) {
      toast.error(t('admin.topBar.saveFailed'), err instanceof ApiError ? err.message : undefined)
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    try {
      await deleteTopBarSlide(deleteTarget._id)
      toast.success(t('admin.topBar.deleted'))
      setDeleteTarget(null)
      reload()
    } catch (err) {
      toast.error(t('admin.topBar.saveFailed'), err instanceof ApiError ? err.message : undefined)
    }
  }

  const liveCount = slides.filter((s) => s.status === 'live').length

  return (
    <>
      <AdminPageHeader title={t('admin.topBar.title')} subtitle={t('admin.topBar.subtitle')} />
      <div className="flex flex-col gap-[var(--admin-content-gap-tight)]">
        <GlassCard strong className="flex flex-col gap-4 rounded-[var(--admin-radius-2xl)]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-primary-text">
                <Eye size={17} className="text-accent" aria-hidden />
                {t('admin.topBar.preview.title')}
              </h2>
              <p className="text-xs text-primary-text/55">
                {drawerOpen ? t('admin.topBar.preview.editing') : t('admin.topBar.preview.subtitle', { count: liveCount })}
              </p>
            </div>
          </div>
          <TopBarPreview slides={previewSlides} settings={settings} />
        </GlassCard>

        <div className="grid gap-[var(--admin-content-gap-tight)] xl:grid-cols-[minmax(0,1fr)_20rem]">
          <GlassCard strong className="flex flex-col gap-3 rounded-[var(--admin-radius-2xl)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-primary-text">{t('admin.topBar.slides')}</h2>
                <p className="text-xs text-primary-text/55">{t('admin.topBar.slidesHint')}</p>
              </div>
            </div>

            <AdminCan tab="promotions" action="create">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {(['manual', 'promotion', 'offer', 'coupon', 'signup'] as const).map((source) => {
                  const Icon = SOURCE_ICON[source]
                  const taken = source === 'signup' && slides.some((s) => s.source === 'signup')
                  return (
                    <button
                      key={source}
                      type="button"
                      disabled={taken}
                      onClick={() => openNew(source)}
                      className={cn(
                        'flex flex-col items-start gap-1.5 rounded-2xl border border-dashed border-primary-text/15 p-3 text-start transition-colors hover:border-accent/50 hover:bg-accent/[0.06] disabled:cursor-not-allowed disabled:opacity-45',
                        focusRingClasses,
                      )}
                    >
                      <span className="flex items-center gap-1.5 text-accent">
                        <Plus size={13} aria-hidden />
                        <Icon size={16} aria-hidden />
                      </span>
                      <span className="text-sm font-semibold text-primary-text">{t(`admin.topBar.sources.${source}`)}</span>
                      <span className="text-[11px] leading-snug text-primary-text/50">{t(`admin.topBar.sources.${source}Hint`)}</span>
                    </button>
                  )
                })}
              </div>
            </AdminCan>

            {loading ? (
              <div className="grid gap-2">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-16 animate-pulse rounded-2xl bg-primary-text/[0.05]" />
                ))}
              </div>
            ) : slides.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-primary-text/15 p-6 text-center text-sm text-primary-text/55">{t('admin.topBar.empty')}</p>
            ) : (
              <ol className="flex flex-col gap-2">
                {slides.map((slide, index) => {
                  const text = topBarText(slide, t, i18n.language)
                  const Icon =
                    slide.source === 'promotion' && slide.data && 'type' in slide.data
                      ? PROMO_ICON[slide.data.type] ?? Percent
                      : SOURCE_ICON[slide.source]
                  return (
                    <li
                      key={slide._id}
                      className={cn(
                        'flex flex-wrap items-center gap-3 rounded-2xl border border-primary-text/10 bg-card p-3 sm:flex-nowrap',
                        slide.status !== 'live' && 'opacity-80',
                      )}
                    >
                      {canEdit ? (
                        <div className="flex flex-col">
                          <button type="button" disabled={index === 0} onClick={() => void move(index, -1)} aria-label={t('admin.topBar.moveUp')} className={cn('rounded p-0.5 text-primary-text/50 hover:text-primary-text disabled:opacity-25', focusRingClasses)}>
                            <ArrowUp size={14} aria-hidden />
                          </button>
                          <button type="button" disabled={index === slides.length - 1} onClick={() => void move(index, 1)} aria-label={t('admin.topBar.moveDown')} className={cn('rounded p-0.5 text-primary-text/50 hover:text-primary-text disabled:opacity-25', focusRingClasses)}>
                            <ArrowDown size={14} aria-hidden />
                          </button>
                        </div>
                      ) : null}
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl text-white" style={{ background: TOP_BAR_THEME_STYLES.violet.bg }}>
                        <Icon size={17} aria-hidden />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-primary-text">{text.title || '—'}</p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-primary-text/55">
                          <span>{t(`admin.topBar.sources.${slide.source}`)}</span>
                          {text.code ? <span className="rounded bg-primary-text/[0.07] px-1.5 font-mono" dir="ltr">{text.code}</span> : null}
                          {slide.audience !== 'all' ? <span>· {t(`admin.topBar.audiences.${slide.audience}`)}</span> : null}
                          {slide.endsAt ? (
                            <span>· {t('admin.topBar.endsOn', { date: new Date(slide.endsAt).toLocaleString(i18n.language, { dateStyle: 'medium', timeStyle: 'short' }) })}</span>
                          ) : null}
                        </p>
                      </div>
                      <StatusBadge tone={STATUS_TONE[slide.status]} className="px-2 py-0.5">
                        {t(`admin.topBar.status.${slide.status}`)}
                      </StatusBadge>
                      <div className="flex items-center gap-1">
                        <AdminCan tab="promotions" action="update">
                          <button
                            type="button"
                            onClick={() => void toggleSlide(slide)}
                            aria-label={slide.isActive ? t('admin.topBar.hide') : t('admin.topBar.show')}
                            title={slide.isActive ? t('admin.topBar.hide') : t('admin.topBar.show')}
                            className={cn('rounded-lg p-2 text-primary-text/70 hover:bg-primary-text/10', focusRingClasses)}
                          >
                            {slide.isActive ? <Eye size={15} aria-hidden /> : <EyeOff size={15} aria-hidden />}
                          </button>
                          <button type="button" onClick={() => openEdit(slide)} aria-label={t('admin.topBar.edit')} className={cn('rounded-lg p-2 text-primary-text/70 hover:bg-primary-text/10', focusRingClasses)}>
                            <Pencil size={15} aria-hidden />
                          </button>
                        </AdminCan>
                        <AdminCan tab="promotions" action="delete">
                          <button type="button" onClick={() => setDeleteTarget(slide)} aria-label={t('admin.topBar.delete')} className={cn('rounded-lg p-2 text-support-error hover:bg-support-error/10', focusRingClasses)}>
                            <Trash2 size={15} aria-hidden />
                          </button>
                        </AdminCan>
                      </div>
                    </li>
                  )
                })}
              </ol>
            )}
          </GlassCard>

          <GlassCard strong className="flex h-fit flex-col gap-4 rounded-[var(--admin-radius-2xl)]">
            <h2 className="text-base font-bold text-primary-text">{t('admin.topBar.settings.title')}</h2>
            <div className="flex items-start justify-between gap-3">
              <span>
                <span className="block text-sm font-medium text-primary-text">{t('admin.topBar.settings.enabled')}</span>
                <span className="block text-xs text-primary-text/50">{t('admin.topBar.settings.enabledHint')}</span>
              </span>
              <Switch checked={settings.enabled} disabled={!canEdit} onChange={(v) => void saveSettings({ enabled: v })} label={t('admin.topBar.settings.enabled')} />
            </div>
            <div className="flex items-start justify-between gap-3">
              <span>
                <span className="block text-sm font-medium text-primary-text">{t('admin.topBar.settings.dismissible')}</span>
                <span className="block text-xs text-primary-text/50">{t('admin.topBar.settings.dismissibleHint')}</span>
              </span>
              <Switch checked={settings.dismissible} disabled={!canEdit} onChange={(v) => void saveSettings({ dismissible: v })} label={t('admin.topBar.settings.dismissible')} />
            </div>
            <div>
              <span className="block text-sm font-medium text-primary-text">{t('admin.topBar.settings.rotate')}</span>
              <div className="mt-2 flex flex-wrap gap-1.5" role="radiogroup" aria-label={t('admin.topBar.settings.rotate')}>
                {ROTATE_OPTIONS.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    role="radio"
                    aria-checked={settings.rotateSeconds === sec}
                    disabled={!canEdit}
                    onClick={() => void saveSettings({ rotateSeconds: sec })}
                    className={cn(
                      'rounded-full px-3 py-1 text-xs font-semibold tabular-nums transition-colors',
                      settings.rotateSeconds === sec ? 'bg-accent text-white' : 'border border-primary-text/10 text-primary-text/60 hover:text-primary-text',
                      focusRingClasses,
                    )}
                  >
                    {t('admin.topBar.settings.seconds', { count: sec })}
                  </button>
                ))}
              </div>
            </div>
            <p className="rounded-xl bg-accent/[0.06] px-3 py-2 text-xs text-primary-text/60">{t('admin.topBar.settings.note')}</p>
          </GlassCard>
        </div>
      </div>

      <TopBarSlideDrawer
        open={drawerOpen}
        editing={editing}
        form={form}
        setForm={setForm}
        sources={sources}
        refOptions={refOptions}
        catalog={catalog}
        settings={settings}
        onClose={() => setDrawerOpen(false)}
        onSaved={() => {
          setDrawerOpen(false)
          toast.success(t('admin.topBar.saved'))
          reload()
        }}
      />

      <Dialog
        open={deleteTarget !== null}
        title={t('admin.topBar.deleteTitle')}
        description={deleteTarget ? topBarText(deleteTarget, t, i18n.language).title : undefined}
        onClose={() => setDeleteTarget(null)}
        size="sm"
        footer={
          <div className="flex justify-end gap-3">
            <AdminButton type="button" variant="secondary" onClick={() => setDeleteTarget(null)}>
              {t('admin.topBar.cancel')}
            </AdminButton>
            <AdminButton type="button" variant="danger" onClick={() => void confirmDelete()}>
              {t('admin.topBar.delete')}
            </AdminButton>
          </div>
        }
      >
        <p className="text-sm text-primary-text/70">{t('admin.topBar.deleteWarning')}</p>
      </Dialog>
    </>
  )
}
