// Hooks and helpers for the admin partners-hub pages.
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiError, type ApiResponse } from '../../../../lib/api'
import { usePartnerRequest } from '../../../../hooks/usePartnerRequest'
import { formatMoney } from '../../../../utils/formatProductPrice'
import type { PartnerTabKey } from '../../../../types/partnerAdmin'
import { NS } from './i18n'

export { NS }
export const TAB_KEYS: PartnerTabKey[] = ['campaigns', 'challenges', 'pr', 'deliveries', 'levels']

export function usePT() {
  return useTranslation(NS)
}

/** Loads something from the API; reload() runs it again. `error` is the message, hidden while a reload runs. */
export function useApi<T>(load: (signal: AbortSignal) => Promise<ApiResponse<T>>, deps: unknown[]) {
  const { data, loading, error, reload, setData } = usePartnerRequest(load, deps)
  const message = error == null || loading ? null : error instanceof ApiError ? error.message : 'error'
  return { data, loading, error: message, reload, setData }
}

export function useMoneyFmt() {
  const { i18n } = useTranslation()
  return useCallback((v: number) => formatMoney(v, i18n.language), [i18n.language])
}

export function useNumFmt() {
  return useCallback((v: number) => new Intl.NumberFormat('en-US').format(v), [])
}

export function useDateFmt() {
  const { i18n } = useTranslation()
  return useCallback(
    (iso?: string | null, withTime = false) => {
      if (!iso) return '—'
      const d = new Date(iso)
      if (Number.isNaN(d.getTime())) return '—'
      return d.toLocaleString(i18n.language === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' })
    },
    [i18n.language],
  )
}

export function tierLabel(tier: { nameAr?: string; nameEn?: string; key?: string } | string | null | undefined, lang: string) {
  if (!tier) return '—'
  if (typeof tier === 'string') return tier
  return (lang === 'ar' ? tier.nameAr : tier.nameEn) || tier.nameAr || tier.nameEn || tier.key || '—'
}

export const selectLikeClass =
  'h-10 rounded-xl border border-primary-text/10 bg-primary-text/[0.04] px-3 text-sm text-primary-text focus:border-accent/60 focus:outline-none focus:ring-2 focus:ring-accent/25'

export function errMsg(e: unknown) {
  return e instanceof ApiError ? e.message : undefined
}

