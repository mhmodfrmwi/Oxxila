// src/pages/admin/AdminPartnerPage.tsx — one partner: sales and money, their details, what they see.
import { ArrowLeft, Eye, Mail, MinusCircle, PauseCircle, PlayCircle, Wallet } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getPartnerHub, reactivatePartner, updatePartnerTerms } from '../../api/partnerAdmin'
import { AdjustDialog, PreviewDialog, SuspendDialog } from '../../components/admin/partners/hub/PartnerDialogs'
import { ChangeLevel } from '../../components/admin/partners/hub/ChangeLevel'
import { PartnerViewEditor } from '../../components/admin/partners/hub/PartnerViewEditor'
import { ErrorBlock, Fact, LoadingBlock, Pill, SectionCard } from '../../components/admin/partners/hub/kit'
import { errMsg, tierLabel, useApi, useDateFmt, useMoneyFmt, useNumFmt, usePT } from '../../components/admin/partners/hub/hooks'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { AdminInitialsAvatar } from '../../components/admin/ui/AdminInitialsAvatar'
import { AdminTabs } from '../../components/admin/ui/AdminTabs'
import { adminInputClass } from '../../components/admin/ui/adminInputStyles'
import { DataTable, type DataTableColumn } from '../../components/admin/ui/DataTable'
import { StatCard } from '../../components/admin/ui/StatCard'
import { ADMIN_PARTNER_LIST_PATH, ADMIN_PARTNER_MESSAGES_PATH } from '../../config/routes'
import { useToast } from '../../context/ToastContext'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { cn } from '../../lib/cn'
import { customerInitials } from '../../utils/adminOrdersFormat'
import type { LedgerRow, PartnerHub } from '../../types/partnerAdmin'
import { focusRingClasses } from '../../components/ui/interactionStyles'

type Tab = 'sales' | 'data' | 'view'
type OrderRow = PartnerHub['orders'][number]

const STATE_TONE = { onway: 'warning', available: 'success', cancelled: 'danger' } as const

function MonthBars({ months }: { months: { month: string; sales: number }[] }) {
  const { i18n } = usePT()
  const money = useMoneyFmt()
  const max = Math.max(1, ...months.map((m) => m.sales))
  const label = (m: string) => new Date(`${m}-15T00:00:00Z`).toLocaleDateString(i18n.language === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { month: 'short', timeZone: 'UTC' })
  return (
    <div className="flex h-36 items-end gap-3" role="img" aria-label={months.map((m) => `${label(m.month)} ${money(m.sales)}`).join(', ')}>
      {months.map((m, i) => (
        <div key={m.month} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
          <span className="text-[0.6875rem] tabular-nums text-primary-text/55">{m.sales > 0 ? money(m.sales) : ''}</span>
          <span
            className={cn('w-full rounded-t-lg', i === months.length - 1 ? 'bg-accent' : 'bg-accent/35')}
            style={{ height: `${Math.max(4, (m.sales / max) * 96)}px` }}
          />
          <span className="text-xs text-primary-text/55">{label(m.month)}</span>
        </div>
      ))}
    </div>
  )
}

