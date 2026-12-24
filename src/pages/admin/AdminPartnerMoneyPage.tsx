// src/pages/admin/AdminPartnerMoneyPage.tsx — withdrawal requests: approve, then record the transfer with its number and receipt, or reject.
import { AlarmClock, Banknote, Check, Copy, FileText, Loader2, Paperclip, Wallet } from 'lucide-react'
import { useEffect, useState } from 'react'
import { approveWithdrawal, listWithdrawals, openWithdrawalReceipt, payWithdrawal, rejectWithdrawal, setWithdrawalReceipt } from '../../api/partners'
import { AdminPageHeader, DataTable, KpiCard, type DataTableColumn, ErrorBlock, PartnerLink, SectionCard, Segmented, StatusBadge } from '../../components/admin/partners/hub/kit'
import { errMsg, useApi, useDateFmt, useMoneyFmt, useNumFmt, usePT } from '../../components/admin/partners/hub/hooks'
import { ReceiptField } from '../../components/admin/partners/ReceiptField'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { adminInputClass } from '../../components/admin/ui/adminInputStyles'
import { Dialog } from '../../components/admin/ui/Dialog'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { useToast } from '../../context/ToastContext'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import type { WithdrawalRequest } from '../../types/partner'

type Row = WithdrawalRequest & { dueAt?: string; lateDays?: number; partnerAvailable?: number }
type Action = { kind: 'pay' | 'reject' | 'receipt'; row: Row }

