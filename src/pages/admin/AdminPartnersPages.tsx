// src/pages/admin/AdminPartnersPages.tsx
//
// Dashboard → Certified partners: partners + program settings, challenges, withdrawals, report.
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowUpDown,
  BadgeCheck,
  Check,
  Copy,
  Crown,
  Download,
  Eye,
  Loader2,
  Pencil,
  Plus,
  Receipt,
  Search,
  ShoppingBag,
  Trash2,
  Trophy,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import {
  approveWithdrawal,
  createPartnerChallenge,
  deletePartnerChallenge,
  downloadPartnersExcel,
  getPartnerSettings,
  getPartnersReport,
  listPartnerChallenges,
  listPartners,
  listWithdrawals,
  payWithdrawal,
  rejectWithdrawal,
  updatePartnerChallenge,
  updatePartnerSettings,
} from '../../api/partners'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { ReportsFilterCard } from '../../components/admin/reports/ReportsFilterCard'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { AdminSwitch } from '../../components/admin/ui/AdminSwitch'
import { AdminTabs } from '../../components/admin/ui/AdminTabs'
import { adminInputClass } from '../../components/admin/ui/adminInputStyles'
import { DataTable, type DataTableColumn } from '../../components/admin/ui/DataTable'
import { CustomerDetailsDrawer } from '../../components/admin/customers/CustomerDetailsDrawer'
import { AddPartnerDrawer } from '../../components/admin/partners/AddPartnerDrawer'
import { ChallengeLivePreview, PartnerChallengesPreview, PartnerDashboardPreview } from '../../components/admin/partners/PartnerChallengesPreview'
import { Dialog } from '../../components/admin/ui/Dialog'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { GlassCard } from '../../components/admin/ui/GlassCard'
import { StatCard } from '../../components/admin/ui/StatCard'
import { Skeleton } from '../../components/admin/ui/Skeleton'
import { RankedBarList } from '../../components/admin/reports/RankedBarList'
import { RevenueBarChart } from '../../components/admin/dashboard/charts/RevenueBarChart'
import { AdminInitialsAvatar } from '../../components/admin/ui/AdminInitialsAvatar'
import { customerInitials } from '../../utils/adminOrdersFormat'
import { StatusBadge, type StatusBadgeTone } from '../../components/admin/ui/StatusBadge'
import { focusRingClasses } from '../../components/ui/interactionStyles'
import { ADMIN_CUSTOMERS_PATH, ADMIN_PARTNER_WITHDRAWALS_PATH, ADMIN_REPORTS_PATH } from '../../config/routes'
import { useToast } from '../../context/ToastContext'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { useLoyaltyReport } from '../../hooks/useLoyaltyReport'
import { ApiError } from '../../lib/api'
import { cn } from '../../lib/cn'
import { isAbortError } from '../../lib/isAbortError'
import type {
  ChallengeMetric,
  ChallengePeriod,
  ChallengeReward,
  PartnerChallenge,
  PartnerChallengePayload,
  PartnerListRow,
  PartnerSettings,
  PartnersReport,
  PartnersReportRow,
  WithdrawalRequest,
  WithdrawalStatus,
} from '../../types/partner'
import { formatMoney } from '../../utils/formatProductPrice'

const cardClass = 'flex flex-col gap-4 rounded-[var(--admin-radius-2xl)]'

function useMoney() {
  const { i18n } = useTranslation()
  return (v: number) => formatMoney(v, i18n.language)
}

function Header({ subtitleKey, children }: { subtitleKey: string; children?: ReactNode }) {
  const { t } = useTranslation('partner')
  return (
    <AdminPageHeader
      title={t('admin.title')}
      subtitle={t(subtitleKey)}
      actions={
        children ?? (
          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--admin-nav-active-border)] bg-[var(--admin-nav-active-bg)] px-4 py-2 text-xs text-accent">
            <BadgeCheck size={14} aria-hidden />
            {t('badge')}
          </span>
        )
      }
    />
  )
}

// ── Partners + settings ──

function SettingsCard() {
  const { t } = useTranslation('partner')
  const toast = useToast()
  const { can } = useAdminPermissions()
  const canEdit = can('partners', 'update')
  const [form, setForm] = useState<PartnerSettings | null>(null)
  const [saving, setSaving] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)

  useEffect(() => {
    getPartnerSettings()
      .then((r) => setForm(r.data ?? null))
      .catch(() => toast.error(t('admin.settings.loadFailed')))
  }, [t, toast])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!form) return
    setSaving(true)
    try {
      const r = await updatePartnerSettings({
        partnerCommissionRate: Number(form.partnerCommissionRate),
        partnerMinWithdrawal: Number(form.partnerMinWithdrawal),
        partnerSelfCommission: form.partnerSelfCommission,
      })
      setForm(r.data ?? form)
      toast.success(t('admin.settings.saved'))
    } catch (err) {
      toast.error(t('admin.settings.saveFailed'), err instanceof ApiError ? err.message : undefined)
    } finally {
      setSaving(false)
    }
  }

  if (!form) return <GlassCard strong className={cn(cardClass, 'h-48 animate-pulse')}><span /></GlassCard>
  const num = (key: keyof PartnerSettings, label: string, help: string, suffix: string) => (
    <label className="grid gap-1.5 text-sm font-medium text-primary-text">
      {label}
      <span className="relative">
        <input
          type="number"
          min={0}
          dir="ltr"
          disabled={!canEdit}
          value={String(form[key])}
          onChange={(e) => setForm({ ...form, [key]: e.target.value } as PartnerSettings)}
          className={cn(adminInputClass, 'pe-12')}
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-primary-text/40">{suffix}</span>
      </span>
      <span className="text-xs font-normal text-primary-text/50">{help}</span>
    </label>
  )

  return (
    <>
      <GlassCard strong className={cardClass}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-primary-text">{t('admin.settings.title')}</h2>
            <p className="text-xs text-primary-text/50">{t('admin.settings.subtitle')}</p>
          </div>
          <AdminButton type="button" variant="secondary" size="sm" onClick={() => setPreviewOpen(true)}>
            <Eye size={14} aria-hidden />
            {t('admin.preview.open')}
          </AdminButton>
        </div>
        <form onSubmit={(e) => void submit(e)} className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {num('partnerCommissionRate', t('admin.settings.rate'), t('admin.settings.rateHelp'), '%')}
            {num('partnerMinWithdrawal', t('admin.settings.min'), t('admin.settings.minHelp'), t('challenges.unit.egp'))}
          </div>
          <AdminSwitch
            checked={form.partnerSelfCommission}
            disabled={!canEdit}
            onChange={(v) => setForm({ ...form, partnerSelfCommission: v })}
            label={t('admin.settings.self')}
            description={t('admin.settings.selfHelp')}
          />
          <p className="rounded-xl bg-accent/5 px-3 py-2 text-xs text-primary-text/60">{t('admin.settings.discountNote', { value: form.referralDiscountType === 'percentage' ? `${form.referralDiscountValue}%` : form.referralDiscountValue })}</p>
          {canEdit && (
            <AdminButton type="submit" disabled={saving} className="justify-self-start">
              {saving && <Loader2 size={14} className="animate-spin" aria-hidden />}
              {t('admin.save')}
            </AdminButton>
          )}
        </form>
      </GlassCard>
      <PartnerDashboardPreview open={previewOpen} onClose={() => setPreviewOpen(false)} settings={form} />
    </>
  )
}

