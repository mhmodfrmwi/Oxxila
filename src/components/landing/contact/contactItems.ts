// src/components/landing/contact/contactItems.ts
import type { ApiContactSettings } from '../../../api/settings'
import { buildWhatsAppUrl } from '../../../utils/contactSettings'
import type { ContactInfoItem } from '../landingData'

function telHref(phone: string): string | undefined {
  const digits = phone.replace(/\D/g, '')
  return digits ? `tel:${digits}` : undefined
}

/** Countries whose local numbers are written with a leading 0 (e.g. Egypt 010…), dialled without it after +code. */
const TRUNK_ZERO_DIAL_CODES = new Set(['20', '966', '971', '965', '974', '973', '968', '962', '961', '212', '44'])

/**
 * How the WhatsApp number reads on the page: the local form with its leading 0 (01029177121).
 * The stored value stays without it, so the wa link (country code + number) is unchanged.
 */
function whatsappDisplay(whatsapp: string, dialCode = '20'): string {
  const value = whatsapp.trim()
  if (!value || value.startsWith('0') || value.startsWith('+')) return value
  const code = dialCode.replace(/\D/g, '')
  return TRUNK_ZERO_DIAL_CODES.has(code) ? `0${value}` : value
}

const FIELD_BY_ITEM = { call: 'phone', email: 'email', whatsapp: 'whatsapp', location: 'location' } as const

/**
 * Turns the contact settings into the home-page info cards.
 * Only what the dashboard holds is shown: empty or hidden lines are left out (no built-in values).
 */
export function buildContactItems(data: ApiContactSettings): ContactInfoItem[] {
  const hidden = new Set(data.hiddenFields ?? [])
  const phone = data.phone?.trim() ?? ''
  const email = data.email?.trim() ?? ''
  const items: ContactInfoItem[] = [
    { id: 'call', label: 'Call', value: phone, href: telHref(phone) },
    { id: 'email', label: 'Email', value: email, href: email ? `mailto:${email}` : undefined },
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      value: whatsappDisplay(data.whatsapp ?? '', data.whatsappDialCode),
      href: buildWhatsAppUrl(data.whatsapp, data.whatsappDialCode, data.whatsappUrl),
    },
    { id: 'location', label: 'Location', value: data.location?.trim() ?? '', href: undefined },
  ]
  return items.filter(
    (item) => item.value && (item.id !== 'whatsapp' || item.href) && !hidden.has(FIELD_BY_ITEM[item.id]),
  )
}
