// Money: the balance, every move, and withdrawing.
import { ArrowDownToLine, ChevronLeft, ChevronRight, Send, Wallet } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getPartnerMoney } from '../../api/partnerDash'
import { MethodDialog, RowDialog, WithdrawDialog } from '../../components/partners/MoneyDialogs'
import { Stat } from '../../components/partners/dashParts'
import { DashPage } from '../../components/partners/DashShell'
import { usePartner } from '../../components/partners/partnerContext'
import { Banner, Empty, Meter, PButton, Skeleton, Tag } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { usePartnerShare } from '../../hooks/usePartnerShare'
import { cn } from '../../lib/cn'
import type { MoneyFilter, MoneyPayload, MoneyRow } from '../../types/partnerDash'
import { useNow } from '../../hooks/useNow'
import { dayLabel, egp, isWaiting, last4, methodLabel, num, rowHeading, timeOfDay } from '../../utils/partnerDash'

const FILTERS: MoneyFilter[] = ['all', 'onway', 'available', 'withdrawals']

export function PartnerMoneyPage() {
  const { t } = useTranslation('hub')
  const { shell } = usePartner()
  const [filter, setFilter] = useState<MoneyFilter>('all')
  const [page, setPage] = useState(1)
  const { data, failed, reload } = useLoad(() => getPartnerMoney(filter, page), [filter, page])
  const [dialog, setDialog] = useState<'' | 'withdraw' | 'method'>('')
  const [row, setRow] = useState<MoneyRow | null>(null)
  const [justAdded, setJustAdded] = useState(false)

  return (
    <DashPage title={t('dash.money')} sub={t('pMoney.sub')}>
      {failed && !data ? (
        <div role="alert" className="pp-alert flex flex-wrap items-center justify-between gap-3">{t('loadFailed')}<PButton kind="w" size="sm" onClick={reload}>{t('retry')}</PButton></div>
      ) : null}
      {!data && !failed ? <><Skeleton className="h-28" /><Skeleton className="h-72" /></> : null}
      {data ? (
        <>
          {justAdded ? <AddedNotice data={data} onClose={() => setJustAdded(false)} /> : null}
          <Balance data={data} onWithdraw={() => setDialog(data.payoutMethods.length ? 'withdraw' : 'method')} onRow={setRow} />
          <Ledger data={data} filter={filter} onFilter={(f) => { setFilter(f); setPage(1) }} onPage={setPage} onRow={setRow} />
          <p className="pp-m pp-s flex flex-wrap items-center gap-x-2 gap-y-1">
            {t('pMoney.howOnway')}<ChevronLeft size={14} aria-hidden className="ltr:hidden" /><ChevronRight size={14} aria-hidden className="rtl:hidden" />
            {t('pMoney.howAvailable')}<ChevronLeft size={14} aria-hidden className="ltr:hidden" /><ChevronRight size={14} aria-hidden className="rtl:hidden" />
            {t('pMoney.howPaid')}<span>{t('pMoney.howCancel')}</span>
          </p>
          {dialog === 'withdraw' ? <WithdrawDialog data={data} onClose={() => setDialog('')} onDone={() => { setPage(1); setFilter('all'); reload() }} onAddMethod={() => setDialog('method')} /> : null}
          {dialog === 'method' ? (
            <MethodDialog
              onClose={() => setDialog('')}
              onAdded={() => { setDialog(''); setJustAdded(true); reload() }}
            />
          ) : null}
          {row ? <RowDialog row={row} code={shell.code} onClose={() => setRow(null)} onChanged={reload} /> : null}
        </>
      ) : null}
    </DashPage>
  )
}

/** After a payout method is saved: it works right away. */
function AddedNotice({ data, onClose }: { data: MoneyPayload; onClose: () => void }) {
  const { t, i18n } = useTranslation('hub')
  const latest = data.payoutMethods.at(-1)
  if (!latest) return null
  return (
    <Banner tone="v" icon={Send} title={t('pMoney.addedTitle')} actions={<PButton kind="w" onClick={onClose}>{t('pMoney.ok')}</PButton>}>
      {t('pMoney.addedText', { date: `${dayLabel(latest.usableAt, i18n.language)} ${timeOfDay(latest.usableAt, i18n.language)}` })}
    </Banner>
  )
}

