// src/pages/admin/AdminPartnerPrStockPage.tsx — PR stock: totals, per product, and who got what.
import { Boxes, Gift, Plus, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getPrStock, listGiven } from '../../api/partnerWork.admin'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { ErrorBlock, LoadingBlock, PartnerLink, Pill, SectionCard } from '../../components/admin/partners/hub/kit'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { useWork } from '../../components/admin/partners/work/helpers'
import { AllocateDialog, GiftDialog } from '../../components/admin/partners/work/StockDialogs'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { AdminPagination } from '../../components/admin/ui/AdminPagination'
import { adminInputClass } from '../../components/admin/ui/adminInputStyles'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { Select } from '../../components/admin/ui/Select'
import { adminBatchPath, adminCampaignPath } from '../../config/routes'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { cn } from '../../lib/cn'
import type { GivenData, ProductRef, StockRow, UsedBy } from '../../types/partnerWorkAdmin'

function UsedChip({ u }: { u: UsedBy }) {
  const cls = 'inline-flex items-center rounded-full bg-primary-text/[0.07] px-2.5 py-0.5 text-xs text-primary-text/80'
  const text = `${u.label} (${u.qty})`
  if (u.kind === 'gift') return <span className={cls}>{text}</span>
  return (
    <Link to={u.kind === 'batch' ? adminBatchPath(u.ref) : adminCampaignPath(u.ref)} className={cn(cls, 'hover:bg-accent/10 hover:text-accent')}>
      {text}
    </Link>
  )
}

function Bar({ row }: { row: StockRow }) {
  const total = Math.max(row.allocated, 1)
  const seg = (n: number, cls: string) => <span className={cls} style={{ width: `${(n / total) * 100}%` }} />
  return (
    <div className="flex h-2 w-28 overflow-hidden rounded-full bg-primary-text/10" role="img" aria-label={`${row.sent} / ${row.reserved} / ${row.left}`}>
      {seg(row.sent, 'bg-support-success')}
      {seg(row.reserved, 'bg-accent')}
      {seg(row.left, 'bg-primary-text/25')}
    </div>
  )
}

