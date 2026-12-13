// src/components/admin/top-bar/TopBarSlideDrawer.tsx
//
// Add / edit one top-bar slide, with its own live preview at the top.
import { Loader2 } from 'lucide-react'
import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiError } from '../../../lib/api'
import { cn } from '../../../lib/cn'
import { createTopBarSlide, updateTopBarSlide } from '../../../api/topBar'
import type { TopBarSettings, TopBarSlideAdmin } from '../../../types/topBar'
import { topBarText } from '../../../utils/topBar'
import { draftView, toSlidePayload, type DraftSources, type SlideForm } from '../../../utils/topBarAdmin'
import { focusRingClasses } from '../../ui/interactionStyles'
import { AdminButton } from '../ui/AdminButton'
import { Drawer } from '../ui/Drawer'
import { MultiPicker, type PickerOption } from '../promotions/MultiPicker'
import { TopBarPreview } from './TopBarPreview'

const field = cn(
  'mt-1.5 w-full rounded-xl border border-primary-text/10 bg-card px-3 py-2.5 text-sm text-primary-text',
  'placeholder:text-primary-text/35 focus:outline-none focus:ring-2 focus:ring-accent/40',
)
const label = 'block text-xs font-medium text-primary-text/60'

function Section({ title, children, hint }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-primary-text/10 bg-primary-text/[0.02] p-4">
      <div>
        <h3 className="text-sm font-bold text-primary-text">{title}</h3>
        {hint ? <p className="mt-0.5 text-xs text-primary-text/50">{hint}</p> : null}
      </div>
      {children}
    </section>
  )
}

