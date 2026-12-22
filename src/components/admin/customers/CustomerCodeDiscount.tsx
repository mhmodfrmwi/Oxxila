// Customer drawer → invite code: a discount of its own for someone who is not a partner.
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { setCustomerCodeDiscount } from '../../../api/loyalty'
import { useToast } from '../../../context/ToastContext'
import { ApiError } from '../../../lib/api'
import { AdminButton } from '../ui/AdminButton'
import { AdminField, AdminNumberInput } from '../ui/AdminField'
import { AdminSwitch } from '../ui/AdminSwitch'

export function CustomerCodeDiscount({ customerId, own, shared, onSaved }: {
  customerId: string
  own: number | null
  /** The shared discount, already written ("10%"). */
  shared: string
  onSaved: () => void
}) {
  const { t } = useTranslation()
  const toast = useToast()
  const [on, setOn] = useState(own !== null)
  const [value, setValue] = useState(own === null ? '' : String(own))
  const [busy, setBusy] = useState(false)
  const number = Number(value)
  const bad = on && !(number >= 1 && number <= 100)
  const changed = on !== (own !== null) || (on && number !== own)

  async function save(event: FormEvent) {
    event.preventDefault()
    if (bad || !changed) return
    setBusy(true)
    try {
      await setCustomerCodeDiscount(customerId, on ? number : null)
      toast.success(t('admin.loyalty.customer.codeSaved'))
      onSaved()
    } catch (err) {
      toast.error(t('admin.loyalty.customer.codeFailed'), err instanceof ApiError ? err.message : undefined)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={(event) => void save(event)} noValidate className="flex flex-col gap-3 border-t border-primary-text/10 pt-3">
      <AdminSwitch
        checked={on}
        onChange={setOn}
        label={t('admin.loyalty.customer.ownDiscount')}
        description={t('admin.loyalty.customer.ownDiscountText', { shared })}
      />
      {on ? (
        <AdminField
          label={t('admin.loyalty.customer.ownDiscountLabel')}
          help={t('admin.loyalty.customer.ownDiscountHelp')}
          error={bad && value !== '' ? t('admin.loyalty.customer.ownDiscountBad') : undefined}
        >
          {({ id, describedBy }) => (
            <AdminNumberInput id={id} aria-describedby={describedBy} inputMode="decimal" min={1} max={100} suffix="%" placeholder="15" value={value} onValueChange={setValue} />
          )}
        </AdminField>
      ) : null}
      {changed ? <AdminButton type="submit" size="sm" className="self-start" disabled={busy || bad}>{t('admin.loyalty.customer.ownDiscountSave')}</AdminButton> : null}
    </form>
  )
}