export function AdminPartnerPrStockPage() {
  const { t, pick, num, date, err } = useWork()
  const { can } = useAdminPermissions()
  const { data, error, loading, reload } = useApi((signal) => getPrStock({ signal }), [])
  const [alloc, setAlloc] = useState<{ open: boolean; product: ProductRef | null }>({ open: false, product: null })
  const [gift, setGift] = useState(false)
  const canUpdate = can('partners', 'update')
  const canCreate = can('partners', 'create')

  // who got what
  const [q, setQ] = useState('')
  const [dq, setDq] = useState('')
  const [source, setSource] = useState('')
  const [product, setProduct] = useState('')
  const [page, setPage] = useState(1)
  const [given, setGiven] = useState<GivenData | null>(null)
  const [givenError, setGivenError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    const id = window.setTimeout(() => {
      setDq(q)
      setPage(1)
    }, 300)
    return () => window.clearTimeout(id)
  }, [q])
  useEffect(() => {
    const c = new AbortController()
    setGivenError(null)
    listGiven({ q: dq, source: source || undefined, product: product || undefined, page }, { signal: c.signal })
      .then((r) => !c.signal.aborted && setGiven(r.data ?? { rows: [] }))
      .catch((e) => {
        if (!c.signal.aborted && !(e instanceof DOMException)) setGivenError(err(e))
      })
    return () => c.abort()
  }, [dq, source, product, page, tick, err])

  const refresh = () => {
    reload()
    setTick((n) => n + 1)
  }
  const totals = data?.totals
  const th = 'px-3 py-2 text-start text-xs font-medium text-primary-text/50'
  const td = 'px-3 py-3 align-middle text-sm'
  const pages = Math.max(given?.pagination?.numberOfPages ?? 1, 1)

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        title={t('work.stock.title')}
        subtitle={t('work.stock.subtitle')}
        actions={
          <>
            {canCreate && <AdminButton variant="secondary" onClick={() => setGift(true)}><Gift size={15} aria-hidden /> {t('work.stock.gift')}</AdminButton>}
            {canUpdate && <AdminButton onClick={() => setAlloc({ open: true, product: null })}><Plus size={15} aria-hidden /> {t('work.stock.allocate')}</AdminButton>}
          </>
        }
      />

      {!data && loading && <LoadingBlock />}
      {!data && error && <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>}

      {totals && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {(
            [
              ['allocated', totals.allocated, 'work.stock.totalAllocatedHelp'],
              ['sent', totals.sent, 'work.stock.totalSentHelp'],
              ['reserved', totals.reserved, 'work.stock.totalReservedHelp'],
              ['left', totals.left, 'work.stock.totalLeftHelp'],
            ] as const
          ).map(([k, v, help]) => (
            <div key={k} className="rounded-2xl border border-primary-text/10 bg-card p-4">
              <p className="text-xs text-primary-text/55">{t(`work.stock.total_${k}`)}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-primary-text">{num(v)} <span className="text-sm font-normal text-primary-text/55">{t('work.stock.pieces')}</span></p>
              <p className="mt-0.5 text-xs text-primary-text/50">{t(help)}</p>
            </div>
          ))}
        </div>
      )}

      {data && (
        <SectionCard title={t('work.stock.perProduct')} subtitle={t('work.stock.legend')}>
          {data.rows.length === 0 ? (
            <EmptyState bare icon={<Boxes size={22} aria-hidden />} title={t('work.stock.empty')} description={t('work.stock.emptyHelp')} />
          ) : (
            <div className="admin-table-scroll relative overflow-x-auto">
              <table className="w-full min-w-[860px] border-collapse">
                <thead>
                  <tr className="border-b border-primary-text/10">
                    <th className={th}>{t('work.stock.col_product')}</th>
                    <th className={th}>{t('work.stock.col_split')}</th>
                    <th className={th}>{t('work.stock.col_allocated')}</th>
                    <th className={th}>{t('work.stock.col_sent')}</th>
                    <th className={th}>{t('work.stock.col_reserved')}</th>
                    <th className={th}>{t('work.stock.col_left')}</th>
                    <th className={th}>{t('work.stock.col_usedBy')}</th>
                    <th className={th}><span className="sr-only">{t('work.stock.allocate')}</span></th>
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((r) => (
                    <tr key={r.product._id} className="border-b border-primary-text/[0.06] last:border-0">
                      <td className={cn(td, 'font-medium text-primary-text')}>{pick(r.product.nameAr, r.product.nameEn)}</td>
                      <td className={td}><Bar row={r} /></td>
                      <td className={cn(td, 'tabular-nums')}>{num(r.allocated)}</td>
                      <td className={cn(td, 'tabular-nums')}>{num(r.sent)}</td>
                      <td className={cn(td, 'tabular-nums')}>{num(r.reserved)}</td>
                      <td className={cn(td, 'font-bold tabular-nums', r.left === 0 && 'text-support-warning')}>{num(r.left)}</td>
                      <td className={td}>
                        <div className="flex flex-wrap gap-1">{r.usedBy.length ? r.usedBy.map((u) => <UsedChip key={`${u.kind}${u.ref}`} u={u} />) : <span className="text-primary-text/40">—</span>}</div>
                      </td>
                      <td className={td}>
                        {canUpdate && (
                          <AdminButton size="sm" variant="ghost" onClick={() => setAlloc({ open: true, product: { ...r.product, prLeft: r.left } })}>{t('work.stock.adjust')}</AdminButton>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="text-xs text-primary-text/50">{t('work.stock.rule')}</p>
        </SectionCard>
      )}

      <SectionCard title={t('work.given.title')} subtitle={t('work.given.subtitle')}>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[200px] flex-1">
            <Search size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-primary-text/40" aria-hidden />
            <input className={cn(adminInputClass, 'ps-9')} value={q} placeholder={t('work.given.search')} aria-label={t('work.given.search')} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="w-48">
            <Select
              value={source}
              aria-label={t('work.given.source')}
              onValueChange={(v) => {
                setSource(v)
                setPage(1)
              }}
              options={[{ value: '', label: t('work.given.allSources') }, ...(['batch', 'campaign', 'gift'] as const).map((s) => ({ value: s, label: t(`work.given.source_${s}`) }))]}
            />
          </div>
          <div className="w-52">
            <Select
              value={product}
              aria-label={t('work.given.product')}
              onValueChange={(v) => {
                setProduct(v)
                setPage(1)
              }}
              options={[{ value: '', label: t('work.given.allProducts') }, ...(data?.rows ?? []).map((r) => ({ value: r.product._id, label: pick(r.product.nameAr, r.product.nameEn) }))]}
            />
          </div>
        </div>
        {!given && !givenError && <LoadingBlock className="py-8" />}
        {givenError && <ErrorBlock onRetry={() => setTick((n) => n + 1)} />}
        {given && given.rows.length === 0 && <EmptyState bare compact title={t('work.given.empty')} />}
        {given && given.rows.length > 0 && (
          <div className="admin-table-scroll relative overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse">
              <thead>
                <tr className="border-b border-primary-text/10">
                  <th className={th}>{t('work.given.col_partner')}</th>
                  <th className={th}>{t('work.given.col_product')}</th>
                  <th className={th}>{t('work.given.col_source')}</th>
                  <th className={th}>{t('work.given.col_shipment')}</th>
                  <th className={th}>{t('work.given.col_content')}</th>
                </tr>
              </thead>
              <tbody>
                {given.rows.map((g, i) => (
                  <tr key={`${g.partner._id}${g.source.ref}${g.product._id}${i}`} className="border-b border-primary-text/[0.06] last:border-0">
                    <td className={td}><PartnerLink id={g.partner._id} name={g.partner.name} /></td>
                    <td className={td}>{pick(g.product.nameAr, g.product.nameEn)}{g.qty > 1 && <span className="ms-1 text-primary-text/55">× {g.qty}</span>}</td>
                    <td className={td}><UsedChip u={{ kind: g.source.kind, ref: g.source.ref, label: g.source.label, qty: g.qty }} /></td>
                    <td className={td}>
                      {g.receivedAt ? (
                        <Pill tone="success">{t('work.given.received', { d: date(g.receivedAt) })}</Pill>
                      ) : g.needsAddress ? (
                        <Pill tone="warning">{t('work.entries.needsAddress')}</Pill>
                      ) : g.order ? (
                        <span className="text-xs text-primary-text/70">{g.order.trackingNo ? t('work.given.onTheWay', { no: g.order.trackingNo }) : (g.order.status ? t(`work.given.orderStatus.${g.order.status}`, { defaultValue: g.order.status }) : t('work.given.preparing'))}</span>
                      ) : (
                        <span className="text-primary-text/40">—</span>
                      )}
                    </td>
                    <td className={cn(td, 'text-primary-text/40')}>—</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {pages > 1 && <AdminPagination page={page} totalPages={pages} onPageChange={setPage} />}
      </SectionCard>

      <AllocateDialog open={alloc.open} product={alloc.product} onClose={() => setAlloc((a) => ({ ...a, open: false }))} onDone={refresh} />
      <GiftDialog open={gift} onClose={() => setGift(false)} onDone={refresh} />
    </div>
  )
}
