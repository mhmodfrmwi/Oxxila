// Hooks and plain helpers for the admin phase-4 pages.
import { useCallback, useState } from 'react'
import { useToast } from '../../../../context/ToastContext'
import { ApiError } from '../../../../lib/api'
import { cn } from '../../../../lib/cn'
import { adminInputClass } from '../../ui/adminInputStyles'
import { useDateFmt, useMoneyFmt, useNumFmt, usePT } from '../hub/hooks'

export const textArea = cn(adminInputClass, 'h-auto min-h-[72px] resize-y py-2.5 leading-6')

/** Labels, number/date formatting and API error text for the phase-4 pages. */
export function useWork() {
  const { t, i18n } = usePT()
  const ar = i18n.language === 'ar'
  const money = useMoneyFmt()
  const num = useNumFmt()
  const date = useDateFmt()
  const pick = useCallback((a?: string | null, e?: string | null) => (ar ? a || e : e || a) || '', [ar])
  const err = useCallback(
    (e: unknown): string => {
      if (!(e instanceof ApiError)) return t('work.err.generic')
      const code = e.code
      const key = code ? `work.err.${code}` : ''
      if (!key || !i18n.exists(`${'partnerAdmin'}:${key}`)) return e.message || t('work.err.generic')
      const d = e.details as unknown
      let extra = ''
      if (Array.isArray(d)) {
        extra = d
          .map((x: { name?: string; need?: number; left?: number }) => (x?.name ? `${x.name}: ${t('work.err.needLeft', { need: x.need ?? 0, left: x.left ?? 0 })}` : ''))
          .filter(Boolean)
          .join('، ')
      } else if (d && typeof d === 'object') {
        const o = d as { count?: number; number?: number; places?: number; used?: number }
        if (code === 'UNDECIDED' && o.count !== undefined) extra = t('work.err.undecidedCount', { count: o.count })
        if (code === 'OVER_BUDGET' && o.places !== undefined) extra = t('work.err.budgetCovers', { n: num(o.places) })
        if (code === 'BELOW_USED' && o.used !== undefined) extra = t('work.err.budgetUsed', { v: money(o.used) })
        if (code === 'BATCH_ALREADY_OPEN' && o.number !== undefined) extra = t('work.err.openBatchNo', { n: o.number })
      }
      return extra ? `${t(key)} ${extra}` : t(key)
    },
    [t, i18n, num, money],
  )
  return { t, ar, money, num, date, pick, err, lang: i18n.language }
}

/** ISO → value for <input type="datetime-local"> in the browser's zone. */
export function toLocalInput(iso?: string | null) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}
export const fromLocalInput = (v: string) => (v ? new Date(v).toISOString() : null)

export interface PickedPartner {
  _id: string
  name: string
  code?: string
}


/** Runs an API call with a busy key, a success toast and a readable error toast. */
export function useDo(onDone?: () => void) {
  const { t, err } = useWork()
  const toast = useToast()
  const [busy, setBusy] = useState<string | null>(null)
  const run = useCallback(
    async (key: string, fn: () => Promise<unknown>, okText?: string): Promise<boolean> => {
      setBusy(key)
      try {
        await fn()
        if (okText) toast.success(okText)
        onDone?.()
        return true
      } catch (e) {
        toast.error(t('common.failed'), err(e))
        return false
      } finally {
        setBusy(null)
      }
    },
    [err, onDone, t, toast],
  )
  return { busy, run }
}

/** "2 hours ago" in the current language. */
export function ageText(iso: string, lang: string) {
  const diff = new Date(iso).getTime() - Date.now()
  if (Number.isNaN(diff)) return ''
  const rtf = new Intl.RelativeTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en', { numeric: 'auto' })
  const mins = Math.round(diff / 60000)
  if (Math.abs(mins) < 60) return rtf.format(mins, 'minute')
  const hours = Math.round(mins / 60)
  if (Math.abs(hours) < 48) return rtf.format(hours, 'hour')
  return rtf.format(Math.round(hours / 24), 'day')
}

/** '' = no limit (null); undefined = not a number the server takes. */
export const parseBudget = (text: string): number | null | undefined => {
  if (text.trim() === '') return null
  const n = Number(text)
  return Number.isFinite(n) && n >= 0 ? n : undefined
}
