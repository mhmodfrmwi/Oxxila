// src/utils/ratePlan.ts — how one partner's rate is worked out (same rules as planRate in the backend's program.js).

export type RateMode = 'level' | 'bonus' | 'fixed'

export interface RatePlan {
  /** null = set before the three choices existed: the higher of the level's rate and `commissionRate`. */
  rateMode: RateMode | null
  rateBonus: number | null
  commissionRate: number | null
}

/** What this plan pays on a level whose own rate is `levelRate`. */
export function planRate(plan: RatePlan, levelRate: number) {
  if (plan.rateMode === 'level') return levelRate
  if (plan.rateMode === 'bonus') return Math.round(Math.min(100, levelRate + (plan.rateBonus ?? 0)) * 100) / 100
  if (plan.rateMode === 'fixed') return plan.commissionRate ?? levelRate
  return Math.max(levelRate, plan.commissionRate ?? 0)
}

/** The plan as the form holds it: one number, whose meaning follows the mode. */
export interface RatePlanForm {
  mode: RateMode | null
  value: string
}

export const planFormBad = (form: RatePlanForm) => {
  if (form.mode !== 'bonus' && form.mode !== 'fixed') return false
  const n = Number(form.value)
  return form.value.trim() === '' || !(n <= 100) || (form.mode === 'bonus' ? !(n > 0) : !(n >= 0))
}

export const formPlan = (form: RatePlanForm): RatePlan => ({
  rateMode: form.mode,
  rateBonus: form.mode === 'bonus' ? Number(form.value) || 0 : null,
  commissionRate: form.mode === 'fixed' && form.value.trim() !== '' ? Number(form.value) || 0 : null,
})
