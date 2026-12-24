// What a partner's link and code brought: visits, visitors, bags, orders, and why each order is or is not theirs.
import { Link2, QrCode } from 'lucide-react'
import { useState, type ComponentType, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { getPartnerTracking } from '../../../../api/partnerAdmin'
import { FacebookIcon, InstagramIcon } from '../../../landing/footer/SocialIcons'
import { TikTokIcon } from '../../../partners/account/parts'
import { TelegramIcon, WhatsAppIcon } from '../../../partners/brandIcons'
import { cn } from '../../../../lib/cn'
import type { PartnerTracking } from '../../../../types/partnerAdmin'
import { DataTable, ErrorBlock, IconTile, LoadingBlock, PartnerLink, SectionCard, Segmented, StatusBadge, type DataTableColumn } from './kit'
import { useApi, useDateFmt, useMoneyFmt, useNumFmt, usePT } from './hooks'

type Days = '7' | '30' | '90'
type Source = PartnerTracking['sources'][number]
type Sale = PartnerTracking['list'][number]

const VIA_ICON: Record<string, ComponentType<{ size?: number }>> = { ig: InstagramIcon, fb: FacebookIcon, tt: TikTokIcon, wa: WhatsAppIcon, tg: TelegramIcon, qr: QrCode, direct: Link2 }

/** A share of the biggest number, drawn: `value` is 0 to 1. The number itself is always written beside it. */
const Bar = ({ value, thick }: { value: number; thick?: boolean }) => (
  <span aria-hidden className={cn('block w-full overflow-hidden rounded-full bg-primary-text/[0.08]', thick ? 'h-2' : 'h-1.5')}>
    <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.min(1, value) * 100}%` }} />
  </span>
)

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

  const most = Math.max(1, ...data.sources.map((r) => Math.max(r.visitors, r.visits)))
  const count = (value: ReactNode, zero: boolean) => <span className={zero ? 'text-primary-text/70' : 'font-semibold'}>{value}</span>

  const sourceCols: DataTableColumn<Source>[] = [
    {
      id: 'via',
      header: t('tracking.col.via'),
      cell: (r) => {
        const Icon = VIA_ICON[r.via] ?? Link2
        return <span className="flex items-center gap-2.5 font-medium"><IconTile tone="neutral" className="size-8"><Icon size={15} /></IconTile>{via(r.via)}</span>
      },
    },
    {
      id: 'visitors',
      header: t('tracking.visitors'),
      className: 'w-2/5 tabular-nums',
      cell: (r) => (
        <span className="flex items-center gap-3">
          <b className="w-8 shrink-0 font-semibold">{people(r, r.visitors)}</b>
          <span className="flex min-w-16 flex-1 flex-col gap-1">
            <Bar value={(r.visitors || r.visits) / most} />
            <span className="text-xs text-primary-text/70">{t('tracking.visitsLine', { count: r.visits })}</span>
          </span>
        </span>
      ),
    },
    { id: 'carts', header: t('tracking.carts'), className: 'tabular-nums', cell: (r) => count(people(r, r.carts), !r.carts) },
    { id: 'buyers', header: t('tracking.buyers'), className: 'tabular-nums', cell: (r) => <>{count(people(r, r.buyers), !r.buyers)}{r.conversion ? <span className="ms-1.5 text-xs text-primary-text/70">{percent(r.conversion)}</span> : null}</> },
    { id: 'orders', header: t('tracking.orders'), className: 'tabular-nums', cell: (r) => count(num(r.orders), !r.orders) },
  ]
  const saleCols: DataTableColumn<Sale>[] = [
    { id: 'order', header: t('tracking.col.order'), cell: (r) => <span className="flex flex-col"><span className="pa-mono font-semibold">{r.orderRef}</span><span className="text-xs text-primary-text/70">{date(r.createdAt)}</span></span> },
    { id: 'sales', header: t('tracking.col.sales'), className: 'tabular-nums font-semibold', cell: (r) => money(r.sales) },
    { id: 'via', header: t('tracking.col.via'), cell: (r) => <span className="flex flex-col"><span>{r.via ? via(r.via) : '—'}</span>{r.clickAt && <span className="text-xs text-primary-text/70">{t('tracking.openedAt', { date: date(r.clickAt, true) })}</span>}</span> },
    {
      id: 'result',
      header: t('tracking.col.result'),
      cell: (r) => (
        <span className="flex flex-col items-start gap-1">
          <span className="flex flex-wrap items-center gap-1.5">
            {r.mine ? <StatusBadge tone="ok">{t('tracking.mine')}</StatusBadge> : r.reason === 'link_expired' ? <StatusBadge>{t('tracking.nobody')}</StatusBadge> : r.other ? <PartnerLink id={r.other._id} name={r.other.name} /> : <StatusBadge>{t('tracking.another')}</StatusBadge>}
            {r.self && <StatusBadge tone="warn">{t('tracking.self')}</StatusBadge>}
            {r.cancelled && <StatusBadge tone="danger">{t('tracking.cancelled')}</StatusBadge>}
          </span>
          <span className="text-xs text-primary-text/70">{t(`tracking.${r.mine || r.reason === 'link_expired' ? 'reason' : 'lost'}.${r.reason}`)}</span>
        </span>
      ),
    },
  ]
  const known = !(totals.visits > 0 && totals.visitors === 0)
  const share = (value: number) => (totals.visitors > 0 ? value / totals.visitors : 0)
  const steps = [
    { key: 'visitors', value: totals.visitors, share: totals.visitors > 0 ? 1 : 0, note: t('tracking.visitsLine', { count: totals.visits }) },
    { key: 'carts', value: totals.carts, share: share(totals.carts), note: t('tracking.ofVisitors', { value: Math.round(share(totals.carts) * 1000) / 10 }) },
    { key: 'buyers', value: totals.buyers, share: share(totals.buyers), note: t('tracking.ofVisitors', { value: totals.conversion ?? 0 }) },
  ]

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-primary-text/60">
          {rules.windowDays > 0 ? t('tracking.rule', { count: rules.windowDays }) : t('tracking.ruleOff')} {rules.windowDays > 0 && t(`tracking.winner.${rules.winner}`)}
        </p>
        <Segmented<Days> label={t('tracking.period')} value={days} onChange={setDays} options={(['7', '30', '90'] as const).map((value) => ({ value, label: t(`tracking.days.${value}`) }))} />
      </div>
      <div className="grid gap-3.5 lg:grid-cols-[minmax(0,1fr)_15rem]">
        <SectionCard title={t('tracking.funnel')}>
          <ol className="grid gap-5 sm:grid-cols-3 sm:gap-6">
            {steps.map((step) => (
              <li key={step.key} className="flex flex-col gap-2">
                <span className="text-sm text-primary-text/70">{t(`tracking.${step.key}`)}</span>
                <b className="text-3xl font-bold leading-none tabular-nums text-primary-text">{known ? num(step.value) : '—'}</b>
                <Bar value={step.share} thick />
                <span className="text-xs text-primary-text/70">{step.key === 'visitors' || known ? step.note : '—'}</span>
              </li>
            ))}
          </ol>
        </SectionCard>
        <SectionCard title={t('tracking.ordersTotal')} className="justify-between">
          <div>
            <b className="block text-3xl font-bold leading-none tabular-nums text-primary-text">{num(totals.orders)}</b>
            <p className="mt-2 text-xs text-primary-text/70">{t('tracking.ordersNote')}</p>
          </div>
        </SectionCard>
      </div>
      <SectionCard title={t('tracking.sources')} subtitle={t('tracking.sourcesHint')}>
        <DataTable flat columns={sourceCols} rows={data.sources} getRowId={(r) => r.via} emptyTitle={t('tracking.sourcesEmpty')} minWidth="620px" />
      </SectionCard>
      <SectionCard title={t('tracking.list')} subtitle={t('tracking.listHint')}>
        <DataTable flat columns={saleCols} rows={data.list} getRowId={(r) => r._id} emptyTitle={t('tracking.listEmpty')} minWidth="660px" />
      </SectionCard>
    </div>
  )
}
