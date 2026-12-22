// How a partner's rate is worked out: three choices, then what it means on every level before saving.
import { Award, Gem, Layers, Lock, TrendingUp } from 'lucide-react'
import { cn } from '../../../lib/cn'
import { planFormBad, planRate, type RateMode, type RatePlan, type RatePlanForm } from '../../../utils/ratePlan'
import { tierColor, tierIsGem } from '../../../utils/tierStyle'
import { AdminChoiceCards } from '../ui/AdminChoiceCards'
import { AdminField, AdminNumberInput } from '../ui/AdminField'
import { tierLabel, usePT } from './hub/hooks'

export function RatePlanFields({ form, onChange, showError = false }: { form: RatePlanForm; onChange: (next: RatePlanForm) => void; showError?: boolean }) {
  const { t } = usePT()
  const { mode } = form
  const bad = planFormBad(form) && (showError || form.value.trim() !== '')
  return (
    <div className="flex flex-col gap-3">
      <AdminChoiceCards<RateMode | ''>
        aria-label={t('ratePlan.title')}
        className="!grid-cols-1"
        value={mode ?? ''}
        onChange={(next) => onChange({ mode: next || null, value: next === mode ? form.value : '' })}
        options={[
          { value: 'level', icon: Layers, title: t('ratePlan.level'), description: t('ratePlan.levelText') },
          { value: 'bonus', icon: TrendingUp, title: t('ratePlan.bonus'), description: t('ratePlan.bonusText') },
          { value: 'fixed', icon: Lock, title: t('ratePlan.fixed'), description: t('ratePlan.fixedText') },
        ]}
      />
      {mode === 'bonus' || mode === 'fixed' ? (
        <AdminField label={t(`ratePlan.${mode}Label`)} error={bad ? t(`ratePlan.${mode}Bad`) : undefined}>
          {({ id, describedBy }) => (
            <AdminNumberInput
              id={id}
              aria-describedby={describedBy}
              aria-invalid={bad || undefined}
              inputMode="decimal"
              min={0}
              max={100}
              step="0.5"
              suffix="%"
              placeholder={mode === 'bonus' ? '3' : '25'}
              value={form.value}
              onValueChange={(value) => onChange({ mode, value })}
            />
          )}
        </AdminField>
      ) : null}
    </div>
  )
}

export interface LadderTier {
  key: string
  nameAr: string
  nameEn: string
  /** The level's own numbers, before this partner's plan. */
  rate: number
  discount?: number
}

/** Every level: the normal rate, what this partner gets, and what their buyer gets. */
export function RateLadder({ tiers, plan, currentKey, ownDiscount = null, waiting = false }: {
  tiers: LadderTier[]
  plan: RatePlan
  currentKey?: string | null
  ownDiscount?: number | null
  /** The number is not written yet, so there is nothing to show for this partner. */
  waiting?: boolean
}) {
  const { t, i18n } = usePT()
  const withDiscount = tiers.some((x) => x.discount !== undefined)
  const head = 'px-3 py-2.5 text-start text-xs font-medium text-primary-text/70'
  const mode = plan.rateMode ?? 'old'
  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto rounded-xl border border-primary-text/10">
        <table className="w-full text-sm">
          <caption className="sr-only">{t('ratePlan.ladder')}</caption>
          <thead className="bg-surface-muted">
            <tr>
              <th scope="col" className={head}>{t('ratePlan.colLevel')}</th>
              <th scope="col" className={head}>{t('ratePlan.colNormal')}</th>
              <th scope="col" className={cn(head, 'text-accent')}>{t('ratePlan.colThis')}</th>
              {withDiscount ? <th scope="col" className={head}>{t('ratePlan.colDiscount')}</th> : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-primary-text/10">
            {tiers.map((tier, i) => {
              const Icon = tierIsGem(tier.key, i) ? Gem : Award
              const here = tier.key === currentKey
              const rate = planRate(plan, tier.rate)
              const diff = Math.round((rate - tier.rate) * 100) / 100
              return (
                <tr key={tier.key} className={cn(here && 'bg-accent/10')} aria-current={here ? 'true' : undefined}>
                  <th scope="row" className="px-3 py-2.5 text-start font-medium text-primary-text">
                    <span className="flex items-center gap-2">
                      <Icon size={17} aria-hidden style={{ color: tierColor(tier.key, i) }} className="shrink-0" />
                      <span>
                        {tierLabel(tier, i18n.language)}
                        {here ? <span className="block text-xs font-normal text-accent">{t('ratePlan.here')}</span> : null}
                      </span>
                    </span>
                  </th>
                  <td className="px-3 py-2.5 tabular-nums text-primary-text/70"><bdi dir="ltr">{tier.rate}%</bdi></td>
                  <td className="px-3 py-2.5 tabular-nums">
                    {waiting ? '—' : (
                      <span className="flex flex-wrap items-baseline gap-x-2">
                        <bdi dir="ltr" className="text-base font-bold text-primary-text">{rate}%</bdi>
                        {diff ? <bdi dir="ltr" className={cn('text-xs font-medium', diff > 0 ? 'text-support-success' : 'text-support-warning')}>{diff > 0 ? '+' : '−'}{Math.abs(diff)}%</bdi> : null}
                      </span>
                    )}
                  </td>
                  {withDiscount ? <td className="px-3 py-2.5 tabular-nums text-primary-text"><bdi dir="ltr">{ownDiscount ?? tier.discount}%</bdi></td> : null}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {tiers.length > 1 && !waiting ? <p className="text-sm text-primary-text/80">{t(`ratePlan.climb.${mode}`, { bonus: plan.rateBonus ?? 0, rate: plan.commissionRate ?? 0 })}</p> : null}
    </div>
  )
}
