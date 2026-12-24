// When an order or a partner is reported to the team, and whether a serious case holds its commission.
import { useId } from 'react'
import { cn } from '../../../lib/cn'
import { AdminSwitch } from '../ui/AdminSwitch'
import { adminInputClass } from '../ui/adminInputStyles'
import { SectionCard } from './hub/kit'
import { usePT } from './hub/hooks'
import { RISK_FIELDS, badRisk, type RiskForm } from './risk'

export function RiskCard({ form, canEdit, onChange }: { form: RiskForm; canEdit: boolean; onChange: (form: RiskForm) => void }) {
  const { t } = usePT()
  const id = useId()
  return (
    <SectionCard title={t('risk.rules.title')} subtitle={t('risk.rules.subtitle')}>
      <AdminSwitch checked={form.hold} disabled={!canEdit} onChange={(hold) => onChange({ ...form, hold })} label={t('risk.rules.hold')} description={t('risk.rules.holdHelp')} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {RISK_FIELDS.map((field) => {
          const bad = badRisk(form, field)
          return (
            <label key={field.key} className="grid content-start gap-1.5 text-sm font-medium text-primary-text">
              {t(`risk.rules.${field.key}`)}
              <span className="relative">
                <input
                  type="number" dir="ltr" min={field.min} max={field.max} disabled={!canEdit} value={form[field.key]}
                  placeholder={field.optional ? t('risk.rules.off') : undefined}
                  aria-describedby={`${id}-${field.key}`} aria-invalid={bad || undefined}
                  onChange={(e) => onChange({ ...form, [field.key]: e.target.value })}
                  className={cn(adminInputClass, 'tabular-nums pe-14', bad && 'border-support-error/60')}
                />
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-primary-text/45">{field.unit === 'percent' ? '%' : t(`risk.rules.${field.unit}`)}</span>
              </span>
              <span id={`${id}-${field.key}`} className="text-xs font-normal text-primary-text/55">{t(`risk.rules.${field.key}Help`)}</span>
            </label>
          )
        })}
      </div>
    </SectionCard>
  )
}
