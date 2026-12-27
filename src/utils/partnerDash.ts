// src/utils/partnerDash.ts — numbers, names and messages of the partner dashboard.
import type { TFunction } from 'i18next'
import { ApiError } from '../lib/api'
import type { LevelTier, MoneyRow, PayoutMethod, PayoutType } from '../types/partnerDash'
import { PARTNERS_CHALLENGES_PATH } from '../config/routes'
import { formatDay } from './partnerHub'

/** "1,760 ج" / "EGP 1,760.5" — Latin digits, up to two decimals. */
export const egp = (t: TFunction<'hub'>, value: number) =>
  t('money', { amount: value.toLocaleString('en-US', { maximumFractionDigits: 2 }) })

export const num = (value: number) => value.toLocaleString('en-US')

export const tierName = (tier: { nameAr: string; nameEn: string } | null | undefined, language: string) =>
  !tier ? '' : language.startsWith('ar') ? tier.nameAr : tier.nameEn

export const isArabic = (language: string) => language.startsWith('ar')

const MONTHS = { ar: 'ar-EG-u-nu-latn', en: 'en-GB' } as const
/** "2026-12" → "ديسمبر" */
export const monthLabel = (key: string, language: string) =>
  new Intl.DateTimeFormat(MONTHS[isArabic(language) ? 'ar' : 'en'], { month: 'long', timeZone: 'UTC' }).format(new Date(`${key}-15T12:00:00Z`))

export const timeOfDay = (value: string, language: string) =>
  new Intl.DateTimeFormat(MONTHS[isArabic(language) ? 'ar' : 'en'], { hour: 'numeric', minute: '2-digit' }).format(new Date(value))

export const dayLabel = (value: string | null | undefined, language: string) => (value ? formatDay(value, language) : '')

/** A round ends at midnight: its last day is the day before. */
export const lastDayLabel = (end: string, language: string) => dayLabel(new Date(new Date(end).getTime() - 1).toISOString(), language)

/** The first letter of the name, for the round avatar. */
export const firstLetter = (name: string) => (name.trim()[0] ?? '').toUpperCase()

/** What a challenge asks for, in words. */
export const challengeUnit = (t: TFunction<'hub'>, metric: string, value: number) =>
  metric === 'sales' ? egp(t, value) : t(metric === 'newCustomers' ? 'pHome.unitCustomers' : metric === 'content' ? 'pHome.unitPosts' : 'pHome.unitOrders', { count: value })

export const rowHeading = (t: TFunction<'hub'>, row: MoneyRow, language: string) => {
  switch (row.type) {
    case 'order': return t('pMoney.rowOrder', { ref: row.orderRef ?? '' })
    case 'challenge': return t('pMoney.rowChallenge', { name: row.challenge ? (isArabic(language) ? row.challenge.nameAr : row.challenge.nameEn) : '' })
    case 'campaign': return t('pMoney.rowCampaign', { name: row.campaign ? (isArabic(language) ? row.campaign.nameAr : row.campaign.nameEn) : '' })
    case 'reversal': return t('pMoney.rowReversal')
    case 'bonus': return t('pMoney.rowBonus')
    case 'deduction': return t('pMoney.rowDeduction')
    default: return t('pMoney.rowWithdrawal')
  }
}

export const sortTiers = (tiers: LevelTier[]) => [...tiers].sort((a, b) => a.minMonthlySales - b.minMonthlySales)

const CODES = [
  'NO_METHOD', 'METHOD_NEW', 'BELOW_MINIMUM', 'ABOVE_BALANCE', 'OPEN_REQUEST', 'WRONG_PASSWORD', 'SAME_PASSWORD',
  'NO_PASSWORD', 'TOO_MANY', 'NOT_PARTNER', 'BAD_ACCOUNT', 'ACCOUNT_TAKEN', 'EMAIL_TAKEN', 'EMAIL_BAD', 'EMAIL_TYPO',
] as const

/** A friendly line for what the dashboard API said no to. */
export function dashError(t: TFunction<'hub'>, error: unknown, language: string): string {
  if (!(error instanceof ApiError)) return t('errors.network')
  const code = CODES.find((c) => c === error.code)
  if (error.statusCode === 429) return t('pErr.TOO_MANY')
  if (!code) return error.statusCode === 400 && error.message ? t('pErr.invalid') : t('errors.general')
  const d = error.details ?? {}
  return t(`pErr.${code}`, {
    email: typeof d.suggestion === 'string' ? d.suggestion : '',
    min: typeof d.min === 'number' ? num(d.min) : '',
    available: typeof d.available === 'number' ? num(d.available) : '',
    date: typeof d.usableAt === 'string' ? `${dayLabel(d.usableAt, language)} ${timeOfDay(d.usableAt, language)}` : '',
  })
}

/** A new payout method works 24 hours after it was added. */
export const isWaiting = (method: Pick<PayoutMethod, 'usableAt'>, now: number) => new Date(method.usableAt).getTime() > now

export const last4 = (account: string) => account.replace(/\s/g, '').slice(-4)

export const methodLabel = (t: TFunction<'hub'>, m: { type: PayoutType; bankName?: string }) =>
  m.type === 'bank' && m.bankName ? m.bankName : t(`pMoney.method.${m.type}`)

export const daysTo = (value: string, now: number) => Math.max(0, Math.ceil((new Date(value).getTime() - now) / 86_400_000))

// ── Challenges ──

export const rewardText = (t: TFunction<'hub'>, type: 'cash' | 'boost' | 'points', value: number) =>
  type === 'cash' ? egp(t, value) : type === 'boost' ? t('pHome.rewardBoost', { value: `\u2066+${value}%\u2069` }) : t('pHome.rewardPoints', { value: num(value) })

export const challengeName = (c: { nameAr: string; nameEn: string }, language: string) => (isArabic(language) ? c.nameAr : c.nameEn)

/** "باقي يومين وساعة" from a number of seconds. */
export function timeLeft(t: TFunction<'hub'>, seconds: number): string {
  if (seconds <= 0) return t('pChal.left.over')
  const d = Math.floor(seconds / 86_400)
  const h = Math.floor((seconds % 86_400) / 3600)
  const m = Math.max(1, Math.ceil((seconds % 3600) / 60))
  const D = t('pChal.left.days', { count: d })
  const H = t('pChal.left.hours', { count: h })
  const M = t('pChal.left.minutes', { count: m })
  if (d >= 1) return h ? t('pChal.left.two', { a: D, b: H }) : t('pChal.left.one', { a: D })
  if (h >= 1) return m < 60 ? t('pChal.left.two', { a: H, b: M }) : t('pChal.left.one', { a: H })
  return t('pChal.left.one', { a: M })
}

export const challengePath = (id: string) => `${PARTNERS_CHALLENGES_PATH}/${id}`
