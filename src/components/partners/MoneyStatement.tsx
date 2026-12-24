// كشف الحساب: every movement of the withdrawable balance with the balance after it, by date and kind, and as Excel.
import { Download } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { downloadStatement, getStatement, type StatementFilter } from '../../api/partnerStatement'
import { useToast } from '../../context/ToastContext'
import { cn } from '../../lib/cn'
import type { MovementType, StatementRow } from '../../types/partnerDash'
import { dayLabel, egp, isArabic, num } from '../../utils/partnerDash'
import { PButton, Skeleton } from './ui'
import { useLoad } from './useLoad'

const TYPES: MovementType[] = ['order', 'challenge', 'campaign', 'bonus', 'deduction', 'reversal', 'withdrawal']

export function MoneyStatement() {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const toast = useToast()
  const [filter, setFilter] = useState<StatementFilter>({ from: '', to: '', type: '' })
  const [page, setPage] = useState(1)
  const [busy, setBusy] = useState(false)
  const { data, failed, reload } = useLoad(() => getStatement(filter, page), [filter, page])
  const change = (patch: Partial<StatementFilter>) => { setFilter({ ...filter, ...patch }); setPage(1) }

  async function excel() {
    setBusy(true)
    try {
      await downloadStatement(filter)
    } catch {
      toast.error(t('pMoney.st.excelFailed'))
    } finally {
      setBusy(false)
    }
  }

  const about = (row: StatementRow) => [
    row.of ? t(`pMoney.st.type.${row.of}`) : '',
    row.title ? (isArabic(lang) ? row.title.ar : row.title.en) : '',
    row.orderRef ?? '',
    row.state ? t(`pMoney.wstate.${row.state}`) : '',
    row.reference ? t('pMoney.d.ref', { ref: row.reference }) : '',
    row.type === 'bonus' || row.type === 'deduction' ? row.note : '',
  ].filter(Boolean).join(' · ')
  const signed = (amount: number) => <span className={cn('pw-amt', amount < 0 ? 'out' : 'plus')} dir="ltr">{amount < 0 ? '−' : '+'}{num(Math.abs(amount))}</span>

  return (
    <section className="pw-card">
      <div className="pw-card-h">
        <h2>{t('pMoney.st.title')}</h2>
        <PButton kind="l" size="sm" icon={Download} loading={busy} onClick={() => void excel()}>Excel</PButton>
      </div>
      <div className="grid grid-cols-2 gap-3 px-4 pb-4 sm:grid-cols-3 lg:px-5">
        <label className="pp-m pp-s flex flex-col gap-1">{t('pMoney.st.from')}<input type="date" className="pp-in" value={filter.from} max={filter.to || undefined} onChange={(e) => change({ from: e.target.value })} /></label>
        <label className="pp-m pp-s flex flex-col gap-1">{t('pMoney.st.to')}<input type="date" className="pp-in" value={filter.to} min={filter.from || undefined} onChange={(e) => change({ to: e.target.value })} /></label>
        <label className="pp-m pp-s col-span-2 flex flex-col gap-1 sm:col-span-1">{t('pMoney.st.kind')}
          <select className="pp-in" value={filter.type} onChange={(e) => change({ type: e.target.value as MovementType | '' })}>
            <option value="">{t('pMoney.filter.all')}</option>
            {TYPES.map((type) => <option key={type} value={type}>{t(`pMoney.st.type.${type}`)}</option>)}
          </select>
        </label>
      </div>
      {failed && !data ? <div role="alert" className="pp-alert m-4 flex flex-wrap items-center justify-between gap-3">{t('loadFailed')}<PButton kind="w" size="sm" onClick={reload}>{t('retry')}</PButton></div> : null}
      {!data && !failed ? <Skeleton className="m-4 h-48" /> : null}
      {data ? (
        <>
          <dl className="grid grid-cols-2 gap-3 border-y border-[var(--pp-line)] px-4 py-3 sm:grid-cols-4 lg:px-5">
            {([['opening', data.opening], ['in', data.in], ['out', data.out], ['closing', data.closing]] as const).map(([key, value]) => (
              <div key={key}><dt className="pp-m pp-s">{t(`pMoney.st.${key}`)}</dt><dd className="font-semibold">{egp(t, value)}</dd></div>
            ))}
          </dl>
          {data.rows.length === 0 ? <p className="pp-m px-5 py-10 text-center">{t('pMoney.emptyFilter')}</p> : (
            <ul className="pp-lines px-4 lg:px-5">
              {data.rows.map((row) => (
                <li key={row._id} className="flex items-start justify-between gap-3 py-3">
                  <span className="min-w-0">
                    <b className="block font-semibold">{t(`pMoney.st.type.${row.type}`)}</b>
                    <span className="pp-m pp-s block break-words">{[dayLabel(row.at, lang), about(row)].filter(Boolean).join(' · ')}</span>
                  </span>
                  <span className="flex flex-none flex-col items-end">{signed(row.amount)}<span className="pp-m pp-s">{t('pMoney.st.after', { amount: egp(t, row.balance) })}</span></span>
                </li>
              ))}
            </ul>
          )}
          <p className="pp-m pp-s px-4 py-3 lg:px-5">{t('pMoney.st.apart', { onway: egp(t, data.balance.onTheWay), holding: egp(t, data.balance.holding) })}</p>
          {data.pages > 1 ? (
            <div className="pw-pager"><span /><div className="pw-pg">
              <PButton kind="l" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('pMoney.prev')}</PButton>
              <span className="pp-m pp-s">{t('pMoney.pageOf', { page: data.page, pages: data.pages })}</span>
              <PButton kind="l" size="sm" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>{t('pMoney.next')}</PButton>
            </div></div>
          ) : null}
        </>
      ) : null}
    </section>
  )
}
