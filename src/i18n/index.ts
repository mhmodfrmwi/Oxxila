// src/i18n/index.ts
import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { BASENAME, counterpartUrl, saveLanguage, savedLanguage } from '../config/languagePath'
import enCommon from './locales/en/common.json'
import arCommon from './locales/ar/common.json'
import enPartner from './locales/en/partner.json'
import arPartner from './locales/ar/partner.json'
import enHub from './locales/en/hub.json'
import arHub from './locales/ar/hub.json'

export const SUPPORTED_LANGUAGES = ['en', 'ar'] as const
export type AppLanguage = (typeof SUPPORTED_LANGUAGES)[number]

/** Arabic is the primary storefront language; first visits open in Arabic. */
export const DEFAULT_LANGUAGE: AppLanguage = 'ar'

export const LANGUAGE_META: Record<
  AppLanguage,
  { labelKey: string; dir: 'ltr' | 'rtl'; nativeLabel: string }
> = {
  en: { labelKey: 'language.english', dir: 'ltr', nativeLabel: 'English' },
  ar: { labelKey: 'language.arabic', dir: 'rtl', nativeLabel: 'العربية' },
}

export function isAppLanguage(value: string | undefined | null): value is AppLanguage {
  return value === 'en' || value === 'ar'
}

export function applyDocumentLanguage(language: string) {
  const resolved: AppLanguage = isAppLanguage(language) ? language : DEFAULT_LANGUAGE
  const meta = LANGUAGE_META[resolved]
  document.documentElement.lang = resolved
  document.documentElement.dir = meta.dir
}

void i18n
  .use(initReactI18next)
  .init({
    resources: {
      en: { common: enCommon, partner: enPartner, hub: enHub },
      ar: { common: arCommon, partner: arPartner, hub: arHub },
    },
    defaultNS: 'common',
    ns: ['common', 'partner', 'hub'],
    // The /en address is English; elsewhere a saved choice wins over the Arabic default.
    lng: BASENAME ? 'en' : (savedLanguage() ?? DEFAULT_LANGUAGE),
    fallbackLng: DEFAULT_LANGUAGE,
    supportedLngs: [...SUPPORTED_LANGUAGES],
    nonExplicitSupportedLngs: true,
    interpolation: {
      escapeValue: false,
    },
  })

applyDocumentLanguage(i18n.resolvedLanguage ?? i18n.language)

i18n.on('languageChanged', (language) => {
  applyDocumentLanguage(language)
})

/** The shopper picked a language: remember it, and open this page's address in that language. */
export async function switchLanguage(language: AppLanguage) {
  saveLanguage(language)
  const url = counterpartUrl(language)
  if (url) window.location.assign(url)
  else await i18n.changeLanguage(language)
}

export default i18n
