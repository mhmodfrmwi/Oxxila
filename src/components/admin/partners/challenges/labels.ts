// Label helpers for the admin challenge pages.
import { useCallback } from 'react'
import type { ChDef, ChLevel, ChMetric, ChPeriod } from '../../../../types/partnerAdmin'
import { useMoneyFmt, useNumFmt, usePT } from '../hub/hooks'

type Named = { nameAr?: string; nameEn?: string }

export function useChLabels() {
  const { t, i18n } = usePT()
  const money = useMoneyFmt()
  const num = useNumFmt()
  const ar = i18n.language === 'ar'
  const name = useCallback((d: Named) => (ar ? d.nameAr || d.nameEn : d.nameEn || d.nameAr) || '—', [ar])
  const unit = useCallback(
    (metric: ChMetric, n: number) => {
      if (metric === 'sales') return money(n)
      if (metric === 'newCustomers') return t(n === 1 ? 'ch.unit.customer' : 'ch.unit.customers', { n: num(n) })
      if (metric === 'content') return t(n === 1 ? 'ch.unit.contentOne' : 'ch.unit.content', { n: num(n) })
      return t(n === 1 ? 'ch.unit.order' : 'ch.unit.orders', { n: num(n) })
    },
    [t, money, num],
  )
  const reward = useCallback(
    (l: Pick<ChLevel, 'rewardType' | 'value'>) => t(`ch.reward.${l.rewardType}`, { value: num(l.value) }),
    [t, num],
  )
  const levelsText = useCallback(
    (d: Pick<ChDef, 'levels' | 'metric'>) => d.levels.map((l) => `${unit(d.metric, l.target)} ← ${reward(l)}`),
    [unit, reward],
  )
  return { t, name, unit, reward, levelsText, money, num }
}


/** "Sat 12 – Fri 18 Dec" style label of a round. */
export function useRoundLabel() {
  const { i18n } = usePT()
  const loc = i18n.language === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB'
  return useCallback(
    (period: ChPeriod, start: string, end: string) => {
      const s = new Date(start)
      // `end` is the exclusive end of the window; show the last day it covers.
      const e = new Date(new Date(end).getTime() - 1)
      if (Number.isNaN(s.getTime())) return '—'
      const tz = { timeZone: 'Africa/Cairo' } as const
      if (period === 'day') return s.toLocaleDateString(loc, { ...tz, weekday: 'long', day: 'numeric', month: 'long' })
      if (period === 'month') return s.toLocaleDateString(loc, { ...tz, month: 'long', year: 'numeric' })
      const a = s.toLocaleDateString(loc, { ...tz, day: 'numeric', month: 'short' })
      const b = e.toLocaleDateString(loc, { ...tz, day: 'numeric', month: 'short' })
      return `${a} – ${b}`
    },
    [loc],
  )
}