function Balance({ data, onWithdraw, onRow }: { data: MoneyPayload; onWithdraw: () => void; onRow: (row: MoneyRow) => void }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const { balance, openWithdrawal: open } = data
  const now = useNow()
  const method = [...data.payoutMethods].reverse().find((m) => !isWaiting(m, now)) ?? data.payoutMethods.at(-1)
  const waiting = method && isWaiting(method, now)
  const noMethodYet = data.payoutMethods.length === 0
  let line = t('pMoney.methodNone')
  if (method) line = `${methodLabel(t, method)} •••• ${last4(method.account)}`
  const canTry = data.canWithdraw && !open

  return (
    <>
      {open ? (
        <Banner
          tone="ok"
          icon={Send}
          title={t('pMoney.openTitle', { amount: egp(t, Math.abs(open.amount)), date: dayLabel(open.dueAt, lang) || '' })}
          actions={<PButton kind="w" onClick={() => onRow(open)}>{t('pMoney.details')}</PButton>}
        >
          {open.method ? t('pMoney.openText', { method: `${t(`pMoney.method.${open.method.type}`)} •••• ${open.method.last4}` }) : t('pMoney.openTextPlain')}
        </Banner>
      ) : null}
      <div className="grid gap-3 lg:grid-cols-[1.6fr_1fr_1fr] lg:gap-4">
        <section className="pp-card pp-hero flex flex-wrap items-center justify-between gap-3.5">
          <div className="min-w-0">
            <div className="pp-s">{t('pHome.available')}</div>
            <div className="text-[34px] leading-[1.3] font-semibold text-[#3b1d6e]">{egp(t, balance.available)}</div>
            {data.shortBy > 0 && !open ? <div className="pp-s">{t('pMoney.shortBy', { amount: egp(t, data.shortBy), min: egp(t, data.minWithdrawal) })}</div> : (
              <div className="pp-s">{method ? <>{t('pMoney.to')} {line}</> : t('pMoney.methodNone')}</div>
            )}
            {waiting && method ? <div className="text-xs">{t('pMoney.worksFrom', { date: `${dayLabel(method.usableAt, lang)} ${timeOfDay(method.usableAt, lang)}` })}</div> : null}
          </div>
          {data.shortBy > 0 && !open ? (
            <div className="min-w-[150px] flex-[0_1_190px]">
              <Meter percent={(balance.available / data.minWithdrawal) * 100} label={t('pMoney.towardMin')} />
              <div className="mt-1 text-xs" dir="ltr">{num(balance.available)} / {num(data.minWithdrawal)}</div>
            </div>
          ) : (
            <PButton icon={ArrowDownToLine} onClick={onWithdraw} disabled={!canTry && !noMethodYet}>{noMethodYet ? t('pMoney.addMethodFirst') : t('pHome.withdraw')}</PButton>
          )}
        </section>
        <div className="grid grid-cols-2 gap-3 lg:contents lg:gap-4">
          <Stat label={t('pHome.onTheWay')} value={egp(t, balance.onTheWay)} note={t('pMoney.onwayNote')} />
          <Stat label={t('pMoney.withdrawnBefore')} value={egp(t, balance.withdrawn)} note={balance.withdrawn ? undefined : t('pMoney.noWithdrawalYet')} />
        </div>
      </div>
    </>
  )
}

function stateTag(t: ReturnType<typeof useTranslation<'hub'>>['t'], row: MoneyRow) {
  if (row.type === 'withdrawal') {
    const tone = row.state === 'paid' ? 'ok' : row.state === 'rejected' ? 'no' : 'wa'
    return <Tag tone={tone}>{t(`pMoney.wstate.${row.state}`)}</Tag>
  }
  const tone = row.state === 'available' ? 'ok' : row.state === 'cancelled' ? 'gr' : undefined
  return <Tag tone={tone}>{t(`pMoney.state.${row.state}`)}</Tag>
}

function detail(t: ReturnType<typeof useTranslation<'hub'>>['t'], row: MoneyRow, lang: string) {
  if (row.type === 'order') {
    if (row.state === 'cancelled') return t('pMoney.d.cancelled')
    return row.state === 'available' ? t('pMoney.d.delivered', { date: dayLabel(row.deliveredAt ?? row.availableAt, lang) }) : t('pMoney.d.notYet')
  }
  if (row.type === 'withdrawal') {
    if (row.reference) return t('pMoney.d.ref', { ref: row.reference })
    return row.dueAt && row.state !== 'rejected' ? t('pMoney.d.due', { date: dayLabel(row.dueAt, lang) }) : ''
  }
  return row.note
}

