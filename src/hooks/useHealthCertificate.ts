// src/hooks/useHealthCertificate.ts
import { useEffect, useState } from 'react'
import { getCertificateSettings, type ApiCertificateSettings } from '../api/settings'

/** The Ministry of Health certificate uploaded from the dashboard (null while loading / when unset). */
export function useHealthCertificate() {
  const [certificate, setCertificate] = useState<ApiCertificateSettings | null>(null)

  useEffect(() => {
    let cancelled = false
    getCertificateSettings()
      .then((response) => {
        // Hidden when no file is uploaded or the dashboard switch is off.
        if (!cancelled && response.data?.fileUrl?.trim() && response.data.enabled !== false) {
          setCertificate(response.data)
        }
      })
      .catch(() => {
        // Optional content: if it can't be loaded the button simply stays hidden.
      })
    return () => {
      cancelled = true
    }
  }, [])

  return certificate
}

export function isPdfUrl(url: string) {
  return /\.pdf(\?|#|$)/i.test(url)
}
