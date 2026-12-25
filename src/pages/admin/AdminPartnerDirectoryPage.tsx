// src/pages/admin/AdminPartnerDirectoryPage.tsx — every partner: status filter, search, sort, pages.
import { AlertTriangle, ExternalLink, Gift, Mail, Plus, Search, X } from 'lucide-react'
import { useEffect, useState, type MouseEvent, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { getPartnerDirectory } from '../../api/partnerAdmin'
import { AddPartnerDrawer } from '../../components/admin/partners/AddPartnerDrawer'
import { AdminPageHeader, DataTable, OwnPosts, type DataTableColumn, PartnerLink, Pill, SectionCard, StatusBadge } from '../../components/admin/partners/hub/kit'
import { tierLabel, useApi, useMoneyFmt, useNumFmt, usePT } from '../../components/admin/partners/hub/hooks'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { AdminInitialsAvatar } from '../../components/admin/ui/AdminInitialsAvatar'
import { AdminPagination } from '../../components/admin/ui/AdminPagination'
import { AdminTabs } from '../../components/admin/ui/AdminTabs'
import { adminInputClass } from '../../components/admin/ui/adminInputStyles'
import { Select } from '../../components/admin/ui/Select'
import { SendDialog } from '../../components/admin/partners/work/StockDialogs'
import type { PickedPartner } from '../../components/admin/partners/work/helpers'
import { ADMIN_PARTNER_MESSAGES_PATH, adminPartnerPath } from '../../config/routes'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { customerInitials } from '../../utils/adminOrdersFormat'
import type { DirectoryQuery } from '../../api/partnerAdmin'
import type { DirectoryRow, DirectorySegment } from '../../types/partnerAdmin'

type Sort = DirectoryQuery['sort']

const DAY = 86_400_000

/** One human line about the last sale. */
function useSaleLine() {
  const { t } = usePT()
  return (iso?: string | null): { text: string; stale: boolean } => {
    if (!iso) return { text: t('directory.sale.never'), stale: true }
    const days = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / DAY))
    if (days === 0) return { text: t('directory.sale.today'), stale: false }
    if (days === 1) return { text: t('directory.sale.yesterday'), stale: false }
    if (days < 7) return { text: t('directory.sale.days', { count: days }), stale: false }
    if (days < 14) return { text: t('directory.sale.week'), stale: true }
    if (days < 60) return { text: t('directory.sale.weeks', { count: Math.floor(days / 7) }), stale: true }
    return { text: t('directory.sale.months', { count: Math.floor(days / 30) }), stale: true }
  }
}

function IconAction({ label, onClick, children }: { label: string; onClick: (e: MouseEvent<HTMLElement>) => void; children: ReactNode }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation()
        onClick(e)
      }}
      className="inline-flex size-9 items-center justify-center rounded-lg text-secondary-text transition-colors hover:bg-primary-text/[0.06] hover:text-primary-text focus-visible:outline-2 focus-visible:outline-accent"
    >
      {children}
    </button>
  )
}

