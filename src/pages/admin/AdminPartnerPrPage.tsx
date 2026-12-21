// src/pages/admin/AdminPartnerPrPage.tsx — PR products: what is set aside, what went where, and who got it.
import { Boxes, Package, Plus, Search, Send } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getPrStock, listGiven } from '../../api/partnerWork.admin'
import { AdminPageHeader, ErrorBlock, LoadingBlock, PartnerLink, Pill, SectionCard } from '../../components/admin/partners/hub/kit'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { useWork } from '../../components/admin/partners/work/helpers'
import { AllocateDialog, SendDialog } from '../../components/admin/partners/work/StockDialogs'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { AdminPagination } from '../../components/admin/ui/AdminPagination'
import { adminInputClass } from '../../components/admin/ui/adminInputStyles'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { Select } from '../../components/admin/ui/Select'
import { adminBatchPath, adminCampaignPath } from '../../config/routes'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { cn } from '../../lib/cn'
import type { GivenData, ProductRef, StockRow, UsedBy } from '../../types/partnerWorkAdmin'

const chipBase = 'inline-flex max-w-full items-center rounded-full px-2.5 py-0.5 text-xs ring-1 ring-inset'

/** Small product picture, or an icon tile when there is none. */
function Thumb({ product, size = 'sm' }: { product: ProductRef; size?: 'sm' | 'lg' }) {
  const src = product.image || (product as { images?: string[] }).images?.[0]
  const [broken, setBroken] = useState(false)
  const box = size === 'lg' ? 'size-14 rounded-xl' : 'size-8 rounded-lg'
  return src && !broken ? (
    <img src={src} alt="" loading="lazy" onError={() => setBroken(true)} className={cn(box, 'shrink-0 bg-primary-text/[0.05] object-cover')} />
  ) : (
    <span className={cn(box, 'flex shrink-0 items-center justify-center bg-primary-text/[0.06] text-primary-text/40')} aria-hidden>
      <Package size={size === 'lg' ? 22 : 15} />
    </span>
  )
}

/** "Held for" chip: links to the campaign. */
function UsedChip({ u }: { u: UsedBy }) {
  const cls = cn(chipBase, 'bg-support-warning/10 text-support-warning ring-support-warning/25')
  const text = `${u.label} (${u.qty})`
  if (u.kind === 'gift') return <span className={cls}><span className="truncate">{text}</span></span>
  return (
    <Link to={u.kind === 'batch' ? adminBatchPath(u.ref) : adminCampaignPath(u.ref)} className={cn(cls, 'hover:brightness-110')}>
      <span className="truncate">{text}</span>
    </Link>
  )
}

function SplitBar({ row, label }: { row: StockRow; label: string }) {
  // Campaigns can hold more than was set aside: the bar then fills with sent + reserved and has no green part.
  const total = Math.max(row.allocated, row.sent + row.reserved, 1)
  const seg = (n: number, cls: string) => <span className={cls} style={{ width: `${(n / total) * 100}%` }} />
  return (
    <div className="flex h-2 w-full overflow-hidden rounded-full bg-primary-text/10" role="img" aria-label={label}>
      {seg(row.sent, 'bg-accent')}
      {seg(row.reserved, 'bg-support-warning')}
      {seg(Math.max(0, row.left), 'bg-support-success')}
    </div>
  )
}

