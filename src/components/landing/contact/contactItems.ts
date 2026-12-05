// src/components/landing/contact/contactItems.ts
import type { ApiContactSettings } from '../../../api/settings'
import { buildWhatsAppUrl } from '../../../utils/contactSettings'
import type { ContactInfoItem } from '../landingData'

function telHref(phone: string): string | undefined {
  const digits = phone.replace(/\D/g, '')
  return digits ? `tel:${digits}` : undefined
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
      value: data.whatsapp?.trim() ?? '',
      href: buildWhatsAppUrl(data.whatsapp, data.whatsappDialCode, data.whatsappUrl),
    },
    { id: 'location', label: 'Location', value: data.location?.trim() ?? '', href: undefined },
  ]
  return items.filter(
    (item) => item.value && (item.id !== 'whatsapp' || item.href) && !hidden.has(FIELD_BY_ITEM[item.id]),
  )
}
