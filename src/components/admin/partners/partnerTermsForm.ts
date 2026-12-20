// src/components/admin/partners/partnerTermsForm.ts
import type { TFunction } from 'i18next'
import type { PartnerProgram, PartnerTerms } from '../../../types/partnerHub'

export interface TermsForm {
  /** Empty = the first level. */
  tier: string
  /** Empty = created from the name. */
  code: string
  view: 'full' | 'sales'
  ownRate: boolean
  rate: string
}

export const emptyTerms = (code?: string | null): TermsForm => ({ tier: '', code: code ?? '', view: 'full', ownRate: false, rate: '' })

export function termsErrors(t: TFunction<'hub'>, form: TermsForm): Partial<Record<keyof TermsForm, string>> {
  const errors: Partial<Record<keyof TermsForm, string>> = {}
  if (form.code && form.code.length < 3) errors.code = t('admin.terms.codeBad')
  const rate = Number(form.rate)
  if (form.ownRate && !(rate >= 1 && rate <= 100)) errors.rate = t('admin.terms.ownRateBad')
  return errors
}

export const termsPayload = (form: TermsForm): PartnerTerms => ({
  view: form.view,
  ...(form.tier ? { tier: form.tier } : {}),
  ...(form.code ? { code: form.code } : {}),
  ...(form.ownRate ? { commissionRate: Number(form.rate) } : {}),
})

/** The rate they will earn with these choices. */
export function termsRate(form: TermsForm, program: PartnerProgram | null) {
  const tier = program?.tiers.find((item) => item.key === form.tier) ?? program?.tiers[0]
  return form.ownRate && form.rate ? Number(form.rate) : (tier?.commissionRate ?? 0)
}