export function AdminPartnerPrPage() {
  const { t, pick, num, date, err } = useWork()
  const { can } = useAdminPermissions()
  const { data, error, loading, reload } = useApi((signal) => getPrStock({ signal }), [])
  const [alloc, setAlloc] = useState<{ open: boolean; product: ProductRef | null }>({ open: false, product: null })
  const [send, setSend] = useState<{ open: boolean; product: ProductRef | null }>({ open: false, product: null })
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

  const sourceChip = (s: { kind: 'batch' | 'campaign' | 'gift'; ref: string; label: string }) => {
    if (s.kind === 'gift') return <span className={cn(chipBase, 'bg-support-success/10 text-support-success ring-support-success/20')}>{t('work.pr.directGift')}</span>
    const cls = s.kind === 'batch' ? 'bg-support-warning/10 text-support-warning ring-support-warning/25' : 'bg-accent/10 text-accent ring-accent/20'
    return (
      <Link to={s.kind === 'batch' ? adminBatchPath(s.ref) : adminCampaignPath(s.ref)} className={cn(chipBase, cls, 'hover:brightness-110')}>
        <span className="truncate">{s.label}</span>
      </Link>
    )
  }

  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader
        title={t('work.pr.title')}
        subtitle={t('work.pr.subtitle')}
        actions={
          <>
            {canUpdate && <AdminButton variant="secondary" onClick={() => setAlloc({ open: true, product: null })}><Plus size={15} aria-hidden /> {t('work.pr.allocate')}</AdminButton>}
            {canCreate && <AdminButton onClick={() => setSend({ open: true, product: null })}><Send size={15} aria-hidden /> {t('work.pr.send')}</AdminButton>}
          </>
        }
      />

      {!data && loading && <LoadingBlock />}
      {!data && error && <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>}

      {totals && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {(['allocated', 'sent', 'reserved', 'left'] as const).map((k) => (
            <div key={k} className="rounded-2xl border border-primary-text/10 bg-card p-4">
              <p className="text-xs text-primary-text/55">{t(k === 'left' && totals.left < 0 ? 'work.pr.tile_short' : `work.pr.tile_${k}`)}</p>
              <p className={cn('mt-1 text-2xl font-bold tabular-nums', k !== 'left' ? 'text-primary-text' : totals.left < 0 ? 'text-support-error' : 'text-support-success')}>
                {num(Math.abs(totals[k]))} <span className="text-sm font-normal text-primary-text/55">{t('work.stock.pieces')}</span>
              </p>
            </div>
          ))}
        </div>
      )}

      {data && (
        data.rows.length === 0 ? (
          <SectionCard>
            <EmptyState
              bare
              icon={<Boxes size={22} aria-hidden />}
              title={t('work.pr.empty')}
              description={t('work.pr.emptyHelp')}
              action={canUpdate ? <AdminButton onClick={() => setAlloc({ open: true, product: null })}><Plus size={15} aria-hidden /> {t('work.pr.allocate')}</AdminButton> : undefined}
            />
          </SectionCard>
        ) : (
          <div className="flex flex-col gap-3">
            {totals && totals.left < 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-support-error/30 bg-support-error/[0.07] px-4 py-3">
                <p className="text-sm text-primary-text">{t('work.pr.shortBanner', { n: num(-totals.left) })}</p>
                {canUpdate && <AdminButton size="sm" onClick={() => setAlloc({ open: true, product: null })}><Plus size={14} aria-hidden /> {t('work.pr.allocate')}</AdminButton>}
              </div>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {data.rows.map((r) => {
                const name = pick(r.product.nameAr, r.product.nameEn)
                return (
                  <article key={r.product._id} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-primary-text/10 bg-card p-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <Thumb product={r.product} size="lg" />
                      <div className="min-w-0">
                        <h3 dir="auto" className="truncate text-start text-sm font-semibold text-primary-text" title={name}>{name}</h3>
                        <p className={cn('mt-0.5 text-sm tabular-nums', r.left < 0 ? 'text-support-error' : r.left === 0 ? 'text-support-warning' : 'text-primary-text/70')}>
                          {r.left < 0 ? t('work.pr.shortOf', { n: num(-r.left), total: num(r.allocated) }) : t('work.pr.leftOf', { left: num(r.left), total: num(r.allocated) })}
                        </p>
                      </div>
                    </div>
                    <SplitBar row={r} label={t('work.pr.barLabel', { sent: r.sent, reserved: r.reserved, left: r.left })} />
                    <div className="flex min-h-6 flex-wrap items-center gap-1.5">
                      {r.usedBy.length > 0 && (
                        <>
                          <span className="text-xs text-primary-text/50">{t('work.pr.reservedFor')}</span>
                          {r.usedBy.map((u) => <UsedChip key={`${u.kind}${u.ref}`} u={u} />)}
                        </>
                      )}
                    </div>
                    <div className="mt-auto flex flex-wrap gap-2">
                      {canCreate && r.left > 0 && (
                        <AdminButton size="sm" onClick={() => setSend({ open: true, product: { ...r.product, prLeft: r.left } })}>
                          <Send size={13} aria-hidden /> {t('work.pr.sendFrom')}
                        </AdminButton>
                      )}
                      {canUpdate && (
                        <AdminButton size="sm" variant="secondary" onClick={() => setAlloc({ open: true, product: { ...r.product, prLeft: r.left } })}>
                          {t('work.pr.adjust')}
                        </AdminButton>
                      )}
                    </div>
                  </article>
                )
              })}
              {canUpdate && (
                <button
                  type="button"
                  onClick={() => setAlloc({ open: true, product: null })}
                  className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-primary-text/20 p-4 text-sm font-medium text-primary-text/60 transition-colors hover:border-accent/50 hover:bg-accent/5 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
                >
                  <Plus size={20} aria-hidden />
                  {t('work.pr.addProduct')}
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-primary-text/60">
              {([['sent', 'bg-accent'], ['reserved', 'bg-support-warning'], ['left', 'bg-support-success']] as const).map(([k, c]) => (
                <span key={k} className="inline-flex items-center gap-1.5">
                  <span className={cn('size-2.5 rounded-full', c)} aria-hidden />
                  {t(`work.pr.legend_${k}`)}
                </span>
              ))}
            </div>
          </div>
        )
      )}

      <SectionCard title={t('work.given.title')} subtitle={t('work.given.subtitle')}>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[200px] flex-1">
            <Search size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-primary-text/40" aria-hidden />
            <input className={cn(adminInputClass, 'ps-9')} value={q} placeholder={t('work.given.search')} aria-label={t('work.given.search')} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="w-full sm:w-48">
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
          <div className="w-full sm:w-52">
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
                </tr>
              </thead>
              <tbody>
                {given.rows.map((g, i) => (
                  <tr key={`${g.partner._id}${g.source.ref}${g.product._id}${i}`} className="border-b border-primary-text/[0.06] last:border-0">
                    <td className={td}><PartnerLink id={g.partner._id} name={g.partner.name} /></td>
                    <td className={td}>
                      <div className="flex items-center gap-2">
                        <Thumb product={g.product} />
                        <span className="min-w-0">
                          {pick(g.product.nameAr, g.product.nameEn)}
                          {g.qty > 1 && <span className="ms-1 text-primary-text/55">× {g.qty}</span>}
                        </span>
                      </div>
                    </td>
                    <td className={td}>{sourceChip(g.source)}</td>
                    <td className={td}>
                      {g.receivedAt ? (
                        <Pill tone="success">{t('work.given.received', { d: date(g.receivedAt) })}</Pill>
                      ) : g.needsAddress ? (
                        <Pill tone="warning">{t('work.entries.needsAddress')}</Pill>
                      ) : g.order ? (
                        g.order.trackingNo ? (
                          <Pill tone="accent">{t('work.given.onTheWay', { no: g.order.trackingNo })}</Pill>
                        ) : (
                          <Pill tone="neutral">{g.order.status ? t(`work.given.orderStatus.${g.order.status}`, { defaultValue: g.order.status }) : t('work.given.preparing')}</Pill>
                        )
                      ) : (
                        <span className="text-primary-text/40">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {pages > 1 && <AdminPagination page={page} totalPages={pages} onPageChange={setPage} />}
      </SectionCard>

      <AllocateDialog open={alloc.open} product={alloc.product} onClose={() => setAlloc((a) => ({ ...a, open: false }))} onDone={refresh} />
      <SendDialog open={send.open} initialProduct={send.product} onClose={() => setSend((s) => ({ ...s, open: false }))} onDone={refresh} />
    </div>
  )
}
