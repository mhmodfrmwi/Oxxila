// The team's view of one partner's statement: movements, running balance, filters and Excel.
import { Download, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { downloadStatement, getStatement, type StatementFilter } from '../../../../api/partnerStatement'
import { useToast } from '../../../../context/ToastContext'
import type { MovementType, StatementRow } from '../../../../types/partnerDash'
import { AdminButton } from '../../ui/AdminButton'
import { AdminField } from '../../ui/AdminField'
import { adminInputClass } from '../../ui/adminInputStyles'
import { errMsg, useApi, useDateFmt, useMoneyFmt, usePT } from './hooks'
import { DataTable, ErrorBlock, Fact, LoadingBlock, SectionCard, type DataTableColumn } from './kit'

const TYPES: MovementType[] = ['order', 'challenge', 'campaign', 'bonus', 'deduction', 'reversal', 'withdrawal']

export function PartnerStatement({ partnerId, version }: { partnerId: string; /** Changes when the money changed on this page. */ version: string }) {
  const { t, i18n } = usePT()
  const toast = useToast()
  const money = useMoneyFmt()
  const date = useDateFmt()
  const [filter, setFilter] = useState<StatementFilter>({ from: '', to: '', type: '' })
  const [page, setPage] = useState(1)
  const [busy, setBusy] = useState(false)
  const { data, error, reload } = useApi((signal) => getStatement(filter, page, partnerId, signal), [partnerId, filter, page, version])
  const change = (patch: Partial<StatementFilter>) => { setFilter({ ...filter, ...patch }); setPage(1) }

  async function excel() {
    setBusy(true)
    try {
      await downloadStatement(filter, partnerId)
    } catch (e) {
      toast.error(t('common.failed'), errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  const about = (r: StatementRow) => [
    r.of ? t(`ledger.${r.of}`) : '',
    r.title ? (i18n.language === 'ar' ? r.title.ar : r.title.en) : '',
    r.state ? t(`statement.w.${r.state}`) : '',
    r.note,
    r.by ? t('statement.by', { name: r.by }) : '',
  ].filter(Boolean).join(' · ')
  const columns: DataTableColumn<StatementRow>[] = [
    { id: 'at', header: t('partner.orders.date'), cell: (r) => <span className="text-sm text-primary-text/75">{date(r.at)}</span> },
    { id: 'type', header: t('partner.ledger.type'), cell: (r) => <span className="text-sm">{t(`ledger.${r.type}`)}</span> },
    { id: 'ref', header: t('statement.ref'), cell: (r) => <span className="pa-mono text-sm" dir="ltr">{r.orderRef ?? r.reference ?? '—'}</span> },
    { id: 'note', header: t('partner.ledger.note'), cell: (r) => <span className="text-xs text-primary-text/70">{about(r)}</span> },
    { id: 'amount', header: t('partner.ledger.amount'), className: 'tabular-nums text-end', cell: (r) => <b dir="ltr" className={r.amount < 0 ? 'text-support-error' : 'text-primary-text'}>{r.amount > 0 ? '+' : ''}{money(r.amount)}</b> },
    { id: 'balance', header: t('statement.balance'), className: 'tabular-nums text-end', cell: (r) => <span dir="ltr">{money(r.balance)}</span> },
  ]

  return (
    <SectionCard
      title={t('statement.title')}
      subtitle={t('statement.hint')}
      actions={
        <AdminButton variant="secondary" disabled={busy || !data} onClick={() => void excel()}>
          {busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Download size={14} aria-hidden />}
          Excel
        </AdminButton>
      }
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <AdminField label={t('statement.from')}>{({ id }) => <input id={id} type="date" className={adminInputClass} value={filter.from} max={filter.to || undefined} onChange={(e) => change({ from: e.target.value })} />}</AdminField>
        <AdminField label={t('statement.to')}>{({ id }) => <input id={id} type="date" className={adminInputClass} value={filter.to} min={filter.from || undefined} onChange={(e) => change({ to: e.target.value })} />}</AdminField>
        <AdminField label={t('partner.ledger.type')}>
          {({ id }) => (
            <select id={id} className={adminInputClass} value={filter.type} onChange={(e) => change({ type: e.target.value as MovementType | '' })}>
              <option value="">{t('statement.all')}</option>
              {TYPES.map((type) => <option key={type} value={type}>{t(`ledger.${type}`)}</option>)}
            </select>
          )}
        </AdminField>
      </div>
      {error && !data ? <ErrorBlock onRetry={reload} /> : null}
      {!data && !error ? <LoadingBlock /> : null}
      {data ? (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Fact label={t('statement.opening')}>{money(data.opening)}</Fact>
            <Fact label={t('statement.in')}>{money(data.in)}</Fact>
            <Fact label={t('statement.out')}><span dir="ltr">{money(data.out)}</span></Fact>
            <Fact label={t('statement.closing')}><span dir="ltr">{money(data.closing)}</span></Fact>
          </div>
          <DataTable
            flat
            columns={columns}
            rows={data.rows}
            getRowId={(r) => r._id}
            emptyTitle={t('partner.noLedger')}
            minWidth="720px"
            pagination={{ page: data.page, totalPages: data.pages, onPageChange: setPage }}
          />
        </>
      ) : null}
    </SectionCard>
  )
}
