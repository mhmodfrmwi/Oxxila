// Turns a product into a bundle of other products, with its price, the saving and how many can be sold.
import { Minus, Plus, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { updateProductBundle } from '../../../api/admin/products'
import { useToast } from '../../../context/ToastContext'
import { cn } from '../../../lib/cn'
import type { ApiBundleItem, ApiProduct } from '../../../types/catalog'
import { catalogDisplayName } from '../../../utils/catalogDisplayName'
import { formatMoney } from '../../../utils/formatProductPrice'
import { resolveProductImageUrl } from '../../../utils/productImage'
import { focusRingClasses } from '../../ui/interactionStyles'
import { ProductSearch } from '../media/ProductSearch'
import { Segmented } from '../partners/hub/kit'
import { AdminButton } from '../ui/AdminButton'
import { AdminField, AdminNumberInput } from '../ui/AdminField'

type Part = { product: NonNullable<ApiBundleItem['product']>; quantity: number }
type Pricing = 'percent' | 'price'

const MAX_PARTS = 10
const stepButton = cn('flex size-9 items-center justify-center rounded-lg border border-primary-text/10 text-primary-text hover:bg-primary-text/[0.06] disabled:opacity-40', focusRingClasses)

interface ProductBundlePanelProps {
  product: ApiProduct
  /** Unsaved changes in the details tab: saving here reloads it. */
  detailsDirty: boolean
  onDirtyChange: (tab: 'bundle', dirty: boolean) => void
  onSaved: () => void
}

export function ProductBundlePanel({ product, detailsDirty, onDirtyChange, onSaved }: ProductBundlePanelProps) {
  const { t, i18n } = useTranslation()
  const toast = useToast()
  const [parts, setParts] = useState<Part[]>(() => (product.bundleItems ?? []).filter((item): item is Part => item.product !== null))
  const [pricing, setPricing] = useState<Pricing>(product.bundleItems?.length && !product.bundlePercent ? 'price' : 'percent')
  const [percent, setPercent] = useState(String(product.bundlePercent ?? 10))
  const [price, setPrice] = useState(String(product.price ?? ''))
  const [saving, setSaving] = useState(false)
  const state = JSON.stringify([parts.map((part) => [part.product._id, part.quantity]), pricing, pricing === 'percent' ? percent : price])
  const [saved, setSaved] = useState(state)
  const dirty = state !== saved
  useEffect(() => onDirtyChange('bundle', dirty), [dirty, onDirtyChange])

  const wasBundle = Boolean(product.bundleItems?.length)
  const pieces = parts.reduce((sum, part) => sum + part.quantity, 0)
  const value = parts.reduce((sum, part) => sum + part.product.price * part.quantity, 0)
  const validPercent = Number(percent) >= 1 && Number(percent) <= 90
  const setPriceNow = pricing === 'percent' ? Math.round(value * (100 - Number(percent))) / 100 : Number(price)
  const saving100 = value > 0 ? Math.round((1 - setPriceNow / value) * 100) : 0
  const available = parts.length ? Math.min(...parts.map((part) => (part.product.isActive === false ? 0 : Math.floor((part.product.stock ?? 0) / part.quantity)))) : 0
  const valid = pieces >= 2 && (pricing === 'percent' ? validPercent : price.trim() !== '' && Number(price) >= 0)

  async function save(items: Part[]) {
    setSaving(true)
    try {
      await updateProductBundle(product._id, {
        items: items.map((part) => ({ product: part.product._id, quantity: part.quantity })),
        ...(pricing === 'percent' ? { percent: Number(percent) } : { price: Number(price) }),
      })
      setParts(items)
      setSaved(items === parts ? state : JSON.stringify([[], pricing, pricing === 'percent' ? percent : price]))
      toast.success(t(items.length ? 'admin.products.formula.bundle.saved' : 'admin.products.formula.bundle.removed'))
      onSaved()
    } catch (error) {
      toast.error(t('admin.media.saveFailed'), error instanceof Error ? error.message : undefined)
    } finally {
      setSaving(false)
    }
  }

  const setQuantity = (id: string, quantity: number) => setParts(parts.map((part) => (part.product._id === id ? { ...part, quantity } : part)))
  const money = (amount: number) => formatMoney(amount, i18n.language)

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm leading-6 text-secondary-text">{t('admin.products.formula.bundle.help')}</p>
      {parts.length ? (
        <ul className="flex flex-col gap-2">
          {parts.map(({ product: part, quantity }) => {
            const name = catalogDisplayName(part, i18n.language, 'product')
            return (
              <li key={part._id} className="flex items-center gap-3 rounded-xl border border-primary-text/10 p-2.5">
                <img src={resolveProductImageUrl(part.images?.[0])} alt="" className="size-11 shrink-0 rounded-lg bg-white object-contain" />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm font-medium leading-5 text-primary-text">{name}</p>
                  <p className="text-xs text-secondary-text">{money(part.price)} · {t('admin.products.formula.bundle.inStock', { count: part.stock ?? 0 })}</p>
                </div>
                <button type="button" className={stepButton} disabled={quantity <= 1} onClick={() => setQuantity(part._id, quantity - 1)} aria-label={t('admin.products.formula.bundle.less', { name })}><Minus size={14} aria-hidden /></button>
                <span className="w-5 text-center text-sm tabular-nums text-primary-text">{quantity}</span>
                <button type="button" className={stepButton} disabled={quantity >= 20} onClick={() => setQuantity(part._id, quantity + 1)} aria-label={t('admin.products.formula.bundle.more', { name })}><Plus size={14} aria-hidden /></button>
                <button type="button" className={cn(stepButton, 'border-transparent')} onClick={() => setParts(parts.filter((row) => row.product._id !== part._id))} aria-label={t('admin.products.formula.bundle.removePart', { name })}><X size={14} aria-hidden /></button>
              </li>
            )
          })}
        </ul>
      ) : null}
      {parts.length < MAX_PARTS ? (
        <ProductSearch
          exclude={[product._id, ...parts.map((part) => part.product._id)]}
          filter={(row) => !row.isBundle}
          onPick={(row) => setParts([...parts, { product: row, quantity: 1 }])}
        />
      ) : null}

      {parts.length ? (
        <>
          <Segmented<Pricing>
            value={pricing}
            onChange={setPricing}
            label={t('admin.products.formula.bundle.pricing')}
            options={[
              { value: 'percent', label: t('admin.products.formula.bundle.byPercent') },
              { value: 'price', label: t('admin.products.formula.bundle.byPrice') },
            ]}
          />
          {pricing === 'percent' ? (
            <AdminField label={t('admin.products.formula.bundle.percent')} error={validPercent ? null : t('admin.products.formula.bundle.percentError')}>
              {({ id, describedBy }) => <AdminNumberInput id={id} aria-describedby={describedBy} min={1} max={90} value={percent} onValueChange={setPercent} suffix="%" />}
            </AdminField>
          ) : (
            <AdminField label={t('admin.products.formula.bundle.price')}>
              {({ id }) => <AdminNumberInput id={id} min={0} step="0.01" value={price} onValueChange={setPrice} suffix="EGP" />}
            </AdminField>
          )}
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-xl bg-primary-text/[0.04] p-4 text-sm [&_dd]:text-end [&_dd]:font-semibold [&_dd]:text-primary-text [&_dt]:text-secondary-text">
            <dt>{t('admin.products.formula.bundle.value')}</dt>
            <dd>{money(value)}</dd>
            <dt>{t('admin.products.formula.bundle.price')}</dt>
            <dd>{Number.isFinite(setPriceNow) ? money(setPriceNow) : '—'}</dd>
            <dt>{t('admin.products.formula.bundle.saving')}</dt>
            <dd>{saving100 > 0 ? `${money(value - setPriceNow)} (${saving100}%)` : t('admin.products.formula.bundle.noSaving')}</dd>
            <dt>{t('admin.products.formula.bundle.available')}</dt>
            <dd>{available}</dd>
          </dl>
          {pieces < 2 ? <p className="text-xs text-support-warning">{t('admin.products.formula.bundle.needTwo')}</p> : null}
        </>
      ) : null}

      {detailsDirty && (dirty || wasBundle) ? <p className="text-xs leading-5 text-support-warning">{t('admin.products.formula.bundle.saveDetailsFirst')}</p> : null}
      {parts.length ? <AdminButton size="lg" fullWidth loading={saving} disabled={!dirty && wasBundle ? true : !valid || detailsDirty} onClick={() => void save(parts)}>{t('admin.products.formula.bundle.save')}</AdminButton> : null}
      {wasBundle ? <AdminButton variant="ghost" fullWidth disabled={saving || detailsDirty} onClick={() => void save([])}>{t('admin.products.formula.bundle.turnBack')}</AdminButton> : null}
    </div>
  )
}
