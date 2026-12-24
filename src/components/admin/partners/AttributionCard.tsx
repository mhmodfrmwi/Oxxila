// Whose sale it is: how many days a partner's link counts for, and who wins against another partner's code.
import type { AttributionRules } from '../../../types/partner'
import { Segmented } from './hub/kit'
import { usePT } from './hub/hooks'
import { ChoiceRow, NumberRow, SettingsSection } from './SettingsParts'
import { badWindow, type AttributionForm } from './attribution'

export function AttributionCard({ form, canEdit, onChange }: { form: AttributionForm; canEdit: boolean; onChange: (form: AttributionForm) => void }) {
  const { t } = usePT()
  return (
    <SettingsSection title={t('rules.attribution.title')} subtitle={t('rules.attribution.subtitle')}>
      <NumberRow
        label={t('rules.attribution.windowDays')} help={t('rules.attribution.windowHelp')} unit={t('common.days')} min={0} max={90} disabled={!canEdit}
        value={form.windowDays} error={badWindow(form) ? t('rules.range', { min: 0, max: 90 }) : undefined} onChange={(windowDays) => onChange({ ...form, windowDays })}
      />
      <ChoiceRow label={t('rules.attribution.winner')} help={t('rules.attribution.winnerHelp')}>
        <Segmented<AttributionRules['winner']> label={t('rules.attribution.winner')} value={form.winner} disabled={!canEdit} onChange={(winner) => onChange({ ...form, winner })} options={(['code', 'link'] as const).map((value) => ({ value, label: t(`rules.attribution.${value}`) }))} />
      </ChoiceRow>
    </SettingsSection>
  )
}
