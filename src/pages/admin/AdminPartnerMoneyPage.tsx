// src/pages/admin/AdminPartnerMoneyPage.tsx — withdrawal requests: approve, mark transferred with the transfer number, reject.
import { AlarmClock, Banknote, Check, Copy, Loader2, Wallet } from 'lucide-react'
import { useEffect, useState } from 'react'
import { approveWithdrawal, listWithdrawals, payWithdrawal, rejectWithdrawal } from '../../api/partners'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { ErrorBlock, PartnerLink, Pill, SectionCard, Segmented } from '../../components/admin/partners/hub/kit'
import { errMsg, useApi, useDateFmt, useMoneyFmt, useNumFmt, usePT } from '../../components/admin/partners/hub/hooks'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { StatCard } from '../../components/admin/ui/StatCard'
import { adminInputClass } from '../../components/admin/ui/adminInputStyles'
import { DataTable, type DataTableColumn } from '../../components/admin/ui/DataTable'
import { Dialog } from '../../components/admin/ui/Dialog'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { useToast } from '../../context/ToastContext'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import type { WithdrawalRequest } from '../../types/partner'

type Row = WithdrawalRequest & { dueAt?: string; lateDays?: number; partnerAvailable?: number }
type Action = { kind: 'pay' | 'reject'; row: Row }

