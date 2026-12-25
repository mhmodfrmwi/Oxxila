// What each campaign cost and what came back from it, since its first day.
import { Megaphone, TrendingUp, Zap } from 'lucide-react'
import type { CampaignRoi } from '../../../../types/partner'
import { useCT } from '../content/helpers'
import { useMoneyFmt } from '../hub/hooks'
import { DataTable, IconTile, SectionCard, type DataTableColumn } from '../hub/kit'
import { Net, Roi } from './parts'

const ICON = { content: Megaphone, sales: TrendingUp, boost: Zap }

export function CampaignsCard({ rows, costs }: { rows: readonly CampaignRoi[]; costs: boolean }) {
  const { t, num, lang } = useCT()
  const money = useMoneyFmt()
  const cls = 'tabular-nums whitespace-nowrap'
  const columns: DataTableColumn<CampaignRoi>[] = [
    {
      id: 'title',
      header: t('report.col.campaign'),
      cell: (c) => {
        const Icon = ICON[c.kind]
        return (
          <div className="flex min-w-[13rem] items-center gap-3">
            <IconTile tone={c.kind === 'boost' ? 'warning' : c.kind === 'sales' ? 'success' : 'accent'}><Icon size={16} /></IconTile>
            <span className="min-w-0"><span className="block text-sm font-semibold text-primary-text">{lang === 'ar' ? c.titleAr : c.titleEn}</span><span className="block text-xs text-primary-text/70">{t(`report.kind.${c.kind}`)}</span></span>
          </div>
        )
      },
    },
    { id: 'partners', header: t('report.col.partners'), className: cls, cell: (c) => num(c.partners) },
    { id: 'orders', header: t('report.col.orders'), className: cls, cell: (c) => num(c.orders) },
    { id: 'sales', header: t('report.col.sales'), className: cls, cell: (c) => money(c.sales) },
    { id: 'cash', header: t('report.col.cash'), className: cls, cell: (c) => money(c.cash) },
    ...(costs
      ? ([
          { id: 'free', header: t('report.col.free'), className: cls, cell: (c) => money(c.free ?? 0) },
          { id: 'net', header: t('report.col.net'), className: cls, cell: (c) => <Net value={c.net} /> },
          { id: 'roi', header: t('report.col.roi'), className: cls, cell: (c) => <Roi value={c.roi} /> },
        ] satisfies DataTableColumn<CampaignRoi>[])
      : []),
  ]
  return (
    <SectionCard title={t('report.campaigns')} subtitle={t('report.campaignsHelp')}>
      <DataTable flat columns={columns} rows={rows} getRowId={(c) => c._id} emptyTitle={t('report.noCampaigns')} minWidth="820px" />
      {rows.length > 0 && <p className="text-xs leading-5 text-primary-text/70">{t('report.campaignsHow')}</p>}
    </SectionCard>
  )
}