type PartnerSort = 'sales' | 'earned' | 'available' | 'since'

/** Copyable referral code chip. */
function CodeChip({ code }: { code?: string }) {
  const { t } = useTranslation('partner')
  const toast = useToast()
  if (!code) return <span className="text-primary-text/40">—</span>
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        void navigator.clipboard?.writeText(code).then(() => toast.success(t('admin.partners.codeCopied', { code })))
      }}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg border border-dashed border-accent/40 bg-accent/10 px-2 py-1 font-mono text-xs font-bold tracking-wider text-accent hover:bg-accent/15',
        focusRingClasses,
      )}
      title={t('admin.partners.copyCode')}
    >
      {code}
      <Copy size={12} aria-hidden />
    </button>
  )
}

export function AdminPartnersPage() {
  const { t, i18n } = useTranslation('partner')
  const { t: tHub } = useTranslation('hub')
  const { can } = useAdminPermissions()
  const [adding, setAdding] = useState(false)
  const money = useMoney()
  const [rows, setRows] = useState<PartnerListRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<PartnerSort>('sales')

  useEffect(() => {
    const controller = new AbortController()
    listPartners({ signal: controller.signal })
      .then((r) => setRows(r.data ?? []))
      .catch((err) => !isAbortError(err) && setError(err instanceof ApiError ? err.message : t('admin.partners.loadFailed')))
      .finally(() => !controller.signal.aborted && setLoading(false))
    return () => controller.abort()
  }, [t, reloadKey])

  const totals = useMemo(
    () =>
      rows.reduce(
        (acc, r) => ({
          monthSales: acc.monthSales + (r.monthSales ?? 0),
          monthOrders: acc.monthOrders + (r.monthOrders ?? 0),
          owed: acc.owed + r.available + (r.holding ?? 0),
          available: acc.available + r.available,
          openWithdrawal: acc.openWithdrawal + r.openWithdrawal,
          requests: acc.requests + (r.openWithdrawal > 0 ? 1 : 0),
          sales: acc.sales + r.sales,
        }),
        { monthSales: 0, monthOrders: 0, owed: 0, available: 0, openWithdrawal: 0, requests: 0, sales: 0 },
      ),
    [rows],
  )

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    const filtered = q
      ? rows.filter((r) => [r.name, r.code, r.phone, r.email].some((v) => v?.toLowerCase().includes(q)))
      : rows
    const key = (r: PartnerListRow) => (sort === 'since' ? new Date(r.since).getTime() : r[sort])
    return [...filtered].sort((a, b) => key(b) - key(a))
  }, [rows, query, sort])

  const topSales = Math.max(1, ...rows.map((r) => r.sales))

  const muted = 'text-primary-text/35'
  const columns: DataTableColumn<PartnerListRow>[] = [
    {
      id: 'name',
      header: t('admin.partners.partner'),
      headerClassName: 'w-[30%] 2xl:w-auto',
      cell: (r) => (
        <div className="flex min-w-[12rem] items-center gap-3">
          <span className="relative shrink-0">
            <AdminInitialsAvatar size="md" initials={customerInitials(r.name)} />
            <span className="absolute -bottom-0.5 -end-0.5 grid size-4 place-items-center rounded-full bg-accent text-white ring-2 ring-card">
              <BadgeCheck size={10} aria-hidden />
            </span>
          </span>
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate text-sm font-semibold text-primary-text" title={r.name}>{r.name}</span>
            <span className="flex flex-wrap items-center gap-x-2 text-xs text-primary-text/50">
              <span dir="ltr" className="tabular-nums">{r.phone || r.email}</span>
              {r.since && (
                <>
                  <span className="size-1 rounded-full bg-primary-text/25" aria-hidden />
                  <span>{t('admin.partners.since', { date: new Date(r.since).toLocaleDateString(i18n.language, { day: 'numeric', month: 'short', year: 'numeric' }) })}</span>
                </>
              )}
            </span>
          </span>
        </div>
      ),
    },
    { id: 'code', header: t('admin.partners.code'), headerClassName: 'w-[1%] whitespace-nowrap 2xl:w-[9rem]', cell: (r) => <CodeChip code={r.code} /> },
    {
      id: 'rate',
      header: t('admin.partners.rate'),
      headerClassName: 'w-[1%] whitespace-nowrap 2xl:w-[8rem]',
      cell: (r) => (
        <span className="flex flex-col items-start gap-1">
          <span className="rounded-lg bg-primary-text/[0.06] px-2 py-0.5 text-sm font-bold tabular-nums text-primary-text">
            {r.rate + (r.boost ?? 0)}%
          </span>
          {(r.boost ?? 0) > 0 && <StatusBadge tone="success">{t('admin.partners.boost', { value: r.boost })}</StatusBadge>}
          {r.customRate && <StatusBadge tone="accent">{t('admin.partners.custom')}</StatusBadge>}
        </span>
      ),
    },
    {
      id: 'sales',
      header: t('admin.partners.sales'),
      headerClassName: 'w-[24%] 2xl:w-[18rem]',
      cell: (r) => (
        <span className="flex min-w-[9rem] max-w-[14rem] flex-col gap-1.5">
          <span className="flex items-baseline justify-between gap-2">
            <b className={cn('text-sm tabular-nums', r.sales > 0 ? 'text-primary-text' : muted)}>{money(r.sales)}</b>
            <span className="text-xs tabular-nums text-primary-text/50">{t('admin.partners.ordersCount', { count: r.orders })}</span>
          </span>
          <span className="h-1 overflow-hidden rounded-full bg-primary-text/[0.08]">
            <span className="block h-full rounded-full bg-accent" style={{ width: `${(r.sales / topSales) * 100}%` }} />
          </span>
          {(r.monthOrders ?? 0) > 0 && (
            <span className="text-[11px] text-primary-text/45">{t('admin.partners.thisMonth', { count: r.monthOrders, amount: money(r.monthSales ?? 0) })}</span>
          )}
        </span>
      ),
    },
    {
      id: 'earned',
      header: t('admin.partners.earned'),
      headerClassName: 'w-[1%] whitespace-nowrap 2xl:w-[9rem]',
      cell: (r) => <span className={cn('whitespace-nowrap text-sm tabular-nums', r.earned > 0 ? 'text-primary-text/80' : muted)}>{money(r.earned)}</span>,
    },
    {
      id: 'available',
      header: t('admin.partners.available'),
      headerClassName: 'w-[1%] whitespace-nowrap 2xl:w-[10rem]',
      cell: (r) => (
        <span className="flex flex-col items-start gap-1">
          <b className={cn('whitespace-nowrap text-sm tabular-nums', r.available > 0 ? 'text-support-success' : muted)}>{money(r.available)}</b>
          {(r.holding ?? 0) > 0 && <span className="text-[11px] text-primary-text/45">{t('admin.partners.holding', { amount: money(r.holding ?? 0) })}</span>}
          {r.openWithdrawal > 0 && <StatusBadge tone="warning">{t('admin.partners.requested', { amount: money(r.openWithdrawal) })}</StatusBadge>}
        </span>
      ),
    },
    {
      id: 'actions',
      header: <span className="sr-only">{t('admin.partners.view')}</span>,
      headerClassName: 'w-[1%]',
      className: 'text-end',
      cell: (r) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            setOpenId(r._id)
          }}
          className={cn(
            'inline-grid size-8 place-items-center rounded-full border border-primary-text/10 bg-card text-primary-text/70 transition-colors hover:bg-primary-text/10 hover:text-primary-text',
            focusRingClasses,
          )}
          aria-label={`${t('admin.partners.view')} ${r.name}`}
          title={t('admin.partners.view')}
        >
          <Eye size={14} aria-hidden />
        </button>
      ),
    },
  ]

  const kpiClass = 'min-h-[6.25rem] min-w-0 flex-1 sm:basis-[calc(50%-0.6rem)] xl:basis-0'
  const kpiIcon = (Icon: typeof Users) => (
    <span className="grid size-8 place-items-center rounded-xl bg-accent/15 text-accent">
      <Icon size={16} aria-hidden />
    </span>
  )

  return (
    <>
      <Header subtitleKey="admin.partners.subtitle">
        {can('partners', 'create') ? (
          <AdminButton onClick={() => setAdding(true)}>
            <Plus size={16} aria-hidden />
            {tHub('admin.add.open')}
          </AdminButton>
        ) : undefined}
      </Header>
      <AddPartnerDrawer open={adding} onClose={() => setAdding(false)} onAdded={() => setReloadKey((k) => k + 1)} />
      <div className="flex flex-col gap-[var(--admin-content-gap-tight)]">
        <div className="flex flex-wrap gap-[var(--admin-content-gap-tight)]">
          <StatCard strong className={kpiClass} icon={kpiIcon(Users)} label={t('admin.partners.kpi.partners')} value={loading ? '…' : String(rows.length)} />
          <StatCard
            strong
            className={kpiClass}
            icon={kpiIcon(ShoppingBag)}
            label={t('admin.partners.kpi.monthSales')}
            value={loading ? '…' : money(totals.monthSales)}
            hint={t('admin.partners.kpi.monthOrders', { count: totals.monthOrders })}
          />
          <StatCard
            strong
            className={kpiClass}
            icon={kpiIcon(Wallet)}
            label={t('admin.partners.kpi.owed')}
            value={loading ? '…' : money(totals.owed)}
            hint={t('admin.partners.kpi.available', { amount: money(totals.available) })}
          />
          <StatCard
            strong
            className={kpiClass}
            icon={kpiIcon(ArrowDownToLine)}
            label={t('admin.partners.kpi.requests')}
            value={loading ? '…' : String(totals.requests)}
            hint={totals.requests ? (
              <Link to={ADMIN_PARTNER_WITHDRAWALS_PATH} className="text-accent hover:underline">
                {t('admin.partners.kpi.requestsAmount', { amount: money(totals.openWithdrawal) })}
              </Link>
            ) : undefined}
          />
        </div>

        <GlassCard strong className={cardClass}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-primary-text">{t('admin.partners.listTitle', { count: rows.length })}</h2>
              <Link to={ADMIN_CUSTOMERS_PATH} className={cn('text-xs text-accent hover:underline', focusRingClasses)}>
                {t('admin.partners.howToAdd')}
              </Link>
            </div>
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              <label className="relative block min-w-0 flex-1 sm:w-64 sm:flex-none">
                <span className="sr-only">{t('admin.partners.search')}</span>
                <Search size={16} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-secondary-text" aria-hidden />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t('admin.partners.search')}
                  autoComplete="off"
                  className={cn('admin-glass h-10 w-full rounded-2xl pe-3 ps-10 text-sm text-primary-text placeholder:text-placeholder-text', focusRingClasses)}
                />
              </label>
              <label className="flex items-center gap-2 text-xs text-secondary-text">
                <ArrowUpDown size={14} aria-hidden />
                <span className="sr-only">{t('admin.partners.sortBy')}</span>
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value as PartnerSort)}
                  className={cn('admin-glass h-10 rounded-2xl px-3 text-sm text-primary-text', focusRingClasses)}
                >
                  {(['sales', 'earned', 'available', 'since'] as const).map((k) => (
                    <option key={k} value={k}>
                      {t(`admin.partners.sort.${k}`)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
          {error ? (
            <EmptyState compact title={error} />
          ) : (
            <DataTable
              columns={columns}
              rows={visible}
              getRowId={(r) => r._id}
              loading={loading}
              emptyTitle={query ? t('admin.partners.noMatch') : t('admin.partners.empty')}
              emptyDescription={query ? undefined : t('admin.partners.emptyHelp')}
              minWidth="760px"
              onRowClick={(row) => setOpenId(row._id)}
            />
          )}
        </GlassCard>
        <SettingsCard />
      </div>
      <CustomerDetailsDrawer
        open={Boolean(openId)}
        customerId={openId}
        onClose={() => {
          setOpenId(null)
          setReloadKey((k) => k + 1)
        }}
      />
    </>
  )
}

// ── Challenges ──

type LevelDraft = { target: string; rewardType: ChallengeReward; value: string }
const EMPTY_LEVEL: LevelDraft = { target: '3', rewardType: 'cash', value: '75' }

function ChallengeDialog({
  open,
  initial,
  partners,
  onClose,
  onSaved,
}: {
  open: boolean
  initial: PartnerChallenge | null
  partners: PartnerListRow[]
  onClose: () => void
  onSaved: () => void
}) {
  const { t, i18n } = useTranslation('partner')
  const toast = useToast()
  const money = useMoney()
  const [nameAr, setNameAr] = useState('')
  const [nameEn, setNameEn] = useState('')
  const [period, setPeriod] = useState<ChallengePeriod>('day')
  const [metric, setMetric] = useState<ChallengeMetric>('orders')
  const [levels, setLevels] = useState<LevelDraft[]>([EMPTY_LEVEL])
  const [audience, setAudience] = useState<'all' | 'some'>('all')
  const [chosen, setChosen] = useState<string[]>([])
  const [startsAt, setStartsAt] = useState('')
  const [endsAt, setEndsAt] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setError(null)
    setNameAr(initial?.nameAr ?? '')
    setNameEn(initial?.nameEn ?? '')
    setPeriod(initial?.period ?? 'day')
    setMetric(initial?.metric ?? 'orders')
    setLevels(initial?.levels.map((l) => ({ target: String(l.target), rewardType: l.rewardType, value: String(l.value) })) ?? [EMPTY_LEVEL])
    setAudience(initial?.audience ?? 'all')
    setChosen(initial?.partners.map((p) => p._id) ?? [])
    setStartsAt(initial?.startsAt ? initial.startsAt.slice(0, 10) : '')
    setEndsAt(initial?.endsAt ? initial.endsAt.slice(0, 10) : '')
  }, [open, initial])

  const prizeText = (l: LevelDraft) =>
    l.rewardType === 'cash' ? money(Number(l.value) || 0) : l.rewardType === 'boost' ? t('challenges.prize.boost', { value: l.value }) : t('challenges.prize.points', { value: l.value })
  const sentence = levels
    .map((l) => t('admin.challenges.sentence', { target: l.target, unit: t(`challenges.metric.${metric}`), period: t(`admin.challenges.periodIn.${period}`), prize: prizeText(l) }))
    .join(' · ')

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    const payload: PartnerChallengePayload = {
      nameAr: nameAr.trim(),
      nameEn: nameEn.trim() || nameAr.trim(),
      period,
      metric,
      levels: levels.map((l) => ({ target: Number(l.target), rewardType: l.rewardType, value: Number(l.value) })),
      audience,
      partners: audience === 'some' ? chosen : [],
      startsAt: period === 'range' && startsAt ? new Date(`${startsAt}T00:00:00+02:00`).toISOString() : null,
      endsAt: period === 'range' && endsAt ? new Date(`${endsAt}T23:59:59+02:00`).toISOString() : null,
    }
    try {
      if (initial) await updatePartnerChallenge(initial._id, payload)
      else await createPartnerChallenge(payload)
      toast.success(t('admin.challenges.saved'))
      onSaved()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('genericError'))
    } finally {
      setSaving(false)
    }
  }

  const select = (value: string, onChange: (v: string) => void, options: [string, string][], label: string) => (
    <label className="grid gap-1.5 text-sm font-medium text-primary-text">
      {label}
      <select className={adminInputClass} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  )

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title={initial ? t('admin.challenges.edit') : t('admin.challenges.new')}
      description={t('admin.challenges.dialogHelp')}
      footer={
        <>
          <AdminButton variant="secondary" onClick={onClose}>
            {t('admin.cancel')}
          </AdminButton>
          <AdminButton type="submit" form="challenge-form" disabled={saving || !nameAr.trim()}>
            {saving && <Loader2 size={14} className="animate-spin" aria-hidden />}
            {t('admin.save')}
          </AdminButton>
        </>
      }
    >
      <form id="challenge-form" onSubmit={(e) => void submit(e)} className="grid gap-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1.5 text-sm font-medium text-primary-text">
            {t('admin.challenges.nameAr')}
            <input dir="rtl" className={adminInputClass} value={nameAr} onChange={(e) => setNameAr(e.target.value)} required maxLength={80} />
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-primary-text">
            {t('admin.challenges.nameEn')}
            <input dir="ltr" className={adminInputClass} value={nameEn} onChange={(e) => setNameEn(e.target.value)} maxLength={80} />
          </label>
          {select(period, (v) => setPeriod(v as ChallengePeriod), (['day', 'week', 'month', 'range'] as const).map((p) => [p, t(`admin.challenges.period.${p}`)]), t('admin.challenges.periodLabel'))}
          {select(metric, (v) => setMetric(v as ChallengeMetric), (['orders', 'newCustomers', 'sales'] as const).map((m) => [m, t(`admin.challenges.metric.${m}`)]), t('admin.challenges.metricLabel'))}
          {period === 'range' && (
            <>
              <label className="grid gap-1.5 text-sm font-medium text-primary-text">
                {t('admin.challenges.from')}
                <input type="date" className={adminInputClass} value={startsAt} onChange={(e) => setStartsAt(e.target.value)} required />
              </label>
              <label className="grid gap-1.5 text-sm font-medium text-primary-text">
                {t('admin.challenges.to')}
                <input type="date" className={adminInputClass} value={endsAt} onChange={(e) => setEndsAt(e.target.value)} required />
              </label>
            </>
          )}
        </div>

        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm font-medium text-primary-text">{t('admin.challenges.levels')}</legend>
          {levels.map((l, i) => (
            <div key={i} className="grid grid-cols-[1fr_1.2fr_1fr_auto] items-center gap-2">
              <input
                type="number"
                min={1}
                dir="ltr"
                aria-label={t('admin.challenges.target')}
                className={adminInputClass}
                value={l.target}
                onChange={(e) => setLevels(levels.map((x, j) => (j === i ? { ...x, target: e.target.value } : x)))}
              />
              <select
                aria-label={t('admin.challenges.rewardLabel')}
                className={adminInputClass}
                value={l.rewardType}
                onChange={(e) => setLevels(levels.map((x, j) => (j === i ? { ...x, rewardType: e.target.value as ChallengeReward } : x)))}
              >
                {(['cash', 'boost', 'points'] as const).map((r) => (
                  <option key={r} value={r}>
                    {t(`admin.challenges.reward.${r}`)}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={0}
                dir="ltr"
                aria-label={t('admin.challenges.value')}
                className={adminInputClass}
                value={l.value}
                onChange={(e) => setLevels(levels.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))}
              />
              <button
                type="button"
                disabled={levels.length === 1}
                onClick={() => setLevels(levels.filter((_, j) => j !== i))}
                aria-label={t('admin.challenges.removeLevel')}
                className={cn('grid size-9 place-items-center rounded-lg text-primary-text/50 hover:bg-support-error/10 hover:text-support-error disabled:opacity-30', focusRingClasses)}
              >
                <X size={15} aria-hidden />
              </button>
            </div>
          ))}
          <div className="grid grid-cols-[1fr_1.2fr_1fr_auto] gap-2 text-[11px] text-primary-text/45">
            <span>{t('admin.challenges.target')}</span>
            <span>{t('admin.challenges.rewardLabel')}</span>
            <span>{t('admin.challenges.value')}</span>
            <span className="w-9" />
          </div>
          {levels.length < 8 && (
            <button
              type="button"
              onClick={() => setLevels([...levels, { target: String((Number(levels.at(-1)?.target) || 0) + 10), rewardType: 'cash', value: '200' }])}
              className={cn('inline-flex items-center gap-1 justify-self-start rounded-lg px-2 py-1 text-xs text-accent hover:bg-accent/10', focusRingClasses)}
            >
              <Plus size={13} aria-hidden />
              {t('admin.challenges.addLevel')}
            </button>
          )}
        </fieldset>

        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm font-medium text-primary-text">{t('admin.challenges.audience')}</legend>
          <div className="flex gap-2">
            {(['all', 'some'] as const).map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setAudience(a)}
                className={cn('rounded-xl border px-3 py-2 text-xs font-semibold', audience === a ? 'border-accent bg-accent/10 text-accent' : 'border-primary-text/10 text-primary-text/60', focusRingClasses)}
              >
                {t(`admin.challenges.audienceOpt.${a}`)}
              </button>
            ))}
          </div>
          {audience === 'some' && (
            <div className="flex max-h-40 flex-wrap gap-1.5 overflow-auto">
              {partners.map((p) => {
                const on = chosen.includes(p._id)
                return (
                  <button
                    key={p._id}
                    type="button"
                    onClick={() => setChosen(on ? chosen.filter((id) => id !== p._id) : [...chosen, p._id])}
                    className={cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs', on ? 'border-accent bg-accent text-white' : 'border-primary-text/15 text-primary-text/70', focusRingClasses)}
                  >
                    {on && <Check size={12} aria-hidden />}
                    {p.name}
                  </button>
                )
              })}
              {partners.length === 0 && <p className="text-xs text-primary-text/45">{t('admin.partners.empty')}</p>}
            </div>
          )}
          <p className="text-xs text-primary-text/45">{t('admin.challenges.audienceHelp')}</p>
        </fieldset>

        <p className="rounded-xl bg-accent/5 px-3 py-2 text-sm text-primary-text" dir={i18n.dir()}>
          {sentence}
        </p>
        <ChallengeLivePreview
          challenge={{
            nameAr: nameAr.trim() || t('admin.preview.sampleName'),
            nameEn: nameEn.trim(),
            period,
            metric,
            audience,
            startsAt: startsAt || null,
            endsAt: endsAt || null,
            levels: levels
              .map((l) => ({ target: Number(l.target) || 0, rewardType: l.rewardType, value: Number(l.value) || 0 }))
              .filter((l) => l.target > 0),
          }}
        />
        {error && <p className="text-sm text-support-error">{error}</p>}
      </form>
    </Dialog>
  )
}