export function AdminPartnerMoneyPage({ mode }: { mode: 'open' | 'paid' }) {
  const { t, i18n } = usePT()
  const toast = useToast()
  const money = useMoneyFmt()
  const num = useNumFmt()
  const date = useDateFmt()
  const { can } = useAdminPermissions()
  const canRead = can('partnerPayouts', 'read') || can('partnerTransfers', 'read')
  const canApprove = can('partnerPayouts', 'update')
  const canTransfer = can('partnerTransfers', 'update')
  const [closed, setClosed] = useState<'paid' | 'rejected' | 'cancelled'>('paid')
  const [action, setAction] = useState<Action | null>(null)
  const [text, setText] = useState('')
  const [receipt, setReceipt] = useState<File | null>(null)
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
  useEffect(() => {
    setText('')
    setReceipt(null)
  }, [action])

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

  /** The balance no longer covers the request (an order came back after it). */
  const short = (r: Row) => Math.max(0, -(r.partnerAvailable ?? 0))

  const columns: DataTableColumn<Row>[] = [
    {
      id: 'partner',
      header: t('money.col.partner'),
      cell: (r) => (
        <span className="flex flex-col">
          {r.partner ? <PartnerLink id={r.partner._id} name={r.partner.name} /> : '—'}
          <span className="text-xs text-primary-text/70">{date(r.createdAt, true)}</span>
          {r.demo ? <span className="mt-1 self-start"><StatusBadge tone="info">{t('money.demo')}</StatusBadge></span> : null}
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
          {mode === 'open' && r.partnerAvailable !== undefined && <span className="text-xs text-primary-text/70">{t('money.stillAvailable', { amount: money(Math.max(0, r.partnerAvailable)) })}</span>}
          {short(r) > 0 && <span className="mt-1 self-start"><StatusBadge tone="danger">{t('money.short', { amount: money(short(r)) })}</StatusBadge></span>}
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
              {(r.lateDays ?? 0) > 0 ? <StatusBadge tone="danger">{t('money.late', { count: r.lateDays })}</StatusBadge> : <StatusBadge tone={r.status === 'approved' ? 'info' : 'warn'}>{t(`status.${r.status}`)}</StatusBadge>}
              {r.status === 'approved' && r.approvedBy && <span className="text-xs text-primary-text/70">{t('money.approvedBy', { name: r.approvedBy.name })}</span>}
            </span>
          ),
        }
      : {
          id: 'result',
          header: t('money.col.result'),
          cell: (r) => (
            <span className="flex flex-col items-start gap-1 text-xs">
              <StatusBadge tone={r.status === 'paid' ? 'ok' : r.status === 'cancelled' ? 'neutral' : 'danger'}>{t(`status.${r.status}`)}</StatusBadge>
              {r.reference && <span dir="ltr" className="font-mono text-primary-text/70">#{r.reference}</span>}
              {r.adminNote && <span className="text-primary-text/70">{r.adminNote}</span>}
              <span className="text-primary-text/70">{date(r.paidAt ?? r.rejectedAt ?? r.cancelledAt ?? r.createdAt)}</span>
            </span>
          ),
        },
    {
      id: 'actions',
      header: '',
      cell: (r) =>
        mode === 'open' ? (
          <span className="flex flex-wrap items-center justify-end gap-1.5">
            {r.status === 'pending' && canApprove && (
              <AdminButton size="sm" disabled={busy || short(r) > 0} onClick={() => void run(() => approveWithdrawal(r._id), t('money.approved'))}>{t('money.approve')}</AdminButton>
            )}
            {r.status === 'approved' && canTransfer && (
              <AdminButton size="sm" disabled={busy || short(r) > 0} onClick={() => setAction({ kind: 'pay', row: r })}><Wallet size={13} aria-hidden />{t('money.markPaid')}</AdminButton>
            )}
            {r.status === 'pending' && !canApprove && <span className="text-xs text-primary-text/70">{t('money.waitsApproval')}</span>}
            {r.status === 'approved' && !canTransfer && <span className="text-xs text-primary-text/70">{t('money.waitsTransfer')}</span>}
            {(canApprove || (canTransfer && r.status === 'approved')) && <AdminButton size="sm" variant="danger" onClick={() => setAction({ kind: 'reject', row: r })}>{t('money.reject')}</AdminButton>}
          </span>
        ) : r.status === 'paid' ? (
          <span className="flex flex-wrap items-center justify-end gap-1.5">
            {r.hasReceipt ? (
              <AdminButton size="sm" variant="secondary" onClick={() => void openWithdrawalReceipt(r._id).catch((e) => toast.error(t('common.failed'), errMsg(e)))}><FileText size={13} aria-hidden />{t('money.receiptOpen')}</AdminButton>
            ) : (
              <span className="text-xs text-primary-text/70">{t('money.noReceipt')}</span>
            )}
            {canTransfer && <AdminButton size="sm" variant="ghost" onClick={() => setAction({ kind: 'receipt', row: r })}><Paperclip size={13} aria-hidden />{t(r.hasReceipt ? 'money.receiptReplace' : 'money.receiptAdd')}</AdminButton>}
          </span>
        ) : null,
    },
  ]

  const kind = action?.kind
  const pay = kind === 'pay'
  const valid = kind === 'receipt' ? Boolean(receipt) : text.trim().length >= 2

  function submit() {
    if (!action) return
    const id = action.row._id
    if (action.kind === 'pay') void run(() => payWithdrawal(id, text.trim(), receipt), t('money.paid'))
    else if (action.kind === 'reject') void run(() => rejectWithdrawal(id, text.trim()), t('money.rejected'))
    else if (receipt) void run(() => setWithdrawalReceipt(id, receipt), t('money.receiptSaved'))
  }

  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader
        title={mode === 'open' ? t('money.title') : t('money.paidTitle')}
        subtitle={
          mode === 'open'
            ? t('money.subtitle', { count: num(rows.length), total: money(total), days: data?.payoutDays || '' })
            : t('money.paidSubtitle')
        }
        actions={mode === 'paid' ? <Segmented value={closed} onChange={setClosed} label={t('money.paidTitle')} options={[{ value: 'paid', label: t('status.paid') }, { value: 'rejected', label: t('status.rejected') }, { value: 'cancelled', label: t('status.cancelled') }]} /> : undefined}
      />
      {mode === 'open' && rows.length > 0 && (
        <div className="grid grid-cols-3 gap-3.5">
          <KpiCard icon={<Wallet size={16} />} label={t('money.statCount')} value={num(rows.length)} />
          <KpiCard icon={<Banknote size={16} />} label={t('money.statTotal')} value={money(total)} />
          <KpiCard icon={<AlarmClock size={16} />} label={t('money.statLate')} value={<span className={late > 0 ? 'text-support-error' : undefined}>{num(late)}</span>} />
        </div>
      )}
      <SectionCard>
        {error && !data ? (
          <ErrorBlock onRetry={reload} />
        ) : (
          <DataTable flat columns={columns} rows={rows} getRowId={(r) => r._id} loading={loading && !data} emptyTitle={mode === 'open' ? t('money.empty') : t('money.paidEmpty')} minWidth="860px" />
        )}
      </SectionCard>

      <Dialog
        open={Boolean(action)}
        onClose={() => setAction(null)}
        title={pay ? t('money.payTitle', { name: action?.row.partner?.name ?? '' }) : t(kind === 'receipt' ? 'money.receipt' : 'money.rejectTitle')}
        description={
          action && kind !== 'receipt'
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
              variant={kind === 'reject' ? 'danger' : 'primary'}
              disabled={busy || !valid}
              onClick={submit}
            >
              {busy && <Loader2 size={14} className="animate-spin" aria-hidden />}
              {t(pay ? 'money.confirmPay' : kind === 'receipt' ? 'common.save' : 'money.confirmReject')}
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
            {kind !== 'receipt' && <label className="grid gap-1.5 text-sm font-medium text-primary-text">
              {pay ? t('money.reference') : t('money.reason')}
              <input dir={pay ? 'ltr' : i18n.dir()} className={adminInputClass} value={text} onChange={(e) => setText(e.target.value)} maxLength={pay ? 120 : 300} />
            </label>}
            {kind !== 'reject' && <ReceiptField file={receipt} onChange={setReceipt} />}
            {pay && <p className="text-xs text-primary-text/70">{t('money.payNote')}</p>}
          </div>
        )}
      </Dialog>
    </div>
  )
}
