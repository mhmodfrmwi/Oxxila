// The review rules as the form holds them: text, empty = that rule is off (where it can be).
import type { RiskNumber, RiskRules } from '../../../types/partner'

export const RISK_FIELDS: { key: RiskNumber; min: number; max: number; unit: 'orders' | 'hours' | 'percent'; optional: boolean }[] = [
  { key: 'sameCustomerOrders', min: 2, max: 100, unit: 'orders', optional: true },
  { key: 'partnerOrders', min: 2, max: 100, unit: 'orders', optional: true },
  { key: 'burstHours', min: 1, max: 168, unit: 'hours', optional: false },
  { key: 'minOrders', min: 1, max: 1000, unit: 'orders', optional: false },
  { key: 'cancelRate', min: 0, max: 100, unit: 'percent', optional: true },
  { key: 'refuseRate', min: 0, max: 100, unit: 'percent', optional: true },
  { key: 'returnRate', min: 0, max: 100, unit: 'percent', optional: true },
]
export type RiskForm = Record<RiskNumber, string> & { hold: boolean }

export const riskForm = (rules?: RiskRules): RiskForm =>
  ({ hold: rules?.hold ?? true, ...Object.fromEntries(RISK_FIELDS.map(({ key }) => [key, rules?.[key] == null ? '' : String(rules[key])])) }) as RiskForm

export const badRisk = (form: RiskForm, { key, min, max, unit, optional }: (typeof RISK_FIELDS)[number]) => {
  const value = form[key].trim()
  if (!value) return !optional
  const number = Number(value)
  return !(number >= min && number <= max) || (unit !== 'percent' && !Number.isInteger(number))
}

export const riskPayload = (form: RiskForm): RiskRules =>
  ({ hold: form.hold, ...Object.fromEntries(RISK_FIELDS.map(({ key }) => [key, form[key].trim() === '' ? null : Number(form[key])])) }) as RiskRules