export function AdminPartnerPage() {
  const { id = '' } = useParams()
  const { t, i18n } = usePT()
  const lang = i18n.language
  const toast = useToast()
  const money = useMoneyFmt()
  const num = useNumFmt()
  const date = useDateFmt()
  const { can } = useAdminPermissions()
  const canUpdate = can('partners', 'update')
  const canPay = can('partnerPayouts', 'update')
  const canSeeMoney = can('partnerPayouts', 'read')
  const [tab, setTab] = useState<Tab>('sales')
  const [dlg, setDlg] = useState<null | 'suspend' | 'adjust' | 'preview'>(null)
  const [busy, setBusy] = useState(false)
  const [rate, setRate] = useState<string | null>(null)
  const { data: hub, loading, error, reload } = useApi((signal) => getPartnerHub(id, { signal }), [id])

  if (error && !hub) return <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>
  if (!hub) return <LoadingBlock />
  const p = hub.profile
  const suspended = p.status === 'suspended'
  const m = hub.money

  async function reactivate() {
    setBusy(true)
    try {
      await reactivatePartner(id)
      toast.success(t('partner.reactivated'))
      reload()
    } catch (e) {
      toast.error(t('common.failed'), errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  async function saveRate(value: number | null) {
    setBusy(true)
    try {
      await updatePartnerTerms(id, { commissionRate: value })
      toast.success(t('common.saved'))
      setRate(null)
      reload()
    } catch (e) {
      toast.error(t('common.failed'), errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  const orderCols: DataTableColumn<OrderRow>[] = [
    { id: 'ref', header: t('partner.orders.ref'), cell: (o) => <span dir="ltr" className="font-mono text-xs font-semibold">{o.orderRef}</span> },
    { id: 'at', header: t('partner.orders.date'), cell: (o) => <span className="text-sm text-primary-text/75">{date(o.createdAt)}</span> },
    { id: 'customer', header: t('partner.orders.customer'), cell: (o) => <span className="text-sm">{o.customer}</span> },
    { id: 'base', header: t('partner.orders.base'), className: 'tabular-nums', cell: (o) => money(o.base) },
    ...(canSeeMoney
      ? ([
          { id: 'rate', header: t('partner.orders.rate'), className: 'tabular-nums', cell: (o) => (o.rate !== undefined ? `${o.rate}%${o.boost ? ` +${o.boost}%` : ''}` : '—') },
          { id: 'commission', header: t('partner.orders.commission'), className: 'tabular-nums', cell: (o) => <b>{o.commission !== undefined ? money(o.commission) : '—'}</b> },
        ] as DataTableColumn<OrderRow>[])
      : []),
    { id: 'state', header: t('partner.orders.state'), cell: (o) => <Pill tone={STATE_TONE[o.state] === 'warning' ? 'warning' : STATE_TONE[o.state] === 'success' ? 'success' : 'danger'}>{t(`orderState.${o.state}`)}</Pill> },
  ]

  const ledgerCols: DataTableColumn<LedgerRow>[] = [
    { id: 'at', header: t('partner.orders.date'), cell: (r) => <span className="text-sm text-primary-text/75">{date(r.at)}</span> },
    { id: 'type', header: t('partner.ledger.type'), cell: (r) => <span className="text-sm">{t(`ledger.${r.type}`, { defaultValue: r.type })}{r.orderRef ? <span dir="ltr" className="ms-2 font-mono text-xs text-primary-text/50">{r.orderRef}</span> : null}</span> },
    { id: 'note', header: t('partner.ledger.note'), cell: (r) => <span className="text-xs text-primary-text/60">{r.note || r.reference || ''}</span> },
    { id: 'amount', header: t('partner.ledger.amount'), className: 'tabular-nums text-end', cell: (r) => <b dir="ltr" className={r.amount < 0 ? 'text-support-error' : 'text-primary-text'}>{r.amount > 0 ? '+' : ''}{money(r.amount)}</b> },
  ]

  return (
    <div className={cn('flex flex-col gap-5', loading && 'opacity-70')}>
      <Link to={ADMIN_PARTNER_LIST_PATH} className={cn('inline-flex w-fit items-center gap-1.5 text-sm text-primary-text/60 hover:text-accent', focusRingClasses)}>
        <ArrowLeft size={15} className="rtl:rotate-180" aria-hidden />
        {t('partner.back')}
      </Link>

      <SectionCard>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <AdminInitialsAvatar initials={customerInitials(p.name)} size="md" />
            <div className="flex min-w-0 flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="admin-page-title truncate">{p.name}</h1>
                <Pill tone={suspended ? 'danger' : 'success'}>{t(`status.${p.status}`)}</Pill>
                <Pill tone="accent">{tierLabel(hub.level.current, lang)}</Pill>
                <Pill>{t('partner.rateNow', { rate: hub.terms.rate })}</Pill>
              </div>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-primary-text/60">
                <span dir="ltr" className="font-mono font-semibold text-accent">{p.code}</span>
                <span>{t('partner.since', { date: date(p.since) })}</span>
                <span dir="ltr">{p.email}</span>
                {p.phone && <span dir="ltr">{p.phone}</span>}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canSeeMoney && (
              <AdminButton variant="secondary" onClick={() => setDlg('preview')}>
                <Eye size={15} aria-hidden />
                {t('partner.preview')}
              </AdminButton>
            )}
            {can('partners', 'create') && (
              <Link to={`${ADMIN_PARTNER_MESSAGES_PATH}?to=${p._id}&name=${encodeURIComponent(p.name)}`} className={cn('inline-flex h-10 items-center gap-2 rounded-xl border border-primary-text/15 px-4 text-sm font-medium text-primary-text hover:border-accent/50', focusRingClasses)}>
                <Mail size={15} aria-hidden />
                {t('partner.message')}
              </Link>
            )}
            {canPay && (
              <AdminButton variant="secondary" onClick={() => setDlg('adjust')}>
                <Wallet size={15} aria-hidden />
                {t('partner.adjust')}
              </AdminButton>
            )}
            {canUpdate &&
              (suspended ? (
                <AdminButton disabled={busy} onClick={() => void reactivate()}>
                  <PlayCircle size={15} aria-hidden />
                  {t('partner.reactivate')}
                </AdminButton>
              ) : (
                <AdminButton variant="danger" onClick={() => setDlg('suspend')}>
                  <PauseCircle size={15} aria-hidden />
                  {t('partner.suspend')}
                </AdminButton>
              ))}
          </div>
        </div>
        {suspended && (
          <div className="flex items-start gap-3 rounded-xl border border-support-error/25 bg-support-error/10 px-4 py-3 text-sm text-support-error">
            <MinusCircle size={18} className="mt-0.5 shrink-0" aria-hidden />
            <span>
              <b>{t('partner.suspendedBanner')}</b>
              {hub.suspension?.reason ? ` — ${hub.suspension.reason}` : ''}
              {hub.suspension?.at ? <span className="ms-2 text-xs opacity-80">{date(hub.suspension.at)}</span> : null}
              <span className="mt-0.5 block text-xs opacity-90">{t('partner.suspendedHelp')}</span>
            </span>
          </div>
        )}
      </SectionCard>

      <AdminTabs<Tab>
        aria-label={t('partner.tabs.label')}
        value={tab}
        onChange={setTab}
        items={[
          { value: 'sales', label: t('partner.tabs.sales') },
          { value: 'data', label: t('partner.tabs.data') },
          { value: 'view', label: t('partner.tabs.view') },
        ]}
      />

      {tab === 'sales' && (
        <div className="flex flex-col gap-5">
          <div className={cn('grid gap-4 sm:grid-cols-2', m ? 'xl:grid-cols-4' : 'xl:grid-cols-3')}>
            <StatCard strong label={t('partner.monthSales', { month: hub.sales.month.key })} value={money(hub.sales.month.placed)} hint={t('partner.monthOrders', { orders: hub.sales.month.orders, delivered: money(hub.sales.month.delivered) })} />
            <StatCard strong label={t('partner.lifetime')} value={money(hub.sales.lifetime.sales)} hint={t('partner.lifetimeHint', { orders: num(hub.sales.lifetime.orders), customers: num(hub.sales.lifetime.customers) })} />
            {m && <StatCard strong label={t('partner.available')} value={money(m.balance.available)} hint={t('partner.onTheWay', { amount: money(m.balance.onTheWay) })} />}
            {m && <StatCard strong label={t('partner.withdrawn')} value={money(m.balance.withdrawn)} hint={t('partner.inWithdrawal', { amount: money(m.balance.inWithdrawal) })} />}
            {!m && <StatCard strong label={t('partner.wins')} value={num(hub.sales.challengeWins)} />}
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            <SectionCard title={t('partner.months')} subtitle={t('partner.monthsHint')}>
              <MonthBars months={hub.sales.months} />
            </SectionCard>
            <SectionCard title={t('partner.level')}>
              {!hub.level.enabled ? (
                <p className="rounded-xl bg-primary-text/[0.04] px-4 py-3 text-sm text-primary-text/60">{t('partner.levelOff')}</p>
              ) : (
                <div className="flex flex-col gap-3">
                  <div className="flex items-baseline justify-between text-sm">
                    <b className="text-primary-text">{tierLabel(hub.level.current, lang)}</b>
                    <span className="text-primary-text/60">{hub.level.next ? t('partner.levelNext', { name: tierLabel(hub.level.next, lang), missing: money(hub.level.next.missing) }) : t('partner.levelTop')}</span>
                  </div>
                  <span className="h-2.5 overflow-hidden rounded-full bg-primary-text/[0.08]">
                    <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.min(100, hub.level.progress.percent)}%` }} />
                  </span>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <Fact label={t('partner.levelSales')}>{money(hub.level.progress.value)}</Fact>
                    <Fact label={t('partner.levelDays')}>{num(hub.level.daysLeft)}</Fact>
                    {hub.level.keptUntil && <Fact label={t('partner.keptUntil')}>{date(hub.level.keptUntil)}</Fact>}
                  </div>
                  {hub.level.warning && (
                    <p className="rounded-xl bg-support-warning/12 px-3 py-2 text-xs text-support-warning">
                      {t('partner.levelWarn', { missing: money(hub.level.warning.missing), date: date(hub.level.warning.deadline), to: tierLabel(hub.level.warning.to, lang) })}
                    </p>
                  )}
                </div>
              )}
              {canUpdate && <ChangeLevel partnerId={id} currentKey={hub.terms.tier ?? hub.level.current?.key} levelsOn={hub.level.enabled} onDone={reload} />}
            </SectionCard>
          </div>

          <SectionCard title={t('partner.ordersTitle')} subtitle={t('partner.ordersHint')}>
            <DataTable columns={orderCols} rows={hub.orders} getRowId={(o) => o._id} emptyTitle={t('partner.noOrders')} minWidth="720px" />
          </SectionCard>

          {m && (
            <SectionCard title={t('partner.ledgerTitle')}>
              <DataTable columns={ledgerCols} rows={m.ledger} getRowId={(r) => r._id} emptyTitle={t('partner.noLedger')} minWidth="560px" />
            </SectionCard>
          )}
        </div>
      )}

      {tab === 'data' && (
        <div className="grid gap-5 xl:grid-cols-2">
          <SectionCard title={t('partner.info')}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Fact label={t('partner.f.email')}><span dir="ltr">{p.email}</span></Fact>
              <Fact label={t('partner.f.phone')}><span dir="ltr">{p.phone || '—'}</span></Fact>
              <Fact label={t('partner.f.instagram')}><span dir="ltr">{p.instagram || '—'}</span></Fact>
              <Fact label={t('partner.f.facebook')}><span dir="ltr">{p.facebook || '—'}</span></Fact>
              <Fact label={t('partner.f.governorate')}>{p.governorate || '—'}</Fact>
              <Fact label={t('partner.f.source')}>{t(`source.${p.source}`)}</Fact>
              <Fact label={t('partner.f.approved')}>{p.approvedAt ? `${date(p.approvedAt)}${p.approvedBy ? ` · ${p.approvedBy}` : ''}` : '—'}</Fact>
              <Fact label={t('partner.f.lastActive')}>{p.lastActiveAt ? date(p.lastActiveAt, true) : t('partner.neverOpened')}</Fact>
              {p.bestContent && <Fact label={t('partner.f.bestContent')}><span dir="ltr" className="break-all">{p.bestContent}</span></Fact>}
              {p.notes && <Fact label={t('partner.f.notes')}>{p.notes}</Fact>}
            </div>
          </SectionCard>
          <SectionCard title={t('partner.terms')} subtitle={t('partner.termsHint')}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Fact label={t('partner.f.level')}>{tierLabel(hub.level.current, lang)}</Fact>
              <Fact label={t('partner.f.rateNow')}>{hub.terms.rate}%</Fact>
              <Fact label={t('partner.f.personalRate')}>{hub.terms.commissionRate !== null ? `${hub.terms.commissionRate}%` : t('partner.none')}</Fact>
              <Fact label={t('partner.f.discount')}>{hub.terms.discountValue !== null ? hub.terms.discountValue : t('partner.byLevel')}</Fact>
            </div>
            {canUpdate && !suspended && (
              <div className="flex flex-col gap-2 border-t border-primary-text/10 pt-4">
                <label className="text-sm font-medium text-primary-text" htmlFor="personal-rate">{t('partner.setPersonal')}</label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    id="personal-rate"
                    type="number"
                    min={1}
                    max={100}
                    dir="ltr"
                    value={rate ?? (hub.terms.commissionRate !== null ? String(hub.terms.commissionRate) : '')}
                    onChange={(e) => setRate(e.target.value)}
                    className={cn(adminInputClass, 'w-32 tabular-nums')}
                  />
                  <span className="text-sm text-primary-text/50">%</span>
                  <AdminButton size="sm" disabled={busy || rate === null || !(Number(rate) >= 1 && Number(rate) <= 100)} onClick={() => void saveRate(Number(rate))}>{t('common.save')}</AdminButton>
                  {hub.terms.commissionRate !== null && (
                    <AdminButton size="sm" variant="secondary" disabled={busy} onClick={() => void saveRate(null)}>{t('partner.clearPersonal')}</AdminButton>
                  )}
                </div>
                <p className="text-xs text-primary-text/55">{t('partner.personalHelp')}</p>
              </div>
            )}
          </SectionCard>
        </div>
      )}

      {tab === 'view' && (
        <SectionCard title={t('partner.viewTitle')} subtitle={t('partner.viewHint')}>
          <PartnerViewEditor view={hub.view} partnerId={id} canEdit={canUpdate} onDone={reload} />
        </SectionCard>
      )}

      <SuspendDialog open={dlg === 'suspend'} onClose={() => setDlg(null)} partnerId={id} name={p.name} onDone={reload} />
      <AdjustDialog open={dlg === 'adjust'} onClose={() => setDlg(null)} partnerId={id} name={p.name} available={m?.balance.available ?? 0} onDone={reload} />
      <PreviewDialog open={dlg === 'preview'} onClose={() => setDlg(null)} partnerId={id} name={p.name} />
    </div>
  )
}
