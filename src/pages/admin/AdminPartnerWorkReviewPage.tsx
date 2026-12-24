// src/pages/admin/AdminPartnerWorkReviewPage.tsx — what is promised to partners now: campaigns, challenges, stock on hold, free products.
import { CircleCheck, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getFreeProducts, getWorkReview } from '../../api/partnerWork.admin'
import { useChLabels } from '../../components/admin/partners/challenges/labels'
import { useApi, useDateFmt } from '../../components/admin/partners/hub/hooks'
import { AdminPageHeader, DataTable, ErrorBlock, LoadingBlock, PartnerLink, Pill, SectionCard, Segmented, StatusBadge } from '../../components/admin/partners/hub/kit'
import { useWork } from '../../components/admin/partners/work/helpers'
import { CampaignStatePill, ProductThumb } from '../../components/admin/partners/work/shared'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { GlassCard } from '../../components/admin/ui/GlassCard'
import { adminButtonClasses } from '../../components/admin/ui/adminButtonStyles'
import { ADMIN_PARTNER_CHALLENGE_MANAGE_PATH, adminCampaignPath } from '../../config/routes'
import { cn } from '../../lib/cn'
import type { FreeProductRow, ReviewStockRow, ReviewWorkRow } from '../../types/partnerWorkAdmin'

export function AdminPartnerWorkReviewPage() {
  const { t } = useWork()
  const [tab, setTab] = useState<'work' | 'stock' | 'free'>('work')
  const { data, loading, error, reload } = useApi((signal) => getWorkReview({ signal }), [])
  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader title={t('wr.title')} subtitle={t('wr.subtitle')} />
      <Segmented label={t('wr.title')} value={tab} onChange={setTab} options={(['work', 'stock', 'free'] as const).map((value) => ({ value, label: t(`wr.tab_${value}`) }))} />
      {tab === 'free' ? <FreeProducts /> : !data ? (error && !loading ? <SectionCard><ErrorBlock onRetry={reload} /></SectionCard> : <LoadingBlock />) : tab === 'work' ? <Work rows={data.rows} money={data.money} canApprove={data.canApprove} /> : <Stock rows={data.stock} />}
    </div>
  )
}

function Work({ rows, money, canApprove }: { rows: ReviewWorkRow[]; money: boolean; canApprove: boolean }) {
  const { t } = useWork()
  if (!rows.length) return <GlassCard strong><EmptyState title={t('wr.empty')} /></GlassCard>
  const waiting = rows.filter((r) => r.approval?.state === 'waiting')
  const flagged = rows.filter((r) => !waiting.includes(r) && r.warnings.length)
  const fine = rows.filter((r) => !waiting.includes(r) && !r.warnings.length)
  return (
    <>
      {([['waiting', waiting], ['flagged', flagged], ['fine', fine]] as const).map(([key, list]) =>
        list.length ? (
          <section key={key} className="flex flex-col gap-2.5">
            <h2 className="flex items-center gap-2 text-base font-bold text-primary-text">{t(`wr.g_${key}`)}<Pill>{list.length}</Pill></h2>
            <GlassCard strong padding="none"><ul className="divide-y divide-primary-text/[0.07]">{list.map((r) => <WorkRow key={r._id} r={r} money={money} canApprove={canApprove} />)}</ul></GlassCard>
          </section>
        ) : null,
      )}
    </>
  )
}

function WorkRow({ r, money: showMoney, canApprove }: { r: ReviewWorkRow; money: boolean; canApprove: boolean }) {
  const { t, pick, money, num } = useWork()
  const { reward } = useChLabels()
  const date = useDateFmt()
  const campaign = r.type === 'campaign'
  const waiting = r.approval?.state === 'waiting'
  const facts = [
    t(campaign ? `work.kind.${r.kind}` : 'wr.challenge'),
    campaign && r.places ? t('wr.chosen', { n: num(r.chosen ?? 0), of: num(r.places) }) : '',
    ...(r.levels ?? []).filter((l) => l.value !== null).map((l) => reward({ rewardType: l.rewardType, value: l.value! })),
    r.held ? t('work.types.held', { n: num(r.held) }) : '',
    r.endsAt ? t('wr.ends', { d: date(r.endsAt) }) : '',
  ].filter(Boolean)
  const limit = [r.budget?.cash != null ? money(r.budget.cash) : '', r.budget?.units != null ? t('work.budget.pieces', { n: num(r.budget.units) }) : '', r.budget?.points != null ? t('ch.reward.points', { value: num(r.budget.points) }) : ''].filter(Boolean).join(' + ')
  const cash: [string, string][] = showMoney
    ? [
        [t('work.nums.budget'), limit || t('work.budget.none')],
        ...(r.max?.cash ? [[t('work.nums.max'), money(r.max.cash)] as [string, string]] : []),
        [t('wr.used'), money(r.used?.cash ?? 0)],
        [t('wr.paid'), money(r.paid ?? 0)],
      ]
    : []
  return (
    <li className="grid items-center gap-x-6 gap-y-3 px-4 py-4 sm:px-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_7.5rem]">
      <div className="flex min-w-0 flex-col gap-1">
        <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-primary-text">{pick(r.titleAr, r.titleEn)}<CampaignStatePill status={r.status} /></p>
        <p className="text-xs leading-5 text-primary-text/70">{facts.join(' · ')}</p>
        {waiting && r.approval?.askedBy && <p className="text-xs text-primary-text/70">{t('wr.askedBy', { name: r.approval.askedBy.name, d: date(r.approval.askedAt) })}</p>}
        {r.warnings.map((w) => <p key={w} className="flex items-center gap-1.5 text-xs font-medium text-support-warning"><TriangleAlert size={13} aria-hidden />{t(`wr.warn.${w === 'noBudget' && limit ? 'partBudget' : w}`)}</p>)}
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
        {cash.map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-xs text-primary-text/70">{label}</dt><dd className="text-sm font-semibold tabular-nums text-primary-text">{value}</dd></div>)}
      </dl>
      <Link to={campaign ? adminCampaignPath(r._id) : ADMIN_PARTNER_CHALLENGE_MANAGE_PATH} className={cn(adminButtonClasses({ size: 'sm', variant: waiting && canApprove ? 'primary' : 'secondary' }), 'justify-self-start lg:justify-self-end')}>{t(waiting && canApprove ? 'wr.review' : 'work.card.view')}</Link>
    </li>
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
