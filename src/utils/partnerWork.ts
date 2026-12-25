// src/utils/partnerWork.ts — wording, links and errors of the campaigns / products pages.
import type { TFunction } from 'i18next'
import { PARTNERS_CAMPAIGNS_PATH, PARTNERS_PRODUCTS_PATH } from '../config/routes'
import { ApiError } from '../lib/api'
import type { BilingualLine, MyWorkRow, NextKind, WorkCard, WorkDetail, WorkMine, WorkType } from '../types/partnerWork'
import { dayLabel, egp, isArabic, num } from './partnerDash'
import { mobileDigits } from './partnerHub'

const seg = (type: WorkType) => (type === 'campaign' ? 'c' : 'b')

export const workPath = (type: WorkType, id: string) => `${PARTNERS_CAMPAIGNS_PATH}/${seg(type)}/${id}`
export const workStatusPath = (type: WorkType, id: string) => `${workPath(type, id)}/status`
export const workInvitePath = (type: WorkType, id: string) => `${workPath(type, id)}/invite`
export const workApplyPath = (id: string) => `${workPath('batch', id)}/apply`
export const MY_WORK_PATH = `${PARTNERS_CAMPAIGNS_PATH}?tab=mine`
export const trackPath = (orderId: string) => `${PARTNERS_PRODUCTS_PATH}/track/${orderId}`
export const giftPath = (id: string) => `${PARTNERS_PRODUCTS_PATH}/gift/${id}`

/** A line that may come as plain text or as an `{ ar, en }` pair. */
export const lineText = (line: string | BilingualLine, language: string) =>
  typeof line === 'string' ? line : isArabic(language) ? line.ar || line.en : line.en || line.ar

export const lines = (list: (string | BilingualLine)[] | undefined, language: string) =>
  (list ?? []).map((x) => lineText(x, language)).filter(Boolean)

/** The server picks the language, but the partner can switch it on the page. */
export const cardTitle = (card: { title: string; titleAr?: string; titleEn?: string }, language: string) =>
  (isArabic(language) ? card.titleAr : card.titleEn) || card.title
export const cardDesc = (card: { desc: string; descAr?: string; descEn?: string }, language: string) =>
  (isArabic(language) ? card.descAr : card.descEn) || card.desc

/** The batch is shown as a campaign with its own wording; its admin title is never shown. */
export const workTitle = (t: TFunction<'hub'>, card: WorkCard, language: string) =>
  card.type === 'batch' ? cardTitle(card, language) || t('pWork.batch.title') : cardTitle(card, language)
export const workDesc = (t: TFunction<'hub'>, card: WorkCard, language: string) =>
  card.type === 'batch' ? cardDesc(card, language) || t('pWork.batch.text') : cardDesc(card, language)

/** "150 ج + الكلينزر" · "منتج تختاره من 3" */
export function rewardLine(t: TFunction<'hub'>, card: Pick<WorkCard, 'type' | 'reward'>): string {
  const { cash, bundle, productChoice } = card.reward
  if (card.type === 'batch') return t('pWork.rewardChoice', { count: productChoice || 3 })
  const products = bundle.map((b) => (b.qty > 1 ? `${b.name} × ${b.qty}` : b.name)).join(t('listSep'))
  if (cash > 0 && products) return `${egp(t, cash)} + ${products}`
  return cash > 0 ? egp(t, cash) : products
}

export const hasBundle = (card: Pick<WorkCard, 'type' | 'reward'>) => card.type === 'batch' || card.reward.bundle.length > 0

export function statusText(t: TFunction<'hub'>, status: string): string {
  return t(`pWork.status.${status}`, { defaultValue: status })
}

export const statusTone = (status: string): 'ok' | 'wa' | 'gr' | 'no' | undefined => {
  if (status === 'accepted' || status === 'done') return 'ok'
  if (status === 'applied' || status === 'next' || status === 'invited') return 'wa'
  if (status === 'declined') return 'no'
  if (status === 'withdrawn' || status === 'invite_declined' || status === 'expired' || status === 'cancelled') return 'gr'
  return undefined
}