export function AdminPartnerDirectoryPage() {
  const { t, i18n } = usePT()
  const lang = i18n.language
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const tierKey = params.get('tier') ?? ''
  const noAccounts = params.get('accounts') === 'missing'
  const money = useMoneyFmt()
  const num = useNumFmt()
  const { can } = useAdminPermissions()
  const saleLine = useSaleLine()
  const [segment, setSegment] = useState<DirectorySegment>('all')
  const [sort, setSort] = useState<Sort>('sales')
  const [page, setPage] = useState(1)
  const [input, setInput] = useState('')
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState(false)
  const [sendTo, setSendTo] = useState<PickedPartner[] | null>(null)

  useEffect(() => {
    const id = window.setTimeout(() => {
      setQ(input)
      setPage(1)
    }, 300)
    return () => window.clearTimeout(id)
  }, [input])

  const { data, loading, reload } = useApi(
    (signal) => getPartnerDirectory({ status: 'all', segment, q, sort, page, tier: tierKey || undefined, accounts: noAccounts ? 'missing' : undefined }, { signal }),
    [segment, q, sort, page, tierKey, noAccounts],
  )
  const showMoney = Boolean(data?.money)
  const counts = data?.counts
  const sellingNow = counts?.selling

  const message = (r: DirectoryRow) => navigate(`${ADMIN_PARTNER_MESSAGES_PATH}?to=${r._id}&name=${encodeURIComponent(r.name)}`)
  const openPartner = (r: DirectoryRow) => navigate(adminPartnerPath(r._id))
  const sendProduct = (r: DirectoryRow) => setSendTo([{ _id: r._id, name: r.name, code: r.code }])
  const canWrite = can('partners', 'create')

  const nameCell = (r: DirectoryRow) => (
    <span className="flex min-w-0 items-center gap-3">
      <AdminInitialsAvatar initials={customerInitials(r.name)} size="sm" />
      <span className="flex min-w-0 flex-col items-start">
        <span className="flex max-w-full flex-wrap items-center gap-1.5">
          <PartnerLink id={r._id} name={r.name} className="truncate" />
          {r.demo && <Pill tone="warning">{t('sample')}</Pill>}
          {r.status === 'suspended' && <StatusBadge tone="danger">{t('status.suspended')}</StatusBadge>}
        </span>
        <span className="flex max-w-full flex-wrap items-center gap-x-1.5 text-xs text-primary-text/70">
          <span dir="ltr" className="font-mono font-semibold text-accent">{r.code}</span>
          {r.instagram ? (
            <>
              <span aria-hidden>·</span>
              <bdi dir="ltr" className="truncate">@{r.instagram.replace(/^@/, '')}</bdi>
            </>
          ) : null}
          {noAccounts && r.missingAccounts?.length ? <span className="text-support-warning">· {t('directory.lacks', { list: r.missingAccounts.map((x) => t(`partner.f.${x}`)).join(lang === 'ar' ? ' و' : ' and ') })}</span> : null}
        </span>
      </span>
    </span>
  )

  const levelText = (r: DirectoryRow) => `${tierLabel(r.tier, lang)} · ${r.rate}%`

  const activityCell = (r: DirectoryRow) => {
    const sale = saleLine(r.lastSaleAt ?? r.lastOrderAt)
    const follow = r.followUp ?? []
    return (
      <span className="flex min-w-0 flex-col items-start gap-0.5">
        <span className={sale.stale ? 'text-sm text-primary-text/70' : 'text-sm text-primary-text'}>{sale.text}</span>
        {follow.length > 0 && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-support-warning">
            <AlertTriangle size={12} aria-hidden />
            {follow.map((f) => t(`directory.follow.${f}`, { defaultValue: f })).join(' · ')}
          </span>
        )}
        {(r.ownPosts ?? 0) > 0 && <OwnPosts value={r.ownPosts} compact />}
      </span>
    )
  }

  const actions = (r: DirectoryRow) => (
    <span className="inline-flex items-center justify-end gap-0.5">
      {canWrite && (
        <IconAction label={t('directory.act.message')} onClick={() => message(r)}>
          <Mail size={16} aria-hidden />
        </IconAction>
      )}
      {canWrite && r.status === 'active' && (
        <IconAction label={t('directory.act.send')} onClick={() => sendProduct(r)}>
          <Gift size={16} aria-hidden />
        </IconAction>
      )}
      <IconAction label={t('directory.act.open')} onClick={() => openPartner(r)}>
        <ExternalLink size={16} aria-hidden />
      </IconAction>
    </span>
  )

  const columns: DataTableColumn<DirectoryRow>[] = [
    { id: 'partner', header: t('directory.col.partner'), cell: nameCell },
    { id: 'level', header: t('directory.col.level'), cell: (r) => <Pill tone="accent">{levelText(r)}</Pill> },
    {
      id: 'sales',
      header: t('directory.col.sales'),
      className: 'tabular-nums',
      cell: (r) => (
        <span className="flex flex-col">
          <b className="text-primary-text">{money(r.monthSales)}</b>
          <span className="text-xs text-primary-text/70">{t('directory.orders', { count: r.monthOrders })}</span>
        </span>
      ),
    },
    ...(showMoney
      ? ([
          {
            id: 'available',
            header: t('directory.col.available'),
            className: 'tabular-nums',
            cell: (r) => (
              <span className="flex flex-col">
                <b className="text-primary-text">{money(r.available ?? 0)}</b>
                {(r.holding ?? 0) > 0 && <span className="text-xs text-primary-text/70">{t('directory.holding', { amount: money(r.holding ?? 0) })}</span>}
                {(r.onTheWay ?? 0) > 0 && <span className="text-xs text-primary-text/70">{t('directory.onTheWay', { amount: money(r.onTheWay ?? 0) })}</span>}
              </span>
            ),
          },
        ] as DataTableColumn<DirectoryRow>[])
      : []),
    { id: 'activity', header: t('directory.col.activity'), cell: activityCell },
    { id: 'actions', header: '', className: 'text-end', cell: actions },
  ]

  const segments: { value: DirectorySegment; label: ReactNode; count: number | null }[] = [
    { value: 'all', label: t('directory.seg.all'), count: counts?.all !== undefined ? counts.all + (counts.suspended ?? 0) : null },
    { value: 'selling', label: t('directory.seg.selling'), count: counts?.selling ?? null },
    {
      value: 'followUp',
      label: (
        <span className="inline-flex items-center gap-1">
          <AlertTriangle size={13} aria-hidden className="text-support-warning" />
          {t('directory.seg.followUp')}
        </span>
      ),
      count: counts?.followUp ?? null,
    },
    { value: 'sleeping', label: t('directory.seg.sleeping'), count: counts?.sleeping ?? null },
    { value: 'suspended', label: t('directory.seg.suspended'), count: counts?.suspended ?? null },
  ]

  const rows = data?.rows ?? []
  const subtitle = counts?.all !== undefined
    ? sellingNow !== undefined
      ? t('directory.lead', { total: num(counts.all), selling: num(sellingNow) })
      : t('directory.leadTotal', { total: num(counts.all) })
    : t('directory.subtitle')

  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader
        title={t('directory.title')}
        subtitle={subtitle}
        actions={
          canWrite ? (
            <AdminButton onClick={() => setAdding(true)}>
              <Plus size={16} aria-hidden />
              {t('directory.add')}
            </AdminButton>
          ) : undefined
        }
      />
      <AddPartnerDrawer open={adding} onClose={() => setAdding(false)} onAdded={reload} />
      <SendDialog open={sendTo !== null} initialPartners={sendTo ?? undefined} onClose={() => setSendTo(null)} onDone={reload} />
      <SectionCard>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="max-w-full overflow-x-auto">
            <AdminTabs<DirectorySegment>
              aria-label={t('directory.statusTabs')}
              value={segment}
              onChange={(v) => {
                setSegment(v)
                setPage(1)
              }}
              items={segments}
            />
          </div>
          <div className="flex w-full flex-wrap items-center gap-2 md:w-auto">
            <span className="relative w-full sm:w-60">
              <Search size={15} aria-hidden className="pointer-events-none absolute inset-y-0 start-3 my-auto text-primary-text/40" />
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t('directory.search')}
                aria-label={t('directory.search')}
                className={`${adminInputClass} w-full ps-9`}
              />
            </span>
            <div className="w-full sm:w-56">
              <Select
                aria-label={t('directory.sort')}
                size="toolbar"
                value={sort}
                onValueChange={(v) => {
                  setSort(v as Sort)
                  setPage(1)
                }}
                options={(['sales', 'active', 'name', 'since', 'level'] as const).map((s) => ({ value: s, label: t(`directory.sorts.${s}`) }))}
              />
            </div>
          </div>
        </div>

        {(counts?.noAccounts ?? 0) > 0 || noAccounts ? (
          <button
            type="button"
            aria-pressed={noAccounts}
            onClick={() => {
              setPage(1)
              setParams((prev) => {
                const next = new URLSearchParams(prev)
                if (noAccounts) next.delete('accounts')
                else next.set('accounts', 'missing')
                return next
              })
            }}
            className={`inline-flex items-center gap-2 self-start rounded-full border px-3.5 py-1.5 text-sm transition-colors ${noAccounts ? 'border-accent/40 bg-accent/10 font-semibold text-accent' : 'border-primary-text/10 text-primary-text/80 hover:border-primary-text/25'}`}
          >
            {t('directory.noAccounts', { n: num(counts?.noAccounts ?? 0) })}
            {noAccounts ? <X size={14} aria-hidden /> : null}
          </button>
        ) : null}

        {tierKey && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/12 py-1 ps-3 pe-1.5 text-sm font-medium text-accent">
              {t('directory.tierChip', { name: tierLabel(data?.tier ?? tierKey, lang) })}
              <button
                type="button"
                aria-label={t('directory.clearTier')}
                title={t('directory.clearTier')}
                onClick={() => {
                  setParams((prev) => {
                    const next = new URLSearchParams(prev)
                    next.delete('tier')
                    return next
                  }, { replace: true })
                  setPage(1)
                }}
                className="rounded-full p-1 hover:bg-accent/15"
              >
                <X size={13} aria-hidden />
              </button>
            </span>
          </div>
        )}

        <div className="hidden md:block">
          <DataTable
            flat
            pageSize={0}
            columns={columns}
            rows={rows}
            getRowId={(r) => r._id}
            loading={loading && !data}
            emptyTitle={t(`directory.empty.${segment}`)}
            minWidth="860px"
            onRowClick={openPartner}
            pagination={
              data && data.pages > 1
                ? { page: data.page, totalPages: data.pages, onPageChange: setPage, summary: t('directory.summary', { shown: num(rows.length), total: num(data.total) }) }
                : undefined
            }
          />
        </div>

        <div className="flex flex-col gap-3 md:hidden">
          {loading && !data ? (
            <p className="py-8 text-center text-sm text-secondary-text">…</p>
          ) : rows.length === 0 ? (
            <p className="py-8 text-center text-sm text-secondary-text">{t(`directory.empty.${segment}`)}</p>
          ) : (
            rows.map((r) => (
              <div
                key={r._id}
                role="link"
                tabIndex={0}
                onClick={() => openPartner(r)}
                onKeyDown={(e) => e.key === 'Enter' && openPartner(r)}
                className="flex cursor-pointer flex-col gap-3 rounded-xl border border-primary-text/10 p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  {nameCell(r)}
                  <Pill tone="accent">{levelText(r)}</Pill>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm tabular-nums">
                  <span className="flex flex-col">
                    <span className="text-xs text-primary-text/70">{t('directory.col.sales')}</span>
                    <b className="text-primary-text">{money(r.monthSales)}</b>
                    <span className="text-xs text-primary-text/70">{t('directory.orders', { count: r.monthOrders })}</span>
                  </span>
                  {showMoney && (
                    <span className="flex flex-col">
                      <span className="text-xs text-primary-text/70">{t('directory.col.available')}</span>
                      <b className="text-primary-text">{money(r.available ?? 0)}</b>
                    </span>
                  )}
                </div>
                <div className="flex items-end justify-between gap-2">
                  {activityCell(r)}
                  {actions(r)}
                </div>
              </div>
            ))
          )}
          {data && data.pages > 1 && (
            <AdminPagination page={data.page} totalPages={data.pages} onPageChange={setPage} summary={t('directory.summary', { shown: num(rows.length), total: num(data.total) })} />
          )}
        </div>
      </SectionCard>
    </div>
  )
}
