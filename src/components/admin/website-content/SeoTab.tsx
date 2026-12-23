import { Activity, CheckCircle2, CircleAlert, Search } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getSeoSettings, updateSeoSettings, type ApiSeoSettings, type SeoTextField } from '../../../api/settings'
import { useToast } from '../../../context/ToastContext'
import { useAdminPermissions } from '../../../hooks/useAdminPermissions'
import { useContentSectionForm } from '../../../hooks/useContentSectionForm'
import { cn } from '../../../lib/cn'
import { AdminField } from '../ui/AdminField'
import { adminInputClass } from '../ui/adminInputStyles'
import { AdminSwitch } from '../ui/AdminSwitch'
import { Select } from '../ui/Select'
import { BilingualFields } from './ContentFields'
import { ContentFormSection, ContentSectionLayout } from './ContentSectionLayout'

const EMPTY: ApiSeoSettings = {
  shareImage: '',
  pages: [],
  tracking: { metaPixelEnabled: true, metaPixelId: '', metaTestEventCode: '', ga4Id: '', gtmId: '', googleVerification: '', capiConnected: false },
}
const TRACKING_FIELDS = [
  ['metaPixelId', 'pixelId', null],
  ['metaTestEventCode', 'testCode', 'testCodeHelp'],
  ['ga4Id', 'ga4', null],
  ['gtmId', 'gtm', null],
  ['googleVerification', 'verification', 'verificationHelp'],
] as const

/** Website Content → SEO and tracking: search texts of the fixed pages, and the ids of Meta and Google. */
export function SeoTab() {
  const { t } = useTranslation()
  const toast = useToast()
  const { can } = useAdminPermissions()
  const canEdit = can('websiteContent', 'update')
  const [pageKey, setPageKey] = useState('home')

  const form = useContentSectionForm<ApiSeoSettings>({
    initial: EMPTY,
    load: async () => (await getSeoSettings()).data ?? EMPTY,
    save: async ({ shareImage, pages, tracking }) => {
      const { capiConnected: _state, ...ids } = tracking
      void _state
      const response = await updateSeoSettings({ shareImage, pages: pages.map(({ key, values }) => ({ key, ...values })), tracking: ids })
      return response.data ?? EMPTY
    },
  })
  const { values } = form
  const page = values.pages.find((row) => row.key === pageKey)

  const setText = (field: SeoTextField) => (value: string) =>
    form.update((previous) => ({ ...previous, pages: previous.pages.map((row) => (row.key === pageKey ? { ...row, values: { ...row.values, [field]: value } } : row)) }))
  const setTracking = (change: Partial<ApiSeoSettings['tracking']>) => form.update((previous) => ({ ...previous, tracking: { ...previous.tracking, ...change } }))

  const texts = (field: 'title' | 'description' | 'h1', maxLength: number, multiline = false) =>
    page ? (
      <BilingualFields
        label={t(`admin.seo.${field}`)}
        help={t(`admin.seo.${field}Help`)}
        multiline={multiline}
        maxLength={maxLength}
        ar={page.values[`${field}Ar`]}
        en={page.values[`${field}En`]}
        arPlaceholder={page.defaults[`${field}Ar`]}
        enPlaceholder={page.defaults[`${field}En`]}
        onArChange={setText(`${field}Ar`)}
        onEnChange={setText(`${field}En`)}
      />
    ) : null

  return (
    <ContentSectionLayout
      loading={form.loading}
      loadError={form.loaded ? null : form.error}
      onRetry={() => void form.reload()}
      canEdit={canEdit}
      storeHref={page?.path ?? '/'}
      dirty={form.dirty}
      saving={form.saving}
      error={form.loaded ? form.error : null}
      onSave={() => {
        form
          .save()
          .then(() => toast.success(t('admin.websiteContent.save.success')))
          .catch(() => toast.error(t('admin.websiteContent.save.error')))
      }}
      onDiscard={form.discard}
      previewNote={t('admin.seo.previewNote')}
      preview={(locale) => {
        const lang = locale === 'ar' ? 'Ar' : 'En'
        const text = (field: 'title' | 'description') => page?.values[`${field}${lang}`].trim() || page?.defaults[`${field}${lang}`] || ''
        return (
          <div dir={locale === 'ar' ? 'rtl' : 'ltr'} className="rounded-xl bg-white p-5 text-start font-[Arial,sans-serif]">
            <p dir="ltr" className="truncate text-start text-xs text-[#4d5156] rtl:text-right">
              www.oxxilapharma.com{locale === 'en' ? '/en' : ''}{page && page.path !== '/' ? page.path : ''}
            </p>
            <p className="mt-1 line-clamp-1 text-lg leading-6 text-[#1a0dab]">{text('title')}</p>
            <p className="mt-1 line-clamp-2 text-sm leading-6 text-[#4d5156]">{text('description')}</p>
          </div>
        )
      }}
    >
      <ContentFormSection icon={Search} title={t('admin.seo.textsTitle')} description={t('admin.seo.textsHelp')}>
        <AdminField label={t('admin.seo.page')}>
          {({ id }) => <Select id={id} value={pageKey} onValueChange={setPageKey} options={values.pages.map((row) => ({ value: row.key, label: t(`admin.seo.pages.${row.key}`) }))} />}
        </AdminField>
        {texts('title', 120)}
        {texts('description', 320, true)}
        {texts('h1', 200)}
        <AdminField label={t('admin.seo.shareImage')} help={t('admin.seo.shareImageHelp')}>
          {({ id, describedBy }) => <input id={id} aria-describedby={describedBy} type="url" dir="ltr" className={adminInputClass} value={values.shareImage} onChange={(event) => form.update({ shareImage: event.target.value })} />}
        </AdminField>
      </ContentFormSection>

      <ContentFormSection icon={Activity} title={t('admin.seo.trackingTitle')} description={t('admin.seo.trackingHelp')}>
        <AdminSwitch checked={values.tracking.metaPixelEnabled} disabled={!canEdit} onChange={(metaPixelEnabled) => setTracking({ metaPixelEnabled })} label={t('admin.seo.pixelOn')} description={t('admin.seo.pixelOnHelp')} />
        <div className={cn('flex items-start gap-2 rounded-xl px-3.5 py-3 text-sm', values.tracking.capiConnected ? 'bg-support-success/10 text-support-success' : 'bg-support-warning/10 text-support-warning')}>
          {values.tracking.capiConnected ? <CheckCircle2 size={16} aria-hidden className="mt-0.5 shrink-0" /> : <CircleAlert size={16} aria-hidden className="mt-0.5 shrink-0" />}
          <p>
            {t(values.tracking.capiConnected ? 'admin.seo.capiOn' : 'admin.seo.capiOff')}
            {values.tracking.capiConnected ? null : <span className="mt-0.5 block text-xs leading-5 text-secondary-text">{t('admin.seo.capiOffHelp')}</span>}
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {TRACKING_FIELDS.map(([field, label, help]) => (
            <AdminField key={field} label={t(`admin.seo.${label}`)} help={help ? t(`admin.seo.${help}`) : undefined}>
              {({ id, describedBy }) => <input id={id} aria-describedby={describedBy} dir="ltr" autoComplete="off" className={adminInputClass} value={values.tracking[field]} onChange={(event) => setTracking({ [field]: event.target.value.trim() })} />}
            </AdminField>
          ))}
        </div>
      </ContentFormSection>
    </ContentSectionLayout>
  )
}
