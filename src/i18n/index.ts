// src/i18n/index.ts
import i18n, { type Resource } from 'i18next'
import { initReactI18next } from 'react-i18next'
import { BASENAME, counterpartUrl, saveLanguage, savedLanguage } from '../config/languagePath'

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

type Texts = Record<string, object>
/** shop: every page. partners: the partner programme pages. admin: the dashboard. */
export type TextGroup = 'shop' | 'partners' | 'admin'

// One file per language and group, so a shopper downloads the storefront in one language only.
const FILES: Record<AppLanguage, Record<TextGroup, () => Promise<{ default: Texts }>>> = {
  ar: {
    shop: () => import('./texts/shop.ar'),
    partners: () => import('./texts/partners.ar'),
    admin: () => import('./texts/admin.ar'),
  },
  en: {
    shop: () => import('./texts/shop.en'),
    partners: () => import('./texts/partners.en'),
    admin: () => import('./texts/admin.en'),
  },
}

const added = new Set<string>()
const groupsInUse = new Set<TextGroup>(['shop'])

async function addTexts(language: AppLanguage, group: TextGroup) {
  const id = `${language}.${group}`
  if (added.has(id)) return
  const { default: texts } = await FILES[language][group]()
  for (const [namespace, keys] of Object.entries(texts)) i18n.addResourceBundle(language, namespace, keys, true, true)
  added.add(id)
}

// The /en address is English; elsewhere a saved choice wins over the Arabic default.
const startLanguage: AppLanguage = BASENAME ? 'en' : (savedLanguage() ?? DEFAULT_LANGUAGE)

/** Settles once the storefront's texts are in place; nothing is drawn before it. */
export const i18nReady = FILES[startLanguage].shop().then(async ({ default: texts }) => {
  added.add(`${startLanguage}.shop`)
  await i18n.use(initReactI18next).init({
    resources: { [startLanguage]: texts } as Resource,
    defaultNS: 'common',
    ns: ['common', 'partner', 'hub'],
    lng: startLanguage,
    fallbackLng: DEFAULT_LANGUAGE,
    supportedLngs: [...SUPPORTED_LANGUAGES],
    nonExplicitSupportedLngs: true,
    initAsync: false,
    interpolation: {
      escapeValue: false,
    },
  })
  applyDocumentLanguage(i18n.resolvedLanguage ?? i18n.language)
  i18n.on('languageChanged', (language) => {
    applyDocumentLanguage(language)
  })
})

/** Before a page of this group is shown. The dashboard previews both languages, so it gets everything in both. */
export async function loadTexts(group: Exclude<TextGroup, 'shop'>) {
  await i18nReady
  groupsInUse.add(group)
  if (group === 'admin') {
    await Promise.all(SUPPORTED_LANGUAGES.flatMap((language) => (['shop', 'partners', 'admin'] as const).map((each) => addTexts(language, each))))
  } else {
    await addTexts(isAppLanguage(i18n.language) ? i18n.language : DEFAULT_LANGUAGE, group)
  }
}

/** The shopper picked a language: remember it, and open this page's address in that language. */
export async function switchLanguage(language: AppLanguage) {
  saveLanguage(language)
  const url = counterpartUrl(language)
  if (url) {
    window.location.assign(url)
    return
  }
  await Promise.all([...groupsInUse].map((group) => addTexts(language, group)))
  await i18n.changeLanguage(language)
}

export default i18n
