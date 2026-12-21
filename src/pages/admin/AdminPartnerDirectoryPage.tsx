// src/pages/admin/AdminPartnerDirectoryPage.tsx — every partner: status filter, search, sort, pages.
import { Plus, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getPartnerDirectory } from '../../api/partnerAdmin'
import { AddPartnerDrawer } from '../../components/admin/partners/AddPartnerDrawer'
import { AdminPageHeader, CommitmentBar, DataTable, OwnPosts, type DataTableColumn, PartnerLink, Pill, SectionCard, StatusBadge } from '../../components/admin/partners/hub/kit'
import { tierLabel, useApi, useDateFmt, useMoneyFmt, useNumFmt, usePT } from '../../components/admin/partners/hub/hooks'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { adminButtonClasses } from '../../components/admin/ui/adminButtonStyles'
import { AdminInitialsAvatar } from '../../components/admin/ui/AdminInitialsAvatar'
import { AdminTabs } from '../../components/admin/ui/AdminTabs'
import { adminInputClass } from '../../components/admin/ui/adminInputStyles'
import { Select } from '../../components/admin/ui/Select'
import { adminPartnerPath } from '../../config/routes'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { customerInitials } from '../../utils/adminOrdersFormat'
import type { DirectoryQuery } from '../../api/partnerAdmin'
import type { DirectoryRow } from '../../types/partnerAdmin'

type Status = DirectoryQuery['status']
type Sort = DirectoryQuery['sort']

export function AdminPartnerDirectoryPage() {
  const { t, i18n } = usePT()
  const lang = i18n.language
  const navigate = useNavigate()
  const money = useMoneyFmt()
  const num = useNumFmt()
  const date = useDateFmt()
  const { can } = useAdminPermissions()
  const [status, setStatus] = useState<Status>('active')
  const [sort, setSort] = useState<Sort>('sales')
  const [page, setPage] = useState(1)
  const [input, setInput] = useState('')
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState(false)

  useEffect(() => {
    const id = window.setTimeout(() => {
      setQ(input)
      setPage(1)
    }, 300)
    return () => window.clearTimeout(id)
  }, [input])

  const { data, loading, reload } = useApi(
    (signal) => getPartnerDirectory({ status, q, sort, page }, { signal }),
    [status, q, sort, page],
  )
  const showMoney = Boolean(data?.money)

  const columns: DataTableColumn<DirectoryRow>[] = [
    {
      id: 'partner',
      header: t('directory.col.partner'),
      cell: (r) => (
        <span className="flex min-w-0 items-center gap-3">
          <AdminInitialsAvatar initials={customerInitials(r.name)} size="sm" />
          <span className="flex min-w-0 flex-col items-start">
            <span className="flex max-w-full flex-wrap items-center gap-1.5">
              <PartnerLink id={r._id} name={r.name} className="truncate" />
              {r.status === 'suspended' && <StatusBadge tone="danger">{t('status.suspended')}</StatusBadge>}
              {r.hasOwnTabs && <Pill>{t('directory.ownTabs')}</Pill>}
            </span>
            <span dir="ltr" className="font-mono text-xs font-semibold text-accent">{r.code}</span>
          </span>
        </span>
      ),
    },
    { id: 'level', header: t('directory.col.level'), cell: (r) => <Pill tone="accent">{tierLabel(r.tier, lang)}</Pill> },
    {
      id: 'rate',
      header: t('directory.col.rate'),
      className: 'tabular-nums',
      cell: (r) => (
        <span className="flex flex-col">
          <span dir="ltr" className="w-fit text-sm text-primary-text">{r.rate}%</span>
          {r.customRate !== null && r.customRate !== undefined ? <span className="text-xs text-primary-text/70">{t('directory.custom')}</span> : null}
        </span>
      ),
    },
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
                {(r.onTheWay ?? 0) > 0 && <span className="text-xs text-primary-text/70">{t('directory.onTheWay', { amount: money(r.onTheWay ?? 0) })}</span>}
              </span>
            ),
          },
        ] as DataTableColumn<DirectoryRow>[])
      : []),
    { id: 'commitment', header: t('directory.col.commitment'), cell: (r) => <CommitmentBar value={r.commitment} /> },
    { id: 'ownPosts', header: t('ownPosts.label'), cell: (r) => <OwnPosts value={r.ownPosts} compact /> },
    { id: 'last', header: t('directory.col.lastOrder'), cell: (r) => <span className="text-sm text-primary-text/70">{r.lastOrderAt ? date(r.lastOrderAt) : '—'}</span> },
    {
      id: 'open',
      header: '',
      className: 'text-end',
      cell: (r) => <Link to={adminPartnerPath(r._id)} onClick={(e) => e.stopPropagation()} className={adminButtonClasses({ variant: 'secondary', size: 'sm' })}>{t('directory.open')}</Link>,
    },
  ]

  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader
        title={t('directory.title')}
        subtitle={t('directory.subtitle')}
        actions={
          can('partners', 'create') ? (
            <AdminButton onClick={() => setAdding(true)}>
              <Plus size={16} aria-hidden />
              {t('directory.add')}
            </AdminButton>
          ) : undefined
        }
      />
      <AddPartnerDrawer open={adding} onClose={() => setAdding(false)} onAdded={reload} />
      <SectionCard>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <AdminTabs<Status>
            aria-label={t('directory.statusTabs')}
            value={status}
            onChange={(v) => {
              setStatus(v)
              setPage(1)
            }}
            items={[
              { value: 'active', label: t('status.active'), count: data?.counts.active ?? null },
              { value: 'suspended', label: t('status.suspended'), count: data?.counts.suspended ?? null },
              { value: 'all', label: t('directory.all'), count: data ? data.counts.active + data.counts.suspended : null },
            ]}
          />
          <div className="flex flex-wrap items-center gap-2">
            <span className="relative">
              <Search size={15} aria-hidden className="pointer-events-none absolute inset-y-0 start-3 my-auto text-primary-text/40" />
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t('directory.search')}
                aria-label={t('directory.search')}
                className={`${adminInputClass} w-60 ps-9`}
              />
            </span>
            <div className="w-56">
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
        <DataTable
          flat
          pageSize={0}
          columns={columns}
          rows={data?.rows ?? []}
          getRowId={(r) => r._id}
          loading={loading && !data}
          emptyTitle={t('directory.empty')}
          minWidth="900px"
          onRowClick={(r) => navigate(adminPartnerPath(r._id))}
          pagination={
            data && data.pages > 1
              ? { page: data.page, totalPages: data.pages, onPageChange: setPage, summary: t('directory.summary', { shown: num(data.rows.length), total: num(data.total) }) }
              : undefined
          }
        />
      </SectionCard>
    </div>
  )
}
