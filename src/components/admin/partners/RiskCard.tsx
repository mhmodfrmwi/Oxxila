// When an order or a partner is reported to the team, and whether a serious case holds its commission.
import { usePT } from './hub/hooks'
import { NumberRow, SettingsSection, SwitchRow } from './SettingsParts'
import { RISK_FIELDS, badRisk, type RiskForm } from './risk'

export function RiskCard({ form, canEdit, onChange }: { form: RiskForm; canEdit: boolean; onChange: (form: RiskForm) => void }) {
  const { t } = usePT()
  return (
    <SettingsSection title={t('risk.rules.title')} subtitle={t('risk.rules.subtitle')}>
      <SwitchRow checked={form.hold} disabled={!canEdit} onChange={(hold) => onChange({ ...form, hold })} label={t('risk.rules.hold')} help={t('risk.rules.holdHelp')} />
      {RISK_FIELDS.map((field) => (
        <NumberRow
          key={field.key} label={t(`risk.rules.${field.key}`)} help={t(`risk.rules.${field.key}Help`)} unit={field.unit === 'percent' ? '%' : t(`risk.rules.${field.unit}`)}
          min={field.min} max={field.max} disabled={!canEdit} value={form[field.key]} placeholder={field.optional ? t('risk.rules.off') : undefined}
          error={badRisk(form, field) ? t('rules.range', { min: field.min, max: field.max }) : undefined} onChange={(value) => onChange({ ...form, [field.key]: value })}
        />
      ))}
    </SettingsSection>
  )
}
