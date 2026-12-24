import type { AttributionRules } from '../../../types/partner'

export interface AttributionForm {
  windowDays: string
  winner: AttributionRules['winner']
}

export const attributionForm = (rules?: AttributionRules): AttributionForm => ({ windowDays: String(rules?.windowDays ?? 30), winner: rules?.winner ?? 'code' })
export const badWindow = ({ windowDays }: AttributionForm) => !/^\d+$/.test(windowDays.trim()) || Number(windowDays) > 90
export const attributionPayload = (form: AttributionForm): AttributionRules => ({ windowDays: Number(form.windowDays), winner: form.winner })
