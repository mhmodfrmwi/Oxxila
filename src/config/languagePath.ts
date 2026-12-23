// src/config/languagePath.ts: the English store lives under /en, the Arabic one on the plain path,
// so search engines see two pages. Read once at start: changing it means loading the other address.
import { STORAGE_KEYS } from './storage'

const EN_PREFIX = '/en'
const hasEnPrefix = (path: string) => path === EN_PREFIX || path.startsWith(`${EN_PREFIX}/`)

/** Router basename: '/en' on the English store, '' elsewhere. */
export const BASENAME = typeof window !== 'undefined' && hasEnPrefix(window.location.pathname) ? EN_PREFIX : ''

/** Route path ('/shop') → address-bar path ('/en/shop'). For links the router does not handle. */
export const toUrlPath = (path: string) => (BASENAME && path === '/' ? BASENAME : `${BASENAME}${path}`)

/** Address-bar path → route path, for code that reads window.location itself. */
export function currentRoutePath(): string {
  const { pathname } = window.location
  return hasEnPrefix(pathname) ? pathname.slice(EN_PREFIX.length) || '/' : pathname
}

/** The dashboards keep one address and switch language in place (same rule in index.html). */
const isDashboard = (path: string) => /^\/(admin|partners\/app)(\/|$)/.test(path)

export function savedLanguage(): 'ar' | 'en' | null {
  try {
    const value = localStorage.getItem(STORAGE_KEYS.language)
    return value === 'ar' || value === 'en' ? value : null
  } catch {
    return null
  }
}

export function saveLanguage(language: 'ar' | 'en') {
  try {
    localStorage.setItem(STORAGE_KEYS.language, language)
  } catch {
    // Storage blocked: the address still carries the language.
  }
}

/** This page's address in the other language, or null when it switches in place. */
export function counterpartUrl(language: 'ar' | 'en'): string | null {
  const path = currentRoutePath()
  const { search, hash } = window.location
  if (language === 'ar') return BASENAME ? `${path}${search}${hash}` : null
  if (BASENAME || isDashboard(path)) return null
  return `${EN_PREFIX}${path === '/' ? '' : path}${search}${hash}`
}