export function AdminPartnerChallengesPage() {
  const { t, i18n } = useTranslation('partner')
  const isAr = i18n.language.startsWith('ar')
  const toast = useToast()
  const money = useMoney()
  const { can } = useAdminPermissions()
  const [rows, setRows] = useState<PartnerChallenge[]>([])
  const [partners, setPartners] = useState<PartnerListRow[]>([])
  const [loading, setLoading] = useState(true)
  const [reload, setReload] = useState(0)
  const [editing, setEditing] = useState<PartnerChallenge | null>(null)
  const [open, setOpen] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([listPartnerChallenges({ signal: controller.signal }), listPartners({ signal: controller.signal })])
      .then(([c, p]) => {
        setRows(c.data ?? [])
        setPartners(p.data ?? [])
      })
      .catch((err) => !isAbortError(err) && toast.error(t('admin.challenges.loadFailed')))
      .finally(() => !controller.signal.aborted && setLoading(false))
    return () => controller.abort()
  }, [reload, t, toast])

  async function remove(c: PartnerChallenge) {
    if (!window.confirm(t('admin.challenges.confirmDelete'))) return
    try {
      const r = await deletePartnerChallenge(c._id)
      toast.success(r.data?.archived ? t('admin.challenges.stopped') : t('admin.challenges.deleted'))
      setReload((n) => n + 1)
    } catch (err) {
      toast.error(t('genericError'), err instanceof ApiError ? err.message : undefined)
    }
  }

  async function toggleActive(c: PartnerChallenge) {
    try {
      await updatePartnerChallenge(c._id, { isActive: !c.isActive })
      setReload((n) => n + 1)
    } catch (err) {
      toast.error(t('genericError'), err instanceof ApiError ? err.message : undefined)
    }
  }

  const prize = (l: PartnerChallenge['levels'][number]) =>
    l.rewardType === 'cash' ? money(l.value) : l.rewardType === 'boost' ? t('challenges.prize.boost', { value: l.value }) : t('challenges.prize.points', { value: l.value })

  return (
    <>
      <Header subtitleKey="admin.challenges.subtitle" />
      <div className="flex flex-col gap-[var(--admin-content-gap-tight)]">
        <GlassCard strong className={cardClass}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-primary-text">{t('admin.challenges.listTitle')}</h2>
              <p className="text-xs text-primary-text/50">{t('challenges.rule')}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <AdminButton variant="secondary" onClick={() => setPreviewOpen(true)} disabled={rows.length === 0}>
                <Eye size={15} aria-hidden />
                {t('admin.preview.open')}
              </AdminButton>
              {can('partners', 'create') && (
                <AdminButton
                  onClick={() => {
                    setEditing(null)
                    setOpen(true)
                  }}
                >
                  <Plus size={15} aria-hidden />
                  {t('admin.challenges.new')}
                </AdminButton>
              )}
            </div>
          </div>
          {loading ? (
            <div className="h-40 animate-pulse rounded-2xl bg-primary-text/[0.04]" />
          ) : rows.length === 0 ? (
            <EmptyState compact title={t('admin.challenges.empty')} description={t('admin.challenges.emptyHelp')} />
          ) : (
            <ul className="grid gap-2">
              {rows.map((c) => (
                <li key={c._id} className={cn('flex flex-wrap items-center gap-3 rounded-2xl border border-primary-text/10 p-3', !c.isActive && 'opacity-55')}>
                  <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl', c.audience === 'some' ? 'bg-support-warning/12 text-support-warning' : 'bg-accent/10 text-accent')}>
                    {c.audience === 'some' ? <Crown size={18} aria-hidden /> : <Trophy size={18} aria-hidden />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <b className="text-sm text-primary-text">{isAr ? c.nameAr : c.nameEn}</b>
                      <StatusBadge tone="neutral">{t(`admin.challenges.period.${c.period}`)}</StatusBadge>
                      {c.audience === 'some' && <StatusBadge tone="warning">{t('admin.challenges.exclusiveFor', { count: c.partners.length })}</StatusBadge>}
                      {c.hiddenFor > 0 && <StatusBadge tone="neutral">{t('admin.challenges.hiddenFor', { count: c.hiddenFor })}</StatusBadge>}
                      {!c.isActive && <StatusBadge tone="danger">{t('admin.challenges.inactive')}</StatusBadge>}
                    </span>
                    <span className="mt-0.5 block text-xs text-primary-text/55">
                      {c.levels.map((l) => `${l.target} ${t(`challenges.metric.${c.metric}`)} → ${prize(l)}`).join(' · ')}
                    </span>
                  </span>
                  <span className="text-xs text-primary-text/55">{t('admin.challenges.stats', { awards: c.awards, paid: money(c.paid) })}</span>
                  {can('partners', 'update') && (
                    <span className="flex items-center gap-1">
                      <AdminSwitch checked={c.isActive} onChange={() => void toggleActive(c)} label={<span className="sr-only">{t('admin.challenges.active')}</span>} />
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(c)
                          setOpen(true)
                        }}
                        aria-label={t('admin.challenges.edit')}
                        className={cn('grid size-8 place-items-center rounded-lg text-primary-text/60 hover:bg-primary-text/10', focusRingClasses)}
                      >
                        <Pencil size={14} aria-hidden />
                      </button>
                      {can('partners', 'delete') && (
                        <button
                          type="button"
                          onClick={() => void remove(c)}
                          aria-label={t('admin.challenges.delete')}
                          className={cn('grid size-8 place-items-center rounded-lg text-primary-text/60 hover:bg-support-error/10 hover:text-support-error', focusRingClasses)}
                        >
                          <Trash2 size={14} aria-hidden />
                        </button>
                      )}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </GlassCard>
      </div>
      <ChallengeDialog
        open={open}
        initial={editing}
        partners={partners}
        onClose={() => setOpen(false)}
        onSaved={() => {
          setOpen(false)
          setReload((n) => n + 1)
        }}
      />
      <PartnerChallengesPreview open={previewOpen} onClose={() => setPreviewOpen(false)} challenges={rows} />
    </>
  )
}

// ── Withdrawals ──

const W_TONE: Record<WithdrawalStatus, StatusBadgeTone> = { pending: 'warning', approved: 'info', paid: 'success', rejected: 'danger' }

export function AdminPartnerWithdrawalsPage() {
  const { t, i18n } = useTranslation('partner')
  const locale = i18n.language
  const toast = useToast()
  const money = useMoney()
  const { can } = useAdminPermissions()
  const [tab, setTab] = useState<WithdrawalStatus | 'all'>('pending')
  const [rows, setRows] = useState<WithdrawalRequest[]>([])
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [reload, setReload] = useState(0)
  const [action, setAction] = useState<{ kind: 'pay' | 'reject'; row: WithdrawalRequest } | null>(null)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    listWithdrawals(tab, { signal: controller.signal })
      .then((r) => {
        setRows(r.data?.list ?? [])
        setCounts(Object.fromEntries((r.data?.counts ?? []).map((c) => [c._id, c.count])))
      })
      .catch((err) => !isAbortError(err) && toast.error(t('admin.withdrawals.loadFailed')))
      .finally(() => !controller.signal.aborted && setLoading(false))
    return () => controller.abort()
  }, [tab, reload, t, toast])

  async function run(fn: () => Promise<unknown>, message: string) {
    setBusy(true)
    try {
      await fn()
      toast.success(message)
      setAction(null)
      setText('')
      setReload((n) => n + 1)
    } catch (err) {
      toast.error(t('genericError'), err instanceof ApiError ? err.message : undefined)
    } finally {
      setBusy(false)
    }
  }

  const canEdit = can('partnerPayouts', 'update')
  const columns: DataTableColumn<WithdrawalRequest>[] = [
    {
      id: 'partner',
      header: t('admin.partners.partner'),
      cell: (r) => (
        <span className="flex flex-col">
          <span className="text-sm font-medium text-primary-text">{r.partner?.name}</span>
          <span className="text-xs text-primary-text/45">{new Date(r.createdAt).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })}</span>
        </span>
      ),
    },
    { id: 'amount', header: t('admin.withdrawals.amount'), className: 'tabular-nums', cell: (r) => <b className="text-primary-text">{money(r.amount)}</b> },
    {
      id: 'method',
      header: t('admin.withdrawals.method'),
      cell: (r) => (
        <span className="flex flex-col text-xs">
          <span className="font-semibold text-primary-text">{t(`methods.type.${r.method.type}`)}</span>
          <span dir="ltr" className="font-mono text-primary-text/80">
            {r.method.account}
          </span>
          <span className="text-primary-text/50">{[r.method.bankName, r.method.provider, r.method.holderName].filter(Boolean).join(' · ')}</span>
        </span>
      ),
    },
    {
      id: 'status',
      header: t('admin.withdrawals.status'),
      cell: (r) => (
        <span className="flex flex-col gap-1">
          <StatusBadge tone={W_TONE[r.status]}>{t(`status.${r.status}`)}</StatusBadge>
          {r.reference && <span className="text-xs text-primary-text/50" dir="ltr">#{r.reference}</span>}
          {r.adminNote && <span className="text-xs text-primary-text/50">{r.adminNote}</span>}
        </span>
      ),
    },
    {
      id: 'actions',
      header: '',
      cell: (r) =>
        canEdit && (r.status === 'pending' || r.status === 'approved') ? (
          <span className="flex flex-wrap gap-1">
            {r.status === 'pending' && (
              <AdminButton size="sm" variant="secondary" disabled={busy} onClick={() => void run(() => approveWithdrawal(r._id), t('admin.withdrawals.approved'))}>
                {t('admin.withdrawals.approve')}
              </AdminButton>
            )}
            <AdminButton size="sm" onClick={() => setAction({ kind: 'pay', row: r })}>
              <Wallet size={13} aria-hidden />
              {t('admin.withdrawals.pay')}
            </AdminButton>
            <AdminButton size="sm" variant="danger" onClick={() => setAction({ kind: 'reject', row: r })}>
              {t('admin.withdrawals.reject')}
            </AdminButton>
          </span>
        ) : null,
    },
  ]

  return (
    <>
      <Header subtitleKey="admin.withdrawals.subtitle" />
      <GlassCard strong className={cardClass}>
        <AdminTabs
          aria-label={t('admin.withdrawals.tabs')}
          value={tab}
          onChange={setTab}
          items={(['pending', 'approved', 'paid', 'rejected', 'all'] as const).map((s) => ({
            value: s,
            label: s === 'all' ? t('admin.withdrawals.all') : t(`status.${s}`),
            count: s === 'all' ? null : counts[s] ?? 0,
          }))}
        />
        <DataTable columns={columns} rows={rows} getRowId={(r) => r._id} loading={loading} emptyTitle={t('admin.withdrawals.empty')} minWidth="820px" />
      </GlassCard>
      <Dialog
        open={Boolean(action)}
        onClose={() => setAction(null)}
        title={action?.kind === 'pay' ? t('admin.withdrawals.payTitle') : t('admin.withdrawals.rejectTitle')}
        description={
          action
            ? t(action.kind === 'pay' ? 'admin.withdrawals.payHelp' : 'admin.withdrawals.rejectHelp', {
                amount: money(action.row.amount),
                name: action.row.partner?.name ?? '',
                method: `${t(`methods.type.${action.row.method.type}`)} ${action.row.method.account}`,
              })
            : undefined
        }
        footer={
          <>
            <AdminButton variant="secondary" onClick={() => setAction(null)}>
              {t('admin.cancel')}
            </AdminButton>
            <AdminButton
              variant={action?.kind === 'reject' ? 'danger' : 'primary'}
              disabled={busy || text.trim().length < 2}
              onClick={() =>
                action &&
                void run(
                  () => (action.kind === 'pay' ? payWithdrawal(action.row._id, text.trim()) : rejectWithdrawal(action.row._id, text.trim())),
                  action.kind === 'pay' ? t('admin.withdrawals.paid') : t('admin.withdrawals.rejected'),
                )
              }
            >
              {busy && <Loader2 size={14} className="animate-spin" aria-hidden />}
              {action?.kind === 'pay' ? t('admin.withdrawals.confirmPay') : t('admin.withdrawals.confirmReject')}
            </AdminButton>
          </>
        }
      >
        <label className="grid gap-1.5 text-sm font-medium text-primary-text">
          {action?.kind === 'pay' ? t('admin.withdrawals.reference') : t('admin.withdrawals.reason')}
          <input
            dir={action?.kind === 'pay' ? 'ltr' : undefined}
            className={adminInputClass}
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={action?.kind === 'pay' ? 120 : 300}
          />
        </label>
      </Dialog>
    </>
  )
}

// ── Report ──

export function AdminPartnersReportPage() {
  const { t } = useTranslation('partner')
  const { t: tc } = useTranslation()
  const toast = useToast()
  const money = useMoney()
  const report = useLoyaltyReport<PartnersReport>(getPartnersReport)
  const data = report.data
  const [exporting, setExporting] = useState<string | null>(null)
  const [metric, setMetric] = useState<'revenue' | 'orders'>('revenue')
  const kpiIcon = (Icon: typeof Users) => (
    <span className="grid size-8 place-items-center rounded-xl bg-accent/15 text-accent">
      <Icon size={16} aria-hidden />
    </span>
  )

  async function exportExcel(partner?: string) {
    setExporting(partner ?? 'all')
    try {
      await downloadPartnersExcel({ ...report.params, ...(partner ? { partner } : {}) })
    } catch {
      toast.error(t('admin.customer.exportFailed'))
    } finally {
      setExporting(null)
    }
  }

  const ranking = data?.ranking ?? []
  const rankOf = (r: PartnersReportRow) => ranking.indexOf(r) + 1
  const columns: DataTableColumn<PartnersReportRow>[] = [
    {
      id: 'rank',
      header: '#',
      cell: (r) => {
        const n = rankOf(r)
        const medal = ['bg-[#f3b33d]/20 text-[#d08300]', 'bg-primary-text/10 text-primary-text/70', 'bg-[#c27c4a]/20 text-[#c27c4a]'][n - 1]
        return (
          <span className={cn('grid size-7 place-items-center rounded-full text-xs font-bold tabular-nums', medal && r.sales > 0 ? medal : 'text-primary-text/45')}>
            {n <= 3 && r.sales > 0 ? <Trophy size={13} aria-hidden /> : n}
          </span>
        )
      },
    },
    {
      id: 'name',
      header: t('admin.partners.partner'),
      cell: (r) => (
        <div className="flex min-w-[11rem] items-center gap-3">
          <AdminInitialsAvatar initials={customerInitials(r.name)} />
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-semibold text-primary-text">{r.name}</span>
            <span className="text-xs text-primary-text/45" dir="ltr">
              {r.code} · {r.rate}%
            </span>
          </span>
        </div>
      ),
    },
    { id: 'orders', header: t('admin.partners.orders'), className: 'tabular-nums', cell: (r) => `${r.orders}${r.reversed ? ` (−${r.reversed})` : ''}` },
    { id: 'customers', header: t('admin.report.customers'), className: 'tabular-nums', cell: (r) => r.customers },
    { id: 'sales', header: t('admin.partners.sales'), className: 'tabular-nums', cell: (r) => money(r.sales) },
    {
      id: 'share',
      header: t('admin.report.share'),
      cell: (r) => (
        <span className="flex items-center gap-2">
          <span className="h-1.5 w-16 overflow-hidden rounded-full bg-primary-text/10">
            <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.min(100, r.share)}%` }} />
          </span>
          <span className="text-xs tabular-nums">{r.share}%</span>
        </span>
      ),
    },
    { id: 'commission', header: t('admin.report.commission'), className: 'tabular-nums', cell: (r) => money(r.commission) },
    { id: 'challenges', header: t('admin.report.challenges'), className: 'tabular-nums', cell: (r) => money(r.challenges) },
    { id: 'total', header: t('admin.report.total'), className: 'tabular-nums', cell: (r) => <b className="text-primary-text">{money(r.total)}</b> },
    {
      id: 'excel',
      header: '',
      cell: (r) => (
        <button
          type="button"
          onClick={() => void exportExcel(r._id)}
          disabled={Boolean(exporting)}
          className={cn('inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-accent hover:bg-accent/10', focusRingClasses)}
        >
          {exporting === r._id ? <Loader2 size={12} className="animate-spin" aria-hidden /> : <Download size={12} aria-hidden />}
          Excel
        </button>
      ),
    },
  ]

  return (
    <>
      <Link to={ADMIN_REPORTS_PATH} className={cn('mb-3 inline-flex items-center gap-2 rounded-lg text-sm text-secondary-text hover:text-primary-text', focusRingClasses)}>
        <ArrowLeft size={15} aria-hidden className="rtl:-scale-x-100" />
        {tc('admin.reports.index.back')}
      </Link>
      <AdminPageHeader
        title={t('admin.report.title')}
        subtitle={t('admin.report.subtitle')}
        actions={
          <AdminButton onClick={() => void exportExcel()} disabled={Boolean(exporting) || !data}>
            {exporting === 'all' ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Download size={14} aria-hidden />}
            {t('admin.report.exportAll')}
          </AdminButton>
        }
      />
      <div className="flex flex-col gap-[var(--admin-content-gap-tight)]">
        <ReportsFilterCard
          period={report.period}
          dateFrom={report.dateFrom}
          dateTo={report.dateTo}
          onPeriodChange={report.setPeriod}
          onDateFromChange={report.setDateFrom}
          onDateToChange={report.setDateTo}
          showSearch={false}
          disabled={report.loading}
          reportPeriod={data ? { start: data.period.start, end: data.period.end, days: data.period.days } : null}
        />
        {report.error ? (
          <EmptyState title={t('admin.report.loadFailed')} description={report.error} />
        ) : (
          <>
            <div className="grid gap-[var(--admin-content-gap-tight)] sm:grid-cols-2 xl:grid-cols-4">
              <StatCard strong icon={kpiIcon(ShoppingBag)} label={t('admin.report.kpi.sales')} value={report.loading ? '…' : money(data?.totals.sales ?? 0)} hint={data ? t('admin.report.kpi.share', { value: data.totals.share }) : undefined} />
              <StatCard strong icon={kpiIcon(Receipt)} label={t('admin.report.kpi.orders')} value={report.loading ? '…' : String(data?.totals.orders ?? 0)} hint={data ? t('admin.report.kpi.partners', { count: data.totals.partners }) : undefined} />
              <StatCard strong icon={kpiIcon(Wallet)} label={t('admin.report.kpi.owed')} value={report.loading ? '…' : money(data?.totals.total ?? 0)} hint={data ? t('admin.report.kpi.split', { commission: money(data.totals.commission), challenges: money(data.totals.challenges) }) : undefined} />
              <StatCard strong icon={kpiIcon(ArrowDownToLine)} label={t('admin.report.kpi.paid')} value={report.loading ? '…' : money(data?.totals.paid ?? 0)} />
            </div>

            {data && data.totals.orders === 0 && !report.loading ? (
              <GlassCard strong className={cardClass}>
                <EmptyState title={t('admin.report.emptyTitle')} description={t('admin.report.emptyHelp')} />
              </GlassCard>
            ) : (
              <div className="grid gap-[var(--admin-content-gap-tight)] xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                <GlassCard strong className={cardClass}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-bold text-primary-text">{t('admin.report.chartTitle')}</h2>
                      <p className="text-xs text-secondary-text">
                        {t(data?.interval === 'weekly' ? 'admin.report.chartWeekly' : 'admin.report.chartDaily')}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {(['revenue', 'orders'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setMetric(m)}
                          className={cn(
                            'rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
                            metric === m ? 'bg-accent text-on-emphasis' : 'border border-primary-text/10 bg-card text-secondary-text hover:bg-primary-text/[0.07]',
                            focusRingClasses,
                          )}
                        >
                          {t(`admin.report.metric.${m}`)}
                        </button>
                      ))}
                    </div>
                  </div>
                  {report.loading || !data ? (
                    <Skeleton className="h-64 rounded-2xl" />
                  ) : (
                    <RevenueBarChart
                      points={data.series.map((p) => ({ date: p.date, revenue: p.sales, orders: p.orders }))}
                      metric={metric}
                      maxBars={31}
                    />
                  )}
                </GlassCard>
                <GlassCard strong className={cardClass}>
                  <div>
                    <h2 className="text-base font-bold text-primary-text">{t('admin.report.topTitle')}</h2>
                    <p className="text-xs text-secondary-text">{t('admin.report.topHelp')}</p>
                  </div>
                  {report.loading ? (
                    <Skeleton className="h-48 rounded-2xl" />
                  ) : (
                    <RankedBarList
                      items={ranking
                        .filter((r) => r.sales > 0)
                        .slice(0, 6)
                        .map((r) => ({
                          id: r._id,
                          title: r.name,
                          subtitle: t('admin.report.topSub', { orders: r.orders, share: r.share }),
                          value: r.sales,
                          valueLabel: money(r.sales),
                        }))}
                    />
                  )}
                </GlassCard>
              </div>
            )}

            {data && (
              <div className="grid gap-[var(--admin-content-gap-tight)] md:grid-cols-2">
                <GlassCard strong className={cardClass}>
                  <div className="flex items-center gap-2.5">
                    {kpiIcon(Trophy)}
                    <h2 className="text-base font-bold text-primary-text">{t('admin.report.challengesTitle')}</h2>
                  </div>
                  <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {[
                      [t('admin.report.ch.count'), String(data.challengeSummary.count), t('admin.report.ch.confirmed', { count: data.challengeSummary.confirmed })],
                      [t('admin.report.ch.cash'), money(data.challengeSummary.cash), ''],
                      [t('admin.report.ch.points'), data.challengeSummary.points.toLocaleString('en-US'), ''],
                      [t('admin.report.ch.boosts'), String(data.challengeSummary.boosts), ''],
                    ].map(([label, value, hint]) => (
                      <div key={label} className="rounded-2xl bg-primary-text/[0.04] px-3 py-2.5">
                        <dt className="text-xs text-secondary-text">{label}</dt>
                        <dd className="mt-0.5 text-lg font-bold tabular-nums text-primary-text">{value}</dd>
                        {hint && <dd className="text-[11px] text-primary-text/45">{hint}</dd>}
                      </div>
                    ))}
                  </dl>
                </GlassCard>
                <GlassCard strong className={cardClass}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      {kpiIcon(ArrowDownToLine)}
                      <h2 className="text-base font-bold text-primary-text">{t('admin.report.withdrawalsTitle')}</h2>
                    </div>
                    <Link to={ADMIN_PARTNER_WITHDRAWALS_PATH} className={cn('text-xs text-accent hover:underline', focusRingClasses)}>
                      {t('admin.report.openWithdrawals')}
                    </Link>
                  </div>
                  <ul className="grid gap-2">
                    {(['pending', 'approved', 'paid', 'rejected'] as const).map((st) => {
                      const w = data.withdrawalSummary[st]
                      return (
                        <li key={st} className="flex items-center justify-between gap-3 rounded-2xl bg-primary-text/[0.04] px-3 py-2">
                          <span className="flex items-center gap-2">
                            <StatusBadge tone={W_TONE[st]}>{t(`status.${st}`)}</StatusBadge>
                            <span className="text-xs text-secondary-text">{t('admin.report.wCount', { count: w.count })}</span>
                          </span>
                          <b className="text-sm tabular-nums text-primary-text">{money(w.amount)}</b>
                        </li>
                      )
                    })}
                  </ul>
                </GlassCard>
              </div>
            )}

            <GlassCard strong className={cardClass}>
              <h2 className="text-base font-bold text-primary-text">{t('admin.report.ranking')}</h2>
              <DataTable columns={columns} rows={ranking} getRowId={(r) => r._id} loading={report.loading} emptyTitle={t('admin.partners.empty')} minWidth="980px" />
            </GlassCard>
          </>
        )}
      </div>
    </>
  )
}
