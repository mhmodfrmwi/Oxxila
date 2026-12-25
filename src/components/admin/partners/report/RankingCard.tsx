// Partners ranked by sales, profit, the quality of their content, or how many of their visitors bought.
import { Download, Loader2, Star, Trophy } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { PartnersReportRow } from '../../../../types/partner'
import { customerInitials } from '../../../../utils/adminOrdersFormat'
import { cn } from '../../../../lib/cn'
import { focusRingClasses } from '../../../ui/interactionStyles'
import { AdminInitialsAvatar } from '../../ui/AdminInitialsAvatar'
import { useCT } from '../content/helpers'
import { useMoneyFmt } from '../hub/hooks'
import { DataTable, PartnerLink, SectionCard, Segmented, type DataTableColumn } from '../hub/kit'
import { Known, Net, Roi } from './parts'
import { rankPartners, ranks, type RankBy } from './ranking'

const MEDAL = ['bg-[#f3b33d]/20 text-[#d08300]', 'bg-primary-text/10 text-primary-text/70', 'bg-[#c27c4a]/20 text-[#c27c4a]']
const none = <span className="text-primary-text/60">—</span>

interface RankingCardProps {
  rows: readonly PartnersReportRow[]
  loading: boolean
  costs: boolean
  exporting: string | null
  onExport: (id: string) => void
}

export function RankingCard({ rows, loading, costs, exporting, onExport }: RankingCardProps) {
  const { t, num } = useCT()
  const money = useMoneyFmt()
  const [by, setBy] = useState<RankBy>('sales')
  const list = useMemo(() => rankPartners(rows, by), [rows, by])
  const place = useMemo(() => new Map(list.map((r, i) => [r._id, i + 1])), [list])
  const col = (id: string, cell: DataTableColumn<PartnersReportRow>['cell']): DataTableColumn<PartnersReportRow> => ({ id, header: t(`report.col.${id}`), className: 'tabular-nums whitespace-nowrap', cell })

  const COLUMNS: Record<RankBy, DataTableColumn<PartnersReportRow>[]> = {
    sales: [
      col('orders', (r) => `${num(r.orders)}${r.reversed ? ` (−${num(r.reversed)})` : ''}`),
      col('customers', (r) => num(r.customers)),
      col('sales', (r) => <b className="text-primary-text">{money(r.sales)}</b>),
      col('share', (r) => (
        <span className="flex items-center gap-2">
          <span className="h-1.5 w-16 overflow-hidden rounded-full bg-primary-text/10"><span className="block h-full rounded-full bg-accent" style={{ width: `${Math.min(100, r.share)}%` }} /></span>
          <bdi dir="ltr" className="text-xs">{r.share}%</bdi>
        </span>
      )),
      col('commission', (r) => money(r.commission)),
      col('rewards', (r) => money(r.challenges + r.campaigns + r.adjustments)),
      col('total', (r) => <b className="text-primary-text">{money(r.total)}</b>),
    ],
    profit: [
      col('sales', (r) => money(r.profit?.sales ?? 0)),
      col('goods', (r) => <Known value={r.profit?.goods ?? 0} partial={r.profit?.partial.goods} />),
      col('paidAll', (r) => money(r.profit?.paid ?? 0)),
      col('shipping', (r) => <Known value={r.profit?.shipping ?? 0} partial={r.profit?.partial.shipping} />),
      col('net', (r) => <Net value={r.profit?.net} />),
      col('roi', (r) => <Roi value={r.profit?.roi} />),
    ],
    content: [
      col('posts', (r) => (r.quality ? num(r.quality.posts) : none)),
      col('stars', (r) => (r.quality?.stars != null ? <span className="inline-flex items-center gap-1 font-semibold text-primary-text"><Star size={14} aria-hidden className="fill-[#f3b33d] text-[#f3b33d]" /><bdi dir="ltr">{r.quality.stars}</bdi><span className="font-normal text-primary-text/60">({num(r.quality.rated)})</span></span> : none)),
      col('views', (r) => (r.quality?.views ? num(r.quality.views) : none)),
      col('engagement', (r) => (r.quality?.engagement != null ? <bdi dir="ltr">{r.quality.engagement}%</bdi> : none)),
      col('sales', (r) => money(r.sales)),
    ],
    conversion: [
      col('visitors', (r) => (r.visits ? num(r.visits.visitors) : none)),
      col('buyers', (r) => (r.visits ? num(r.visits.buyers) : none)),
      col('conversion', (r) => (r.visits?.conversion != null ? <b className="text-primary-text"><bdi dir="ltr">{r.visits.conversion}%</bdi></b> : none)),
      col('orders', (r) => num(r.orders)),
      col('sales', (r) => money(r.sales)),
    ],
  }

  const columns: DataTableColumn<PartnersReportRow>[] = [
    {
      id: 'rank',
      header: '#',
      cell: (r) => {
        const n = place.get(r._id) ?? 0
        const medal = n <= 3 && ranks(r, by)
        return <span className={cn('grid size-7 place-items-center rounded-full text-xs font-bold tabular-nums', medal ? MEDAL[n - 1] : 'text-primary-text/60')}>{medal ? <><Trophy size={13} aria-hidden /><span className="sr-only">{n}</span></> : n}</span>
      },
    },
    {
      id: 'name',
      header: t('report.col.partner'),
      cell: (r) => (
        <div className="flex min-w-[11rem] items-center gap-3">
          <AdminInitialsAvatar initials={customerInitials(r.name)} />
          <span className="flex min-w-0 flex-col"><PartnerLink id={r._id} name={r.name} className="truncate text-sm" /><bdi className="text-start text-xs text-primary-text/60" dir="ltr">{r.code} · {r.rate}%</bdi></span>
        </div>
      ),
    },
    ...COLUMNS[by],
    {
      id: 'excel',
      header: '',
      cell: (r) => (
        <button type="button" aria-label={t('report.excelOf', { name: r.name })} onClick={() => onExport(r._id)} disabled={Boolean(exporting)} className={cn('inline-flex min-h-8 items-center gap-1 rounded-lg px-2 text-xs text-accent hover:bg-accent/10', focusRingClasses)}>
          {exporting === r._id ? <Loader2 size={12} className="animate-spin" aria-hidden /> : <Download size={12} aria-hidden />}Excel
        </button>
      ),
    },
  ]
  const options = (['sales', ...(costs ? ['profit'] : []), 'content', 'conversion'] as RankBy[]).map((value) => ({ value, label: t(`report.by.${value}`) }))

  return (
    <SectionCard title={t('report.ranking')} subtitle={t(`report.byHelp.${by}`)} actions={<div className="max-w-full overflow-x-auto"><Segmented label={t('report.ranking')} value={by} onChange={setBy} options={options} /></div>}>
      <DataTable key={by} flat columns={columns} rows={list} getRowId={(r) => r._id} loading={loading} emptyTitle={t('report.noPartners')} minWidth="860px" />
    </SectionCard>
  )
}
