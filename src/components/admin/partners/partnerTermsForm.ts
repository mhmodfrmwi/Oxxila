// src/components/admin/partners/partnerTermsForm.ts
import type { TFunction } from 'i18next'
import type { PartnerProgram, PartnerTerms } from '../../../types/partnerHub'
import { formPlan, planFormBad, planRate, type RatePlanForm } from '../../../utils/ratePlan'

export interface TermsForm {
  /** Empty = the first level. */
  tier: string
  /** Empty = created from the name. */
  code: string
  view: 'full' | 'sales'
  plan: RatePlanForm
}

export const emptyTerms = (code?: string | null): TermsForm => ({ tier: '', code: code ?? '', view: 'full', plan: { mode: 'level', value: '' } })

export function termsErrors(t: TFunction<'hub'>, form: TermsForm): Partial<Record<keyof TermsForm, string>> {
  const errors: Partial<Record<keyof TermsForm, string>> = {}
  if (form.code && form.code.length < 3) errors.code = t('admin.terms.codeBad')
  if (planFormBad(form.plan)) errors.plan = t('admin.terms.ownRateBad')
  return errors
}

const planPayload = (plan: RatePlanForm): Pick<PartnerTerms, 'rateMode' | 'rateBonus' | 'commissionRate'> => {
  if (plan.mode === 'bonus') return { rateMode: 'bonus', rateBonus: Number(plan.value) }
  if (plan.mode === 'fixed') return { rateMode: 'fixed', commissionRate: Number(plan.value) }
  return { rateMode: 'level' }
}

export const termsPayload = (form: TermsForm): PartnerTerms => ({
  view: form.view,
  ...(form.tier ? { tier: form.tier } : {}),
  ...(form.code ? { code: form.code } : {}),
  ...planPayload(form.plan),
})

/** The rate they will earn with these choices. */
export function termsRate(form: TermsForm, program: PartnerProgram | null) {
  const tier = program?.tiers.find((item) => item.key === form.tier) ?? program?.tiers[0]
  return planRate(formPlan(form.plan), tier?.commissionRate ?? 0)
}
