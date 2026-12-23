// What search engines and shared links show for a product, in both languages.
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { updateProductSeo } from '../../../api/admin/products'
import { useToast } from '../../../context/ToastContext'
import type { ApiProduct, ProductSeoField } from '../../../types/catalog'
import { AdminButton } from '../ui/AdminButton'
import { AdminField } from '../ui/AdminField'
import { adminInputClass } from '../ui/adminInputStyles'
import { cn } from '../../../lib/cn'
import { BilingualFields } from '../website-content/ContentFields'

const FIELDS: ProductSeoField[] = ['titleAr', 'titleEn', 'descriptionAr', 'descriptionEn', 'h1Ar', 'h1En']
type Values = Record<ProductSeoField | 'catalogId' | 'oldSlugs', string>

const toValues = (product: Pick<ApiProduct, 'seo' | 'catalogId' | 'slugHistory'>): Values => ({
  ...(Object.fromEntries(FIELDS.map((field) => [field, product.seo?.[field] ?? ''])) as Record<ProductSeoField, string>),
  catalogId: product.catalogId ?? '',
  oldSlugs: (product.slugHistory ?? []).join('\n'),
})

export function ProductSeoPanel({ product, onDirtyChange }: { product: ApiProduct; onDirtyChange: (tab: 'seo', dirty: boolean) => void }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [values, setValues] = useState(() => toValues(product))
  const [saved, setSaved] = useState(values)
  const [saving, setSaving] = useState(false)
  const dirty = JSON.stringify(values) !== JSON.stringify(saved)
  const set = (field: keyof Values) => (value: string) => setValues((previous) => ({ ...previous, [field]: value }))
  useEffect(() => onDirtyChange('seo', dirty), [dirty, onDirtyChange])

  async function save() {
    setSaving(true)
    try {
      const { oldSlugs, ...rest } = values
      const { data } = await updateProductSeo(product._id, {
        ...rest,
        // A whole link may be pasted; only its last part is the address.
        slugHistory: oldSlugs.split('\n').map((line) => line.trim().split(/[?#]/)[0].replace(/\/+$/, '').split('/').pop() ?? '').filter(Boolean),
      })
      const next = toValues(data ?? {})
      setValues(next)
      setSaved(next)
      toast.success(t('admin.products.formula.seo.saved'))
    } catch (error) {
      toast.error(t('admin.media.saveFailed'), error instanceof Error ? error.message : undefined)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault()
        void save()
      }}
    >
      <p className="text-sm leading-6 text-secondary-text">{t('admin.products.formula.seo.help')}</p>
      <BilingualFields label={t('admin.seo.title')} ar={values.titleAr} en={values.titleEn} onArChange={set('titleAr')} onEnChange={set('titleEn')} maxLength={120} help={t('admin.seo.titleHelp')} />
      <BilingualFields multiline label={t('admin.seo.description')} ar={values.descriptionAr} en={values.descriptionEn} onArChange={set('descriptionAr')} onEnChange={set('descriptionEn')} maxLength={320} help={t('admin.seo.descriptionHelp')} />
      <BilingualFields label={t('admin.seo.h1')} ar={values.h1Ar} en={values.h1En} onArChange={set('h1Ar')} onEnChange={set('h1En')} maxLength={200} help={t('admin.seo.h1Help')} />
      <AdminField label={t('admin.products.formula.seo.oldAddresses')} help={t('admin.products.formula.seo.oldAddressesHelp')}>
        {({ id, describedBy }) => <textarea id={id} aria-describedby={describedBy} dir="ltr" rows={3} className={cn(adminInputClass, 'h-auto resize-y py-2.5')} value={values.oldSlugs} onChange={(event) => set('oldSlugs')(event.target.value)} />}
      </AdminField>
      <AdminField label={t('admin.products.formula.seo.catalogId')} help={t('admin.products.formula.seo.catalogIdHelp')}>
        {({ id, describedBy }) => <input id={id} aria-describedby={describedBy} dir="ltr" maxLength={100} className={adminInputClass} value={values.catalogId} onChange={(event) => set('catalogId')(event.target.value)} />}
      </AdminField>
      <AdminButton type="submit" size="lg" fullWidth loading={saving} disabled={!dirty}>{t('admin.products.formula.seo.save')}</AdminButton>
    </form>
  )
}
