// src/pages/admin/AdminPartnerWorkReviewPage.tsx — what is promised to partners now: campaigns, challenges, stock on hold, free products.
import { CircleCheck } from 'lucide-react'
import { useState } from 'react'
import { getFreeProducts, getWorkReview } from '../../api/partnerWork.admin'
import { useApi, useDateFmt } from '../../components/admin/partners/hub/hooks'
import { AdminPageHeader, DataTable, ErrorBlock, LoadingBlock, PartnerLink, SectionCard, Segmented, StatusBadge } from '../../components/admin/partners/hub/kit'
import { BudgetRows } from '../../components/admin/partners/work/BudgetRows'
import { useWork } from '../../components/admin/partners/work/helpers'
import { ProductThumb } from '../../components/admin/partners/work/shared'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { GlassCard } from '../../components/admin/ui/GlassCard'
import type { FreeProductRow, ReviewStockRow } from '../../types/partnerWorkAdmin'

export function AdminPartnerWorkReviewPage() {
  const { t } = useWork()
  const [tab, setTab] = useState<'work' | 'stock' | 'free'>('work')
  const { data, loading, error, reload } = useApi((signal) => getWorkReview({ signal }), [])
  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader title={t('wr.title')} subtitle={t('wr.subtitle')} />
      <Segmented label={t('wr.title')} value={tab} onChange={setTab} options={(['work', 'stock', 'free'] as const).map((value) => ({ value, label: t(`wr.tab_${value}`) }))} />
      {tab === 'free' ? <FreeProducts /> : !data ? (error && !loading ? <SectionCard><ErrorBlock onRetry={reload} /></SectionCard> : <LoadingBlock />) : tab === 'work' ? <BudgetRows rows={data.rows} money={data.money} canApprove={data.canApprove} onChanged={reload} /> : <Stock rows={data.stock} />}
    </div>
  )
}

function Stock({ rows }: { rows: ReviewStockRow[] }) {
  const { t, pick, money, num } = useWork()
  if (!rows.length) return <GlassCard strong><EmptyState title={t('wr.noStock')} /></GlassCard>
  return (
    <GlassCard strong padding="none">
      <ul className="divide-y divide-primary-text/[0.07]">
        {rows.map((r) => (
          <li key={r.product._id} className="grid grid-cols-[2.75rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2 px-4 py-3.5 sm:px-5 md:grid-cols-[2.75rem_minmax(0,1fr)_auto]">
            <ProductThumb src={r.product.image} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-primary-text">{pick(r.product.nameAr, r.product.nameEn)}</p>
              <p className="text-xs leading-5 text-primary-text/70">{r.by.map((b) => `${b.label || t(`wr.src.${b.kind}`)} (${num(b.qty)})`).join(' · ')}</p>
            </div>
            <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm max-md:col-start-2">
              {([['held', num(r.held)], ['store', num(r.store)], ...(r.heldCost !== undefined ? [['cost', r.heldCost === null ? t('wr.noCost') : money(r.heldCost)]] : [])] as [string, string][]).map(([k, v]) => (
                <div key={k}><dt className="text-xs text-primary-text/70">{t(`wr.s_${k}`)}</dt><dd className="font-semibold tabular-nums text-primary-text">{v}</dd></div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </GlassCard>
  )
}

function FreeProducts() {
  const { t, pick, money, num } = useWork()
  const date = useDateFmt()
  const [page, setPage] = useState(1)
  const { data, loading, error, reload } = useApi((signal) => getFreeProducts(page, { signal }), [page])
  if (!data) return error && !loading ? <SectionCard><ErrorBlock onRetry={reload} /></SectionCard> : <LoadingBlock />
  if (!data.total) return <GlassCard strong><EmptyState title={t('wr.noFree')} /></GlassCard>
  const withCost = data.rows.some((r) => r.cost !== undefined)
  const wanted = (r: FreeProductRow) => {
    if (!r.content) return <span className="text-primary-text/70">{t('wr.nothingAsked')}</span>
    const done = r.content.approved >= r.content.required
    return (
      <span className="flex flex-col gap-0.5">
        <span>{pick(r.content.textAr, r.content.textEn)}</span>
        <StatusBadge tone={done ? 'ok' : r.content.state === 'late' ? 'danger' : 'warn'} className="self-start">{done ? <><CircleCheck size={12} aria-hidden /> {t('wr.allIn')}</> : t('wr.gotOf', { n: num(r.content.approved), of: num(r.content.required) })}</StatusBadge>
      </span>
    )
  }
  return (
    <DataTable
      pageSize={0}
      loading={loading}
      rows={data.rows}
      getRowId={(r) => r._id}
      minWidth="760px"
      pagination={data.pages > 1 ? { page: data.page, totalPages: data.pages, onPageChange: setPage } : undefined}
      columns={[
        { id: 'partner', header: t('wr.c_partner'), cell: (r) => <span className="flex flex-col">{r.partner ? <PartnerLink id={r.partner._id} name={r.partner.name} /> : '—'}<span className="text-xs text-primary-text/70">{date(r.at)}</span></span> },
        { id: 'items', header: t('wr.c_items'), cell: (r) => <span className="flex flex-col">{r.items.map((i, k) => <span key={k}>{i.qty > 1 ? `${num(i.qty)} × ` : ''}{pick(i.nameAr, i.nameEn)}</span>)}<span className="text-xs text-primary-text/70">{r.source.label || t(`wr.src.${r.source.kind}`)}</span></span> },
        ...(withCost ? [{ id: 'cost', header: t('wr.c_cost'), cell: (r: FreeProductRow) => (r.cost == null ? <span className="text-primary-text/70">{t('wr.noCost')}</span> : money(r.cost)) }] : []),
        { id: 'content', header: t('wr.c_content'), cell: wanted },
      ]}
    />
  )
}
