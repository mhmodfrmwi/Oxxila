import type { TFunction } from 'i18next'
import { ApiError } from '../lib/api'
import type { PartnerDiscount } from '../types/partnerHub'

/** "10%" or "50 EGP". */
export const discountLabel = (t: TFunction<'hub'>, d: PartnerDiscount) =>
  d.type === 'percentage' ? `${d.value}%` : t('money', { amount: d.value.toLocaleString('en-US') })

export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? ''

/** Store dates read in the reader's language with Latin digits. */
export const formatDay = (value: string | Date, language: string, options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' }) =>
  new Intl.DateTimeFormat(language.startsWith('ar') ? 'ar-EG-u-nu-latn' : 'en-GB', options).format(new Date(value))

export const formatAgo = (value: string, language: string) => {
  const minutes = Math.round((new Date(value).getTime() - Date.now()) / 60_000)
  const rtf = new Intl.RelativeTimeFormat(language.startsWith('ar') ? 'ar-EG-u-nu-latn' : 'en', { numeric: 'auto' })
  if (Math.abs(minutes) < 60) return rtf.format(minutes, 'minute')
  if (Math.abs(minutes) < 60 * 24) return rtf.format(Math.round(minutes / 60), 'hour')
  return rtf.format(Math.round(minutes / 60 / 24), 'day')
}

const CODES = [
  'CLOSED', 'ADMIN_ACCOUNT', 'ALREADY_PARTNER', 'SUSPENDED', 'PENDING', 'REAPPLY_LATER', 'TOO_MANY', 'EMAIL_TAKEN',
  'CODE_TAKEN', 'ANSWERED', 'INACTIVE', 'NOT_PARTNER', 'EMAIL_FAILED', 'SAME_PASSWORD',
] as const

/** What went wrong, in the reader's language. Unknown reasons fall back to a general line. */
export function hubError(t: TFunction<'hub'>, error: unknown, language: string): string {
  if (!(error instanceof ApiError)) return t('errors.network')
  const code = CODES.find((c) => c === error.code)
  if (!code) return t('errors.general')
  const reapplyAt = error.details?.reapplyAt
  return t(`errors.${code}`, { date: typeof reapplyAt === 'string' ? formatDay(reapplyAt, language) : '' })
}

/**
 * A link someone typed in their application. Only http(s) links come out, whatever was written:
 * "@name" → the profile, "instagram.com/x" → the same with https.
 */
export function outsideLink(value: string, profileBase?: string): string | null {
  const text = value.trim()
  if (!text) return null
  const handle = /^@?([\w.]+)$/.exec(text)?.[1]
  const candidate = profileBase && handle && !/\.(com|net|me|eg)$/i.test(handle)
    ? `${profileBase}${handle}`
    : /^https?:\/\//i.test(text) ? text : `https://${text}`
  try {
    const url = new URL(candidate)
    return /^https?:$/.test(url.protocol) && url.hostname.includes('.') ? url.toString() : null
  } catch {
    return null
  }
}

/** 27 governorates: [value saved with the application, English name]. */
export const GOVERNORATES: readonly (readonly [string, string])[] = [
  ['القاهرة', 'Cairo'], ['الجيزة', 'Giza'], ['الإسكندرية', 'Alexandria'], ['القليوبية', 'Qalyubia'],
  ['الدقهلية', 'Dakahlia'], ['الشرقية', 'Sharqia'], ['الغربية', 'Gharbia'], ['المنوفية', 'Monufia'],
  ['البحيرة', 'Beheira'], ['كفر الشيخ', 'Kafr El Sheikh'], ['دمياط', 'Damietta'], ['بورسعيد', 'Port Said'],
  ['الإسماعيلية', 'Ismailia'], ['السويس', 'Suez'], ['الفيوم', 'Faiyum'], ['بني سويف', 'Beni Suef'],
  ['المنيا', 'Minya'], ['أسيوط', 'Asyut'], ['سوهاج', 'Sohag'], ['قنا', 'Qena'], ['الأقصر', 'Luxor'],
  ['أسوان', 'Aswan'], ['البحر الأحمر', 'Red Sea'], ['مطروح', 'Matrouh'], ['الوادي الجديد', 'New Valley'],
  ['شمال سيناء', 'North Sinai'], ['جنوب سيناء', 'South Sinai'],
]

/** 01xxxxxxxxx from any usual spelling: +20 10…, 0020…, Arabic digits, spaces. */
export function mobileDigits(value: string) {
  const digits = value.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/\D/g, '')
  return digits.replace(/^(00)?20(?=1)/, '0')
}

export const isEgyptMobile = (value: string) => /^01[0125]\d{8}$/.test(mobileDigits(value))

/** "ن ف": spaced, so Arabic letters do not join into a word. */
export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return [parts[0], parts.length > 1 ? parts.at(-1) : ''].map((p) => p?.charAt(0).toUpperCase()).filter(Boolean).join(' ') || '?'
}

/** Applications store the Arabic name. */
/** A governorate in the page language, whether it was saved in Arabic or in English (any case, e.g. «cairo»). */
export const governorateName = (value: string, language: string) => {
  const key = value.trim().toLowerCase()
  const row = GOVERNORATES.find(([ar, en]) => ar === value.trim() || en.toLowerCase() === key)
  return row ? (language.startsWith('ar') ? row[0] : row[1]) : value
}

/** The made-up address of a Facebook account that shared none; it cannot receive mail. */
export const isPlaceholderEmail = (email: string | undefined) => !email || /@oauth\./i.test(email)
