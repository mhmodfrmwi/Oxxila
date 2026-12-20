import { useEffect, useState } from 'react'
import { getContactSettings } from '../api/settings'
import { fetchCached } from '../lib/requestCache'
import { buildWhatsAppUrl } from '../utils/contactSettings'

/** Link to the store's WhatsApp, or `null` while loading, when hidden, or when no number is set. */
export function useWhatsAppSupport() {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let active = true
    fetchCached('contact-settings', async () => (await getContactSettings()).data!, 5 * 60_000)
      .then((c) => {
        if (!active || !c.whatsapp || c.hiddenFields?.includes('whatsapp')) return
        setUrl(buildWhatsAppUrl(c.whatsapp, c.whatsappDialCode || undefined, c.whatsappUrl) ?? null)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])
  return url
}
