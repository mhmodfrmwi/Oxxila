// What a partner's link and code brought: visits, visitors, bags, orders, and why each order is or is not theirs.
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getPartnerTracking } from '../../../../api/partnerAdmin'
import type { PartnerTracking } from '../../../../types/partnerAdmin'
import { DataTable, ErrorBlock, KpiCard, LoadingBlock, PartnerLink, SectionCard, Segmented, StatusBadge, type DataTableColumn } from './kit'
import { useApi, useDateFmt, useMoneyFmt, useNumFmt, usePT } from './hooks'

type Days = '7' | '30' | '90'
type Source = PartnerTracking['sources'][number]
type Sale = PartnerTracking['list'][number]

export function PartnerTrackingTab({ id }: { id: string }) {
  const { t } = usePT()
  const { t: h } = useTranslation('hub')
  const num = useNumFmt()
  const money = useMoneyFmt()
  const date = useDateFmt()
  const [days, setDays] = useState<Days>('30')
  const { data, error, reload } = useApi((signal) => getPartnerTracking(id, days, { signal }), [id, days])

  if (error && !data) return <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>
  if (!data) return <LoadingBlock />

  const { totals, rules } = data
  const percent = (value: number | null) => (value === null ? '—' : <bdi dir="ltr">{value}%</bdi>)
  const via = (key: string) => h(`share.via.${key}`)
  // Visitors are known only since they started being counted; older visits are a number alone.
  const people = (row: { visits: number; visitors: number }, value: number) => (row.visits > 0 && row.visitors === 0 ? '—' : num(value))

  const sourceCols: DataTableColumn<Source>[] = [
    { id: 'via', header: t('tracking.col.via'), cell: (r) => <b className="font-semibold">{via(r.via)}</b> },
    { id: 'visits', header: t('tracking.visits'), className: 'tabular-nums', cell: (r) => num(r.visits) },
    { id: 'visitors', header: t('tracking.visitors'), className: 'tabular-nums', cell: (r) => people(r, r.visitors) },
    { id: 'carts', header: t('tracking.carts'), className: 'tabular-nums', cell: (r) => people(r, r.carts) },
    { id: 'buyers', header: t('tracking.buyers'), className: 'tabular-nums', cell: (r) => people(r, r.buyers) },
    { id: 'conversion', header: t('tracking.conversion'), className: 'tabular-nums', cell: (r) => percent(r.conversion) },
    { id: 'orders', header: t('tracking.orders'), className: 'tabular-nums', cell: (r) => num(r.orders) },
  ]
  const saleCols: DataTableColumn<Sale>[] = [
    { id: 'order', header: t('tracking.col.order'), cell: (r) => <span className="pa-mono font-semibold">{r.orderRef}</span> },
    { id: 'date', header: t('tracking.col.date'), cell: (r) => date(r.createdAt) },
    { id: 'sales', header: t('tracking.col.sales'), className: 'tabular-nums', cell: (r) => money(r.sales) },
    { id: 'via', header: t('tracking.col.via'), cell: (r) => (r.via ? via(r.via) : '—') },
    { id: 'click', header: t('tracking.col.click'), cell: (r) => (r.clickAt ? date(r.clickAt, true) : '—') },
    {
      id: 'winner',
      header: t('tracking.col.winner'),
      cell: (r) => (
        <span className="flex flex-wrap gap-1.5">
          {r.mine ? <StatusBadge tone="ok">{t('tracking.mine')}</StatusBadge> : r.reason === 'link_expired' ? <StatusBadge>{t('tracking.nobody')}</StatusBadge> : r.other ? <PartnerLink id={r.other._id} name={r.other.name} /> : <StatusBadge>{t('tracking.another')}</StatusBadge>}
          {r.self && <StatusBadge tone="warn">{t('tracking.self')}</StatusBadge>}
          {r.cancelled && <StatusBadge tone="danger">{t('tracking.cancelled')}</StatusBadge>}
        </span>
      ),
    },
    { id: 'reason', header: t('tracking.col.reason'), cell: (r) => <span className="text-sm">{t(`tracking.${r.mine || r.reason === 'link_expired' ? 'reason' : 'lost'}.${r.reason}`)}</span> },
  ]

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-primary-text/60">
          {rules.windowDays > 0 ? t('tracking.rule', { count: rules.windowDays }) : t('tracking.ruleOff')} {rules.windowDays > 0 && t(`tracking.winner.${rules.winner}`)}
        </p>
        <Segmented<Days> label={t('tracking.period')} value={days} onChange={setDays} options={(['7', '30', '90'] as const).map((value) => ({ value, label: t(`tracking.days.${value}`) }))} />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <KpiCard label={t('tracking.visits')} value={num(totals.visits)} note={t('tracking.visitsNote')} />
        <KpiCard label={t('tracking.visitors')} value={people(totals, totals.visitors)} note={t('tracking.visitorsNote')} />
        <KpiCard label={t('tracking.carts')} value={people(totals, totals.carts)} note={t('tracking.cartsNote')} />
        <KpiCard label={t('tracking.conversion')} value={percent(totals.conversion)} note={t('tracking.conversionNote', { count: totals.buyers })} />
        <KpiCard label={t('tracking.orders')} value={num(totals.orders)} note={t('tracking.ordersNote')} className="max-lg:col-span-2" />
      </div>
      <SectionCard title={t('tracking.sources')} subtitle={t('tracking.sourcesHint')}>
        <DataTable flat columns={sourceCols} rows={data.sources} getRowId={(r) => r.via} emptyTitle={t('tracking.sourcesEmpty')} minWidth="680px" />
      </SectionCard>
      <SectionCard title={t('tracking.list')} subtitle={t('tracking.listHint')}>
        <DataTable flat columns={saleCols} rows={data.list} getRowId={(r) => r._id} emptyTitle={t('tracking.listEmpty')} minWidth="860px" />
      </SectionCard>
    </div>
  )
}