/** "آخر حاجة" column. */
export function nextText(t: TFunction<'hub'>, next: MyWorkRow['next'], language: string): string {
  if (!next) return ''
  const kind: NextKind = next.kind
  return t(`pWork.next.${kind}`, { date: dayLabel(next.at, language) })
}

export const orderId = (mine: Pick<WorkMine, 'order'> | null | undefined): string | null => {
  const order = mine?.order
  if (!order) return null
  return typeof order === 'string' ? order : order._id
}

/** The product the partner picked, from the entry and the detail's product list. */
export function pickedProduct(detail: WorkDetail, mine: WorkMine | null) {
  const p = mine?.product
  if (!p) return null
  const id = typeof p === 'string' ? p : p._id
  const found = detail.products.find((x) => x._id === id)
  if (found) return { name: found.name, image: found.image }
  return typeof p === 'string' ? null : { name: p.name, image: p.image ?? null }
}

export const productName = (p: { name: string; nameAr?: string; nameEn?: string }, language: string) =>
  (isArabic(language) ? p.nameAr : p.nameEn) || p.name

/** The line "ريل واحد، من 15 لـ 45 ثانية". */
export function contentLine(t: TFunction<'hub'>, detail: WorkDetail): string {
  const c = detail.content
  if (!c) return ''
  if (detail.type === 'batch') return c.min ? t('pWork.format.' + c.min) : ''
  const types = (c.types ?? []).map((x) => t(`pWork.type.${x}`)).join(t('pWork.or'))
  const count = c.count ?? 1
  const head = types && count > 1 ? t('pWork.contentCount', { count, types }) : types
  const secs = c.minSeconds && c.maxSeconds ? t('pWork.seconds', { min: num(c.minSeconds), max: num(c.maxSeconds) }) : ''
  return [head, secs].filter(Boolean).join(t('listSep'))
}

/** What a sales campaign asks for. */
export function salesLine(t: TFunction<'hub'>, detail: WorkDetail): string {
  const s = detail.sales
  if (!s) return ''
  return t(s.metric === 'sales' ? 'pWork.salesMoney' : 'pWork.salesOrders', { count: s.target, amount: egp(t, s.target), days: s.days })
}

export const phoneProblem = (t: TFunction<'hub'>, value: string): string => {
  const digits = mobileDigits(value)
  if (digits.length !== 11) return t('pWork.addr.phoneShort')
  if (!/^01[0125]/.test(digits)) return t('pWork.addr.phoneStart')
  return ''
}

const CODES = [
  'ALREADY_IN', 'CLOSED', 'NOT_ALLOWED', 'PRODUCT_NOT_IN_BATCH', 'INVITE_EXPIRED', 'ALREADY_SHIPPED', 'SUSPENDED',
  'PR_STOCK_SHORT', 'NO_ADDRESS', 'NOT_PARTNER', 'ACCOUNTS_REQUIRED',
] as const

/** A friendly line for what the campaigns API said no to. */
export function workError(t: TFunction<'hub'>, error: unknown): string {
  if (!(error instanceof ApiError)) return t('errors.network')
  if (error.statusCode === 429) return t('pErr.TOO_MANY')
  const code = CODES.find((c) => c === error.code)
  if (code) return t(`pWork.err.${code}`, { defaultValue: t('errors.general') })
  return error.statusCode === 400 ? t('pErr.invalid') : t('errors.general')
}

export const isGone = (error: unknown) => {
  const status = (error as { statusCode?: number } | null)?.statusCode
  return status !== undefined && status >= 400 && status < 500
}

/** "باقي 7 أيام" / "آخر يوم". */
export function daysChip(t: TFunction<'hub'>, days: number | null): string | null {
  if (days === null) return null
  return days <= 0 ? t('pWork.lastDay') : t('pWork.daysLeft', { count: days })
}
