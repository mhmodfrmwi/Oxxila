// src/hooks/useUtilityBarPromos.ts
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  getUtilityBarSettings,
  type ApiUtilityBarPromo,
  type ApiUtilityBarSettings,
} from '../api/settings'
import type { UtilityPromo } from '../components/layout/UtilityBarPromo'
import { cmsLocaleText } from '../utils/cmsLocaleText'
import {
  getUtilityBarCache,
  setUtilityBarCache,
} from '../utils/utilityBarCache'

export { invalidateUtilityBarCache } from '../utils/utilityBarCache'

const DEFAULT_ROTATE_SECONDS = 6

async function loadUtilityBarSettings(): Promise<ApiUtilityBarSettings | null> {
  const { cachedSettings, loadPromise } = getUtilityBarCache()
  if (cachedSettings) return cachedSettings
  if (!loadPromise) {
    const promise = getUtilityBarSettings()
      .then((response) => {
        const data = response.data ?? null
        setUtilityBarCache(data, null)
        return data
      })
      .catch(() => {
        setUtilityBarCache(null, null)
        return null
      })
    setUtilityBarCache(null, promise)
    return promise
  }
  return loadPromise
}

const localeText = (en: string | undefined, ar: string | undefined, legacy: string | undefined, locale: string) =>
  cmsLocaleText({ en, ar, legacy }, locale, { crossFallback: false })

/**
 * The messages for the current language, exactly as typed in the dashboard.
 * Turned-off messages and messages with no title in this language are left out (no built-in text).
 */
export function resolvePromos(settings: ApiUtilityBarSettings | null, locale: string): UtilityPromo[] {
  return (settings?.promos ?? []).flatMap((promo: ApiUtilityBarPromo) => {
    if (promo.enabled === false) return []
    const title = localeText(promo.titleEn, promo.titleAr, promo.title, locale)
    if (!title) return []
    return { title, subtitle: localeText(promo.subtitleEn, promo.subtitleAr, promo.subtitle, locale) }
  })
}

export function useUtilityBarPromos() {
  const { i18n } = useTranslation()
  const { cachedSettings } = getUtilityBarCache()
  const [settings, setSettings] = useState<ApiUtilityBarSettings | null>(cachedSettings)

  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    void loadUtilityBarSettings().then((data) => {
      if (cancelled) return
      if (data) setSettings(data)
      else setFailed(true)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const promos = useMemo(
    () => resolvePromos(settings, i18n.language),
    [settings, i18n.language],
  )

  const rotateIntervalMs =
    (settings?.rotateIntervalSeconds ?? DEFAULT_ROTATE_SECONDS) * 1000

  // Shown until the settings say otherwise, so the bar doesn't flash.
  const enabled = settings?.enabled !== false

  return { promos, rotateIntervalMs, enabled, loading: settings === null && !failed }
}
