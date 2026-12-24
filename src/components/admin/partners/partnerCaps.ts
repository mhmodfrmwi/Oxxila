// The limits as the form holds them: text, empty = off.
import type { CapKey, PartnerCaps } from '../../../types/partner'

export const CAP_KEYS: CapKey[] = ['commission', 'discount', 'total', 'margin']
export type CapsForm = Record<CapKey, string>

export const badCap = (value: string) => value.trim() !== '' && !(Number(value) >= 0 && Number(value) <= 100)
export const capsForm = (caps?: PartnerCaps): CapsForm => Object.fromEntries(CAP_KEYS.map((key) => [key, caps?.[key] == null ? '' : String(caps[key])])) as CapsForm
export const capsPayload = (form: CapsForm): PartnerCaps => Object.fromEntries(CAP_KEYS.map((key) => [key, form[key].trim() === '' ? null : Number(form[key])])) as PartnerCaps