const amountText = (t: ReturnType<typeof useTranslation<'hub'>>['t'], row: MoneyRow) => {
  if (row.type === 'order' && row.state === 'cancelled') return egp(t, 0)
  return `${row.amount > 0 ? '+' : row.amount < 0 ? '−' : ''}${egp(t, Math.abs(row.amount))}`
}

function Ledger({ data, filter, onFilter, onPage, onRow }: { data: MoneyPayload; filter: MoneyFilter; onFilter: (f: MoneyFilter) => void; onPage: (n: number) => void; onRow: (row: MoneyRow) => void }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const { shell } = usePartner()
  const { share } = usePartnerShare(shell.code, shell.discount)
  const amountClass = (row: MoneyRow) => cn('font-semibold', row.amount > 0 && row.state !== 'cancelled' && 'text-[var(--pp-ok)]')
  return (
    <section className="pp-card flat">
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 pt-3.5 pb-3 lg:px-5 lg:pt-4">
        <h2 className="pp-h2">{t('pMoney.moves')}</h2>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('pMoney.filterLabel')}>
          {FILTERS.map((f) => <button key={f} type="button" className="pp-chip" aria-pressed={filter === f} onClick={() => onFilter(f)}>{t(`pMoney.filter.${f}`)}</button>)}
        </div>
      </div>
      {data.rows.length === 0 ? (
        filter === 'all' && data.balance.earned === 0 ? (
          <Empty icon={Wallet} title={t('pMoney.emptyTitle')} text={t('pMoney.emptyText')}>
            {shell.suspended ? null : <PButton icon={Send} onClick={() => void share()}>{t('dash.shareCode')}</PButton>}
          </Empty>
        ) : (
          <p className="pp-m px-5 py-10 text-center">{t('pMoney.emptyFilter')}</p>
        )
      ) : (
        <>
          <table className="pp-tb hidden lg:table">
            <thead><tr>
              <th scope="col">{t('pMoney.cols.move')}</th><th scope="col">{t('pMoney.cols.date')}</th><th scope="col">{t('pMoney.cols.details')}</th>
              <th scope="col">{t('pMoney.cols.amount')}</th><th scope="col">{t('pMoney.cols.state')}</th>
            </tr></thead>
            <tbody>
              {data.rows.map((row) => (
                <tr key={row._id} className="clickable" onClick={() => onRow(row)}>
                  <td><button type="button" className="pp-plain font-semibold text-start" onClick={(e) => { e.stopPropagation(); onRow(row) }}>{rowHeading(t, row, lang)}</button></td>
                  <td>{dayLabel(row.at, lang)}</td>
                  <td className="pp-m">{detail(t, row, lang)}</td>
                  <td><span className={amountClass(row)} dir="ltr">{amountText(t, row)}</span></td>
                  <td>{stateTag(t, row)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="pp-lines px-4 lg:hidden">
            {data.rows.map((row) => (
              <li key={row._id}>
                <button type="button" className="flex w-full items-center gap-3 py-3 text-start" onClick={() => onRow(row)}>
                  <span className="min-w-0 flex-1">
                    <b className="block font-semibold">{rowHeading(t, row, lang)}</b>
                    <span className="pp-m pp-s">{[dayLabel(row.at, lang), detail(t, row, lang)].filter(Boolean).join(' · ')}</span>
                  </span>
                  <span className="flex flex-none flex-col items-end gap-0.5"><span className={amountClass(row)} dir="ltr">{amountText(t, row)}</span>{stateTag(t, row)}</span>
                </button>
              </li>
            ))}
          </ul>
          {data.pages > 1 ? (
            <div className="flex items-center justify-between gap-3 border-t border-[var(--pp-line)] px-4 py-3 lg:px-5">
              <PButton kind="l" size="sm" disabled={data.page <= 1} onClick={() => onPage(data.page - 1)}>{t('pMoney.prev')}</PButton>
              <span className="pp-m pp-s">{t('pMoney.pageOf', { page: data.page, pages: data.pages })}</span>
              <PButton kind="l" size="sm" disabled={data.page >= data.pages} onClick={() => onPage(data.page + 1)}>{t('pMoney.next')}</PButton>
            </div>
          ) : null}
        </>
      )}
      <div className="h-1.5" />
    </section>
  )
}
