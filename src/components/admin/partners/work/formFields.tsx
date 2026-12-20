// Fields used by the campaign form: a list in two languages, a date.
import { Plus, X } from 'lucide-react'
import type { Bilingual } from '../../../../types/partnerWorkAdmin'
import { AdminButton } from '../../ui/AdminButton'
import { AdminField } from '../../ui/AdminField'
import { adminInputClass } from '../../ui/adminInputStyles'
import { useWork } from './helpers'

export function BilingualList({
  label,
  help,
  rows,
  onChange,
  disabled,
  max = 8,
}: {
  label: string
  help?: string
  rows: Bilingual[]
  onChange: (r: Bilingual[]) => void
  disabled?: boolean
  max?: number
}) {
  const { t } = useWork()
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium text-primary-text">{label}</span>
      {help && <p className="text-xs text-primary-text/55">{help}</p>}
      {rows.map((r, i) => (
        <div key={i} className="flex items-start gap-2">
          <div className="grid flex-1 gap-2 sm:grid-cols-2">
            <input aria-label={`${label} ${i + 1} (ar)`} className={adminInputClass} maxLength={200} value={r.ar} disabled={disabled} onChange={(e) => onChange(rows.map((x, j) => (j === i ? { ...x, ar: e.target.value } : x)))} />
            <input aria-label={`${label} ${i + 1} (en)`} dir="ltr" className={adminInputClass} maxLength={200} value={r.en} disabled={disabled} onChange={(e) => onChange(rows.map((x, j) => (j === i ? { ...x, en: e.target.value } : x)))} />
          </div>
          <AdminButton variant="ghost" size="sm" aria-label={t('common.remove')} disabled={disabled} onClick={() => onChange(rows.filter((_, j) => j !== i))}>
            <X size={15} aria-hidden />
          </AdminButton>
        </div>
      ))}
      {rows.length < max && (
        <AdminButton variant="ghost" size="sm" className="self-start" disabled={disabled} onClick={() => onChange([...rows, { ar: '', en: '' }])}>
          <Plus size={14} aria-hidden /> {t('work.form.addRow')}
        </AdminButton>
      )}
    </div>
  )
}

export function DateField({ label, value, onChange, error, disabled, help }: { label: string; value: string; onChange: (v: string) => void; error?: string; disabled?: boolean; help?: string }) {
  return (
    <AdminField label={label} error={error} help={help}>
      {({ id }) => <input id={id} type="datetime-local" dir="ltr" className={adminInputClass} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} />}
    </AdminField>
  )
}
