// Records goods that already came back, for any delivered order (a guest cannot open a return from the site).
import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { recordAdminReturn } from '../../../api/admin/returns'
import { useToast } from '../../../context/ToastContext'
import type { ApiAdminOrderItem } from '../../../types/adminOrders'
import type { AdminReturnReason } from '../../../types/adminReturns'
import { catalogDisplayName } from '../../../utils/catalogDisplayName'
import { AdminButton } from '../ui/AdminButton'
import { AdminField } from '../ui/AdminField'
import { adminInputClass } from '../ui/adminInputStyles'
import { Dialog } from '../ui/Dialog'

const REASONS: AdminReturnReason[] = ['changed_mind', 'damaged_item', 'wrong_product', 'allergic_reaction', 'expired_product', 'other']

interface RecordReturnDialogProps {
  orderId: string
  items: readonly ApiAdminOrderItem[]
  onClose: () => void
  onDone: () => void
}

export function RecordReturnDialog({ orderId, items, onClose, onDone }: RecordReturnDialogProps) {
  const { t, i18n } = useTranslation()
  const toast = useToast()
  const [quantities, setQuantities] = useState<Record<number, number>>({})
  const [reason, setReason] = useState<AdminReturnReason>('changed_mind')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const lines = items.map((_, index) => ({ orderItemId: `idx:${index}`, quantity: quantities[index] ?? 0 })).filter((line) => line.quantity > 0)

  async function save() {
    setBusy(true)
    setError('')
    try {
      await recordAdminReturn({ order: orderId, items: lines, reason, note: note.trim() || undefined })
      toast.success(t('admin.orders.details.returns.record.saved'))
      onDone()
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : t('admin.media.saveFailed'))
      setBusy(false)
    }
  }

  return (
    <Dialog
      open
      title={t('admin.orders.details.returns.record.title')}
      description={t('admin.orders.details.returns.record.help')}
      onClose={() => { if (!busy) onClose() }}
      footer={
        <div className="flex justify-end gap-2">
          <AdminButton type="button" variant="ghost" disabled={busy} onClick={onClose}>{t('actions.cancel')}</AdminButton>
          <AdminButton type="button" disabled={busy || !lines.length} onClick={() => void save()}>
            {busy ? <Loader2 size={13} className="animate-spin" aria-hidden /> : null}
            {t('admin.orders.details.returns.record.save')}
          </AdminButton>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {items.map((item, index) => {
          const name = catalogDisplayName({ name: item.name, nameAr: item.nameAr, nameEn: item.nameEn }, i18n.language, 'product')
          return (
            <AdminField key={`${item.product}-${index}`} label={name} help={t('admin.orders.details.returns.record.bought', { count: item.quantity })}>
              {({ id, describedBy }) => (
                <select id={id} aria-describedby={describedBy} className={adminInputClass} value={quantities[index] ?? 0} onChange={(e) => setQuantities({ ...quantities, [index]: Number(e.target.value) })}>
                  {Array.from({ length: item.quantity + 1 }, (_, n) => <option key={n} value={n}>{n}</option>)}
                </select>
              )}
            </AdminField>
          )
        })}
        <AdminField label={t('admin.orders.details.returns.reason')}>
          {({ id }) => (
            <select id={id} className={adminInputClass} value={reason} onChange={(e) => setReason(e.target.value as AdminReturnReason)}>
              {REASONS.map((r) => <option key={r} value={r}>{t(`admin.returns.reason.${r}`)}</option>)}
            </select>
          )}
        </AdminField>
        <AdminField label={t('admin.orders.details.returns.record.note')}>
          {({ id }) => <input id={id} className={adminInputClass} value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} />}
        </AdminField>
        {error ? <p className="text-sm text-support-error" role="alert">{error}</p> : null}
      </div>
    </Dialog>
  )
}
