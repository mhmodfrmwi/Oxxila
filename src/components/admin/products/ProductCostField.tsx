// What one unit costs the store. It saves on its own, and only admins with the "productCosts" permission see it.
import { Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getProductCost, saveProductCost } from '../../../api/admin/products'
import { useToast } from '../../../context/ToastContext'
import { useAdminPermissions } from '../../../hooks/useAdminPermissions'
import { AdminButton } from '../ui/AdminButton'
import { AdminField, AdminNumberInput } from '../ui/AdminField'

export function ProductCostField({ productId, price }: { productId: string; price: number }) {
  const { t } = useTranslation()
  const toast = useToast()
  const { can } = useAdminPermissions()
  const allowed = can('productCosts', 'read')
  const canEdit = can('productCosts', 'update')
  const [saved, setSaved] = useState<string | null>(null)
  const [value, setValue] = useState('')
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!allowed) return
    const controller = new AbortController()
    getProductCost(productId, { signal: controller.signal })
      .then((response) => {
        const text = response.data?.cost == null ? '' : String(response.data.cost)
        setSaved(text)
        setValue(text)
      })
      .catch(() => { if (!controller.signal.aborted) setFailed(true) })
    return () => controller.abort()
  }, [allowed, productId])

  if (!allowed) return null
  const cost = value.trim() === '' ? null : Number(value)
  const valid = cost === null || (Number.isFinite(cost) && cost >= 0)

  async function save() {
    setBusy(true)
    try {
      await saveProductCost(productId, cost)
      setSaved(value)
      toast.success(t('admin.products.formula.cost.saved'))
    } catch (error) {
      toast.error(t('admin.media.saveFailed'), error instanceof Error ? error.message : undefined)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AdminField
      className="col-span-2 rounded-xl border border-primary-text/10 p-3"
      label={t('admin.products.formula.cost.label')}
      help={failed ? undefined : t('admin.products.formula.cost.help')}
      error={failed ? t('admin.products.formula.cost.loadFailed') : !valid ? t('admin.products.formula.cost.bad') : null}
    >
      {({ id, describedBy }) => (
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <AdminNumberInput
              id={id}
              aria-describedby={describedBy}
              min={0}
              step="0.01"
              value={value}
              onValueChange={setValue}
              disabled={!canEdit || saved === null}
              // Enter would submit the product form around it.
              onKeyDown={(event) => { if (event.key === 'Enter') event.preventDefault() }}
              suffix={cost !== null && valid && price > 0 ? t('admin.products.formula.cost.margin', { value: Math.round((1 - cost / price) * 100) }) : undefined}
            />
          </div>
          {canEdit ? (
            <AdminButton type="button" variant="secondary" disabled={busy || !valid || saved === null || value === saved} onClick={() => void save()}>
              {busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null}
              {t('admin.products.formula.cost.save')}
            </AdminButton>
          ) : null}
        </div>
      )}
    </AdminField>
  )
}