export function AdminPartnerMoneyPage({ mode }: { mode: 'open' | 'paid' }) {
  const { t, i18n } = usePT()
  const toast = useToast()
  const money = useMoneyFmt()
  const num = useNumFmt()
  const date = useDateFmt()
  const { can } = useAdminPermissions()
  const canRead = can('partnerPayouts', 'read')
  const canEdit = can('partnerPayouts', 'update')
  const [closed, setClosed] = useState<'paid' | 'rejected'>('paid')
  const [action, setAction] = useState<Action | null>(null)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState<string | null>(null)

  const { data, loading, error, reload } = useApi(
    async (signal) => {
      if (mode === 'open') {
        const [a, b] = await Promise.all([listWithdrawals('pending', { signal }), listWithdrawals('approved', { signal })])
        const list = [...(a.data?.list ?? []), ...(b.data?.list ?? [])] as Row[]
        return { ...a, data: { list, payoutDays: (a.data as { payoutDays?: number } | undefined)?.payoutDays ?? 0 } }
      }
      const r = await listWithdrawals(closed, { signal })
      return { ...r, data: { list: (r.data?.list ?? []) as Row[], payoutDays: 0 } }
    },
    [mode, closed, canRead],
  )
  useEffect(() => setText(''), [action])

  if (!canRead) return <SectionCard><EmptyState title={t('money.noAccess')} /></SectionCard>

  const rows = [...(data?.list ?? [])].sort((x, y) =>
    mode === 'open' ? new Date(x.createdAt).getTime() - new Date(y.createdAt).getTime() : new Date(y.paidAt ?? y.createdAt).getTime() - new Date(x.paidAt ?? x.createdAt).getTime(),
  )
  const total = rows.reduce((s, r) => s + r.amount, 0)
  const late = rows.filter((r) => (r.lateDays ?? 0) > 0).length

  async function run(fn: () => Promise<unknown>, message: string) {
    setBusy(true)
    try {
      await fn()
      toast.success(message)
      setAction(null)
      reload()
    } catch (e) {
      toast.error(t('common.failed'), errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  function copy(row: Row) {
    const m = row.method
    void navigator.clipboard?.writeText(m.account).then(() => {
      setCopied(row._id)
      window.setTimeout(() => setCopied(null), 1500)
    })
  }

  const columns: DataTableColumn<Row>[] = [
    {
      id: 'partner',
      header: t('money.col.partner'),
      cell: (r) => (
        <span className="flex flex-col">
          {r.partner ? <PartnerLink id={r.partner._id} name={r.partner.name} /> : '—'}
          <span className="text-xs text-primary-text/70">{date(r.createdAt, true)}</span>
        </span>
      ),
    },
    {
      id: 'amount',
      header: t('money.col.amount'),
      className: 'tabular-nums',
      cell: (r) => (
        <span className="flex flex-col">
          <b className="text-primary-text">{money(r.amount)}</b>
          {mode === 'open' && r.partnerAvailable !== undefined && <span className="text-xs text-primary-text/70">{t('money.stillAvailable', { amount: money(r.partnerAvailable) })}</span>}
        </span>
      ),
    },
    {
      id: 'method',
      header: t('money.col.method'),
      cell: (r) => (
        <span className="flex items-start gap-2">
          <span className="flex flex-col text-xs">
            <span className="font-semibold text-primary-text">{t(`methodType.${r.method.type}`)}</span>
            <span dir="ltr" className="font-mono text-primary-text/80">{r.method.account}</span>
            <span className="text-primary-text/70">{[r.method.bankName, r.method.provider, r.method.holderName].filter(Boolean).join(' · ')}</span>
          </span>
          <button type="button" aria-label={t('money.copy')} title={t('money.copy')} onClick={() => copy(r)} className="rounded-lg p-1.5 text-primary-text/70 hover:bg-primary-text/10 hover:text-accent">
            {copied === r._id ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
          </button>
        </span>
      ),
    },
    mode === 'open'
      ? {
          id: 'due',
          header: t('money.col.due'),
          cell: (r) => (
            <span className="flex flex-col items-start gap-1">
              <span className="text-sm text-primary-text/80">{r.dueAt ? date(r.dueAt) : '—'}</span>
              {(r.lateDays ?? 0) > 0 ? <Pill tone="danger">{t('money.late', { count: r.lateDays })}</Pill> : <Pill tone="neutral">{t(`status.${r.status}`)}</Pill>}
            </span>
          ),
        }
      : {
          id: 'result',
          header: t('money.col.result'),
          cell: (r) => (
            <span className="flex flex-col items-start gap-1 text-xs">
              <Pill tone={r.status === 'paid' ? 'success' : 'danger'}>{t(`status.${r.status}`)}</Pill>
              {r.reference && <span dir="ltr" className="font-mono text-primary-text/70">#{r.reference}</span>}
              {r.adminNote && <span className="text-primary-text/70">{r.adminNote}</span>}
              <span className="text-primary-text/70">{date(r.paidAt ?? r.rejectedAt ?? r.createdAt)}</span>
            </span>
          ),
        },
    {
      id: 'actions',
      header: '',
      cell: (r) =>
        mode === 'open' && canEdit ? (
          <span className="flex flex-wrap justify-end gap-1.5">
            {r.status === 'pending' && (
              <AdminButton size="sm" variant="secondary" disabled={busy} onClick={() => void run(() => approveWithdrawal(r._id), t('money.approved'))}>{t('money.approve')}</AdminButton>
            )}
            <AdminButton size="sm" onClick={() => setAction({ kind: 'pay', row: r })}><Wallet size={13} aria-hidden />{t('money.markPaid')}</AdminButton>
            <AdminButton size="sm" variant="danger" onClick={() => setAction({ kind: 'reject', row: r })}>{t('money.reject')}</AdminButton>
          </span>
        ) : null,
    },
  ]

  const pay = action?.kind === 'pay'
  const valid = pay ? text.trim().length >= 2 : text.trim().length >= 2

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        title={mode === 'open' ? t('money.title') : t('money.paidTitle')}
        subtitle={
          mode === 'open'
            ? t('money.subtitle', { count: num(rows.length), total: money(total), days: data?.payoutDays || '' })
            : t('money.paidSubtitle')
        }
        actions={mode === 'paid' ? <Segmented value={closed} onChange={setClosed} label={t('money.paidTitle')} options={[{ value: 'paid', label: t('status.paid') }, { value: 'rejected', label: t('status.rejected') }]} /> : undefined}
      />
      {mode === 'open' && rows.length > 0 && (
        <div className="grid grid-cols-3 gap-3 xl:gap-4">
          <StatCard strong icon={<Wallet size={16} />} label={t('money.statCount')} value={num(rows.length)} />
          <StatCard strong icon={<Banknote size={16} />} label={t('money.statTotal')} value={money(total)} />
          <StatCard strong icon={<AlarmClock size={16} />} label={t('money.statLate')} value={<span className={late > 0 ? 'text-support-error' : undefined}>{num(late)}</span>} />
        </div>
      )}
      <SectionCard>
        {error && !data ? (
          <ErrorBlock onRetry={reload} />
        ) : (
          <DataTable columns={columns} rows={rows} getRowId={(r) => r._id} loading={loading && !data} emptyTitle={mode === 'open' ? t('money.empty') : t('money.paidEmpty')} minWidth="860px" />
        )}
      </SectionCard>

      <Dialog
        open={Boolean(action)}
        onClose={() => setAction(null)}
        title={pay ? t('money.payTitle', { name: action?.row.partner?.name ?? '' }) : t('money.rejectTitle')}
        description={
          action
            ? t(pay ? 'money.payHelp' : 'money.rejectHelp', {
                amount: money(action.row.amount),
                available: money(action.row.partnerAvailable ?? 0),
              })
            : undefined
        }
        footer={
          <>
            <AdminButton variant="secondary" onClick={() => setAction(null)}>{t('common.cancel')}</AdminButton>
            <AdminButton
              variant={pay ? 'primary' : 'danger'}
              disabled={busy || !valid}
              onClick={() =>
                action &&
                void run(
                  () => (pay ? payWithdrawal(action.row._id, text.trim()) : rejectWithdrawal(action.row._id, text.trim())),
                  pay ? t('money.paid') : t('money.rejected'),
                )
              }
            >
              {busy && <Loader2 size={14} className="animate-spin" aria-hidden />}
              {pay ? t('money.confirmPay') : t('money.confirmReject')}
            </AdminButton>
          </>
        }
      >
        {action && (
          <div className="flex flex-col gap-3">
            {pay && (
              <div className="rounded-xl bg-primary-text/[0.04] p-3 text-sm">
                <span className="text-xs text-primary-text/70">{t('money.transferTo')}</span>
                <p className="font-semibold text-primary-text">{t(`methodType.${action.row.method.type}`)}</p>
                <p dir="ltr" className="font-mono text-primary-text/80">{action.row.method.account}</p>
                <p className="text-xs text-primary-text/70">{[action.row.method.bankName, action.row.method.provider, action.row.method.holderName].filter(Boolean).join(' · ')}</p>
              </div>
            )}
            <label className="grid gap-1.5 text-sm font-medium text-primary-text">
              {pay ? t('money.reference') : t('money.reason')}
              <input dir={pay ? 'ltr' : i18n.dir()} className={adminInputClass} value={text} onChange={(e) => setText(e.target.value)} maxLength={pay ? 120 : 300} />
            </label>
            {pay && <p className="text-xs text-primary-text/70">{t('money.payNote')}</p>}
          </div>
        )}
      </Dialog>
    </div>
  )
}
