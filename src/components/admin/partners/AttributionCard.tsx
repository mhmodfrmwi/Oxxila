// Whose sale it is: how many days a partner's link counts for, and who wins against another partner's code.
import { useId } from 'react'
import { cn } from '../../../lib/cn'
import type { AttributionRules } from '../../../types/partner'
import { adminInputClass } from '../ui/adminInputStyles'
import { SectionCard, Segmented } from './hub/kit'
import { usePT } from './hub/hooks'
import { badWindow, type AttributionForm } from './attribution'

export function AttributionCard({ form, canEdit, onChange }: { form: AttributionForm; canEdit: boolean; onChange: (form: AttributionForm) => void }) {
  const { t } = usePT()
  const id = useId()
  const bad = badWindow(form)
  return (
    <SectionCard title={t('rules.attribution.title')} subtitle={t('rules.attribution.subtitle')}>
      <label className="grid gap-1.5 text-sm font-medium text-primary-text">
        {t('rules.attribution.windowDays')}
        <span className="relative">
          <input
            type="number" dir="ltr" min={0} max={90} disabled={!canEdit} value={form.windowDays}
            aria-describedby={`${id}-window`} aria-invalid={bad || undefined}
            onChange={(e) => onChange({ ...form, windowDays: e.target.value })}
            className={cn(adminInputClass, 'tabular-nums pe-14', bad && 'border-support-error/60')}
          />
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-primary-text/45">{t('common.days')}</span>
        </span>
        <span id={`${id}-window`} className="text-xs font-normal text-primary-text/55">{t('rules.attribution.windowHelp')}</span>
      </label>
      <div className="grid justify-items-start gap-1.5 text-sm font-medium text-primary-text">
        {t('rules.attribution.winner')}
        <Segmented<AttributionRules['winner']> label={t('rules.attribution.winner')} value={form.winner} disabled={!canEdit} onChange={(winner) => onChange({ ...form, winner })} options={(['code', 'link'] as const).map((value) => ({ value, label: t(`rules.attribution.${value}`) }))} />
        <span className="text-xs font-normal text-primary-text/55">{t('rules.attribution.winnerHelp')}</span>
      </div>
    </SectionCard>
  )
}
