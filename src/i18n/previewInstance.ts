// src/i18n/previewInstance.ts
import { createInstance, type i18n as I18nInstance } from 'i18next'
import type { AppLanguage } from './index'

const cache = new Map<AppLanguage, I18nInstance>()

/**
 * A stand-alone i18next instance fixed to one language, sharing the app's translations.
 * Used to draw storefront previews in EN or AR without touching the admin's own language
 * (no language detector, so nothing is written to storage).
 */
export function getPreviewI18n(base: I18nInstance, language: AppLanguage): I18nInstance {
  const existing = cache.get(language)
  if (existing) return existing

  const instance = createInstance()
  void instance.init({
    resources: base.store.data,
    lng: language,
    fallbackLng: base.options.fallbackLng,
    ns: base.options.ns,
    defaultNS: base.options.defaultNS,
    interpolation: { escapeValue: false },
    initAsync: false,
  })
  cache.set(language, instance)
  return instance
}