function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <div role="radiogroup" className="flex flex-wrap gap-1 rounded-xl border border-primary-text/10 bg-card p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'flex-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors',
            value === o.value ? 'bg-accent text-white' : 'text-primary-text/60 hover:text-primary-text',
            focusRingClasses,
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function TopBarSlideDrawer({
  open,
  editing,
  form,
  setForm,
  sources,
  refOptions,
  catalog,
  settings,
  onClose,
  onSaved,
}: {
  open: boolean
  editing: TopBarSlideAdmin | null
  form: SlideForm
  setForm: (updater: (prev: SlideForm) => SlideForm) => void
  sources: DraftSources
  refOptions: PickerOption[]
  catalog: { products: PickerOption[]; categories: PickerOption[]; loading: boolean }
  settings: TopBarSettings
  onClose: () => void
  onSaved: () => void
}) {
  const { t, i18n } = useTranslation()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const set = <K extends keyof SlideForm>(key: K, value: SlideForm[K]) => setForm((prev) => ({ ...prev, [key]: value }))
  const linked = form.source === 'promotion' || form.source === 'offer' || form.source === 'coupon'
  const view = useMemo(() => draftView(form, sources), [form, sources])
  // What the storefront writes when a field is left empty (shown as placeholders).
  const autoAr = useMemo(() => topBarText(view, i18n.getFixedT('ar'), 'ar'), [i18n, view])
  const autoEn = useMemo(() => topBarText(view, i18n.getFixedT('en'), 'en'), [i18n, view])
  const blank = { ...view, titleAr: '', titleEn: '', subtitleAr: '', subtitleEn: '', ctaAr: '', ctaEn: '' }
  const fallbackAr = topBarText(blank, i18n.getFixedT('ar'), 'ar')
  const fallbackEn = topBarText(blank, i18n.getFixedT('en'), 'en')

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (saving) return
    if (linked && !form.ref) return setError(t('admin.topBar.form.pickSource'))
    if (form.source === 'manual' && !form.titleAr.trim() && !form.titleEn.trim()) return setError(t('admin.topBar.form.writeMessage'))
    if (form.linkType === 'url' && form.linkValue && !/^(https?:\/\/|\/)/.test(form.linkValue.trim())) return setError(t('admin.topBar.form.badUrl'))
    if ((form.linkType === 'product' || form.linkType === 'category') && !form.linkValue) return setError(t('admin.topBar.form.pickLink'))
    setSaving(true)
    setError(null)
    try {
      const payload = toSlidePayload(form)
      if (editing) await updateTopBarSlide(editing._id, payload)
      else await createTopBarSlide(payload)
      onSaved()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('admin.topBar.saveFailed'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Drawer
      open={open}
      onClose={() => !saving && onClose()}
      title={editing ? t('admin.topBar.form.editTitle') : t('admin.topBar.form.newTitle')}
      description={t(`admin.topBar.sources.${form.source}Hint`)}
      width="xl"
      footer={
        <div className="flex gap-3">
          <AdminButton type="button" variant="secondary" className="flex-1" onClick={onClose} disabled={saving}>
            {t('admin.topBar.cancel')}
          </AdminButton>
          <AdminButton type="submit" form="top-bar-slide-form" className="flex-1" disabled={saving}>
            {saving ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null}
            {t('admin.topBar.save')}
          </AdminButton>
        </div>
      }
    >
      <form id="top-bar-slide-form" onSubmit={(e) => void submit(e)} className="flex flex-col gap-4" noValidate>
        <div className="sticky -top-6 z-10 -mx-8 -mt-6 border-b border-border-subtle bg-background/95 px-8 pb-3 pt-4 backdrop-blur">
          <span className={cn(label, 'mb-1.5')}>{t('admin.topBar.form.livePreview')}</span>
          <TopBarPreview compact ignoreAudience slides={[view]} settings={{ ...settings, enabled: true, dismissible: settings.dismissible }} pinnedId="draft" />
        </div>

        {linked ? (
          <Section title={t(`admin.topBar.form.pick.${form.source}`)}>
            <MultiPicker single options={refOptions} value={form.ref ? [form.ref] : []} onChange={(v) => set('ref', v[0] ?? '')} />
          </Section>
        ) : null}

        <Section title={t('admin.topBar.form.text')} hint={linked || form.source === 'signup' ? t('admin.topBar.form.autoHint') : undefined}>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={label}>
              {t('admin.topBar.form.titleAr')}
              <input dir="rtl" maxLength={90} className={field} value={form.titleAr} placeholder={fallbackAr.title || autoAr.title} onChange={(e) => set('titleAr', e.target.value)} />
            </label>
            <label className={label}>
              {t('admin.topBar.form.titleEn')}
              <input dir="ltr" maxLength={90} className={field} value={form.titleEn} placeholder={fallbackEn.title || autoEn.title} onChange={(e) => set('titleEn', e.target.value)} />
            </label>
            <label className={label}>
              {t('admin.topBar.form.subtitleAr')}
              <input dir="rtl" maxLength={120} className={field} value={form.subtitleAr} placeholder={fallbackAr.subtitle || t('admin.topBar.form.optional')} onChange={(e) => set('subtitleAr', e.target.value)} />
            </label>
            <label className={label}>
              {t('admin.topBar.form.subtitleEn')}
              <input dir="ltr" maxLength={120} className={field} value={form.subtitleEn} placeholder={fallbackEn.subtitle || t('admin.topBar.form.optional')} onChange={(e) => set('subtitleEn', e.target.value)} />
            </label>
          </div>
        </Section>

        <Section title={t('admin.topBar.form.link')} hint={t('admin.topBar.form.linkHint')}>
          <Segmented
            value={form.linkType}
            onChange={(v) => setForm((prev) => ({ ...prev, linkType: v, linkValue: '' }))}
            options={(['none', 'shop', 'product', 'category', 'url'] as const).map((v) => ({ value: v, label: t(`admin.topBar.linkTypes.${v}`) }))}
          />
          {form.linkType === 'url' ? (
            <input dir="ltr" className={field} value={form.linkValue} placeholder="/shop?sort=-sold  ·  https://…" onChange={(e) => set('linkValue', e.target.value)} />
          ) : form.linkType === 'product' ? (
            <MultiPicker single options={catalog.products} loading={catalog.loading} value={form.linkValue ? [form.linkValue] : []} onChange={(v) => set('linkValue', v[0] ?? '')} />
          ) : form.linkType === 'category' ? (
            <MultiPicker single options={catalog.categories} loading={catalog.loading} value={form.linkValue ? [form.linkValue] : []} onChange={(v) => set('linkValue', v[0] ?? '')} />
          ) : null}
          {form.linkType !== 'none' ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={label}>
                {t('admin.topBar.form.ctaAr')}
                <input dir="rtl" maxLength={30} className={field} value={form.ctaAr} placeholder={fallbackAr.cta || t('admin.topBar.form.ctaPlaceholder')} onChange={(e) => set('ctaAr', e.target.value)} />
              </label>
              <label className={label}>
                {t('admin.topBar.form.ctaEn')}
                <input dir="ltr" maxLength={30} className={field} value={form.ctaEn} placeholder={fallbackEn.cta || 'Shop now'} onChange={(e) => set('ctaEn', e.target.value)} />
              </label>
            </div>
          ) : null}
        </Section>

        <Section title={t('admin.topBar.form.audience')}>
          <div>
            <div>
              <Segmented value={form.audience} onChange={(v) => set('audience', v)} options={(['all', 'guests', 'customers'] as const).map((v) => ({ value: v, label: t(`admin.topBar.audiences.${v}`) }))} />
            </div>
          </div>
        </Section>

        <Section title={t('admin.topBar.form.timing')} hint={linked ? t('admin.topBar.form.timingLinkedHint') : undefined}>
          <label className="flex items-center gap-3 text-sm text-primary-text/80">
            <input type="checkbox" className="size-4 accent-accent" checked={form.countdown} onChange={(e) => set('countdown', e.target.checked)} />
            {t('admin.topBar.form.countdown')}
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={label}>
              {t('admin.topBar.form.startsAt')}
              <input type="datetime-local" className={cn(field, '[color-scheme:dark]')} value={form.startsAt} onChange={(e) => set('startsAt', e.target.value)} />
            </label>
            {form.source === 'manual' ? (
              <label className={label}>
                {t('admin.topBar.form.endsAt')}
                <input type="datetime-local" className={cn(field, '[color-scheme:dark]')} value={form.endsAt} onChange={(e) => set('endsAt', e.target.value)} />
              </label>
            ) : null}
          </div>
          {form.source === 'manual' && form.countdown && !form.endsAt ? (
            <p className="text-xs text-support-warning">{t('admin.topBar.form.countdownNeedsEnd')}</p>
          ) : null}
          <label className="flex items-center gap-3 text-sm text-primary-text/80">
            <input type="checkbox" className="size-4 accent-accent" checked={form.isActive} onChange={(e) => set('isActive', e.target.checked)} />
            {t('admin.topBar.form.isActive')}
          </label>
        </Section>

        {error ? (
          <p className="rounded-xl border border-support-error/30 bg-support-error/10 px-4 py-3 text-sm text-support-error" role="alert">
            {error}
          </p>
        ) : null}
      </form>
    </Drawer>
  )
}
