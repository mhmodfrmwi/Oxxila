// Money: the balance, every move, and withdrawing.
import { ArrowDownToLine, Banknote, Gift, Send, ShoppingBag, Trophy, Truck, TrendingDown, Wallet, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getPartnerMoney } from '../../api/partnerDash'
import { MethodDialog, RowDialog, WithdrawDialog } from '../../components/partners/MoneyDialogs'
import { Art } from '../../components/partners/art'
import { Panel, Stat, type Tone } from '../../components/partners/dashParts'
import { DashPage } from '../../components/partners/DashShell'
import { usePartner } from '../../components/partners/partnerContext'
import { Banner, Empty, PButton, PLink, Skeleton, Tag } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { PARTNERS_ACCOUNT_PATH } from '../../config/routes'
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
          <div className="pp-side">
            <div><Ledger data={data} filter={filter} onFilter={(f) => { setFilter(f); setPage(1) }} onPage={setPage} onRow={setRow} /></div>
            <aside><Method data={data} onAdd={() => setDialog('method')} /><Journey /></aside>
          </div>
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
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.6fr_1fr_1fr] lg:gap-4">
        <section className="pp-card pp-bal flex flex-wrap items-end justify-between gap-4 !p-5 lg:!p-6">
          <Art name="wallet" size={140} className="art mid" />
          <div className="min-w-0">
            <div className="text-[13.5px] text-white/90">{t('pHome.available')}</div>
            <div className="pp-bal-v">{egp(t, balance.available)}</div>
            <div className="text-[13px] text-white/90">
              {data.shortBy > 0 && !open ? t('pMoney.shortBy', { amount: egp(t, data.shortBy), min: egp(t, data.minWithdrawal) }) : method ? <>{t('pMoney.to')} {line}</> : t('pMoney.methodNone')}
            </div>
            {waiting && method ? <div className="text-xs text-white/90">{t('pMoney.worksFrom', { date: `${dayLabel(method.usableAt, lang)} ${timeOfDay(method.usableAt, lang)}` })}</div> : null}
          </div>
          {data.shortBy > 0 && !open ? (
            <div className="w-full max-w-[260px]" role="progressbar" aria-label={t('pMoney.towardMin')} aria-valuemin={0} aria-valuemax={data.minWithdrawal} aria-valuenow={balance.available}>
              <div className="h-2 overflow-hidden rounded-full bg-white/25"><div className="h-full rounded-full bg-white" style={{ width: `${Math.min(100, (balance.available / data.minWithdrawal) * 100)}%` }} /></div>
              <div className="mt-1 text-xs" dir="ltr">{num(balance.available)} / {num(data.minWithdrawal)}</div>
            </div>
          ) : (
            <PButton kind="w" icon={ArrowDownToLine} className="!min-h-[42px] !px-6" onClick={onWithdraw} disabled={!canTry && !noMethodYet}>{noMethodYet ? t('pMoney.addMethodFirst') : t('pHome.withdraw')}</PButton>
          )}
        </section>
        <div className="grid grid-cols-2 gap-3 lg:contents lg:gap-4">
          <Stat icon={Truck} tone="t-wa" label={t('pHome.onTheWay')} value={egp(t, balance.onTheWay)} note={t('pMoney.onwayNote')} />
          <Stat icon={Banknote} tone="t-ok" label={t('pMoney.withdrawnBefore')} value={egp(t, balance.withdrawn)} note={balance.withdrawn ? undefined : t('pMoney.noWithdrawalYet')} />
        </div>
      </div>
    </>
  )
}

/** Where the money goes, with the link that changes it. */
function Method({ data, onAdd }: { data: MoneyPayload; onAdd: () => void }) {
  const { t } = useTranslation('hub')
  const m = data.payoutMethods.at(-1)
  const { shell } = usePartner()
  return (
    <Panel title={t('pAcc.payout')}>
      {m ? (
        <div className="flex items-center gap-3">
          <span className="pp-ti t-ok"><Wallet size={19} strokeWidth={1.8} aria-hidden /></span>
          <span className="min-w-0 flex-1"><b className="block font-semibold">{methodLabel(t, m)}</b><span className="pp-m pp-s"><bdi dir="ltr">•••• {last4(m.account)}</bdi></span></span>
          <PLink kind="l" size="sm" to={PARTNERS_ACCOUNT_PATH}>{t('pMoney.change')}</PLink>
        </div>
      ) : (
        <><p className="pp-m mb-3">{t('pMoney.methodNone')}</p>{shell.suspended ? null : <PButton kind="l" size="sm" onClick={onAdd}>{t('pMoney.addMethodFirst')}</PButton>}</>
      )}
    </Panel>
  )
}

/** The way of one commission: ordered, delivered, paid. */
function Journey() {
  const { t } = useTranslation('hub')
  const steps: [LucideIcon, Tone, string][] = [[ShoppingBag, 't-wa', 'howOnway'], [Truck, 't-v', 'howAvailable'], [Banknote, 't-ok', 'howPaid']]
  return (
    <Panel title={t('pMoney.journey')}>
      <ol className="flex flex-col">
        {steps.map(([Icon, tone, key], i) => (
          <li key={key} className={cn(tone, 'relative flex items-center gap-3', i < 2 && 'pb-4')}>
            {i < 2 ? <span aria-hidden className="absolute start-[18px] top-[38px] bottom-0 w-0.5 bg-[var(--pp-edge)]" /> : null}
            <span className="pp-ti"><Icon size={18} strokeWidth={1.8} aria-hidden /></span><span>{t(`pMoney.${key}`)}</span>
          </li>
        ))}
      </ol>
      <p className="pp-m pp-s mt-3 border-t border-[var(--pp-line)] pt-3">{t('pMoney.howCancel')}</p>
    </Panel>
  )
}

const ROW_LOOK: Record<MoneyRow['type'], [LucideIcon, Tone]> = {
  order: [ShoppingBag, 't-v'],
  challenge: [Trophy, 't-wa'],
  bonus: [Gift, 't-ok'],
  deduction: [TrendingDown, 't-ro'],
  withdrawal: [ArrowDownToLine, 't-gr'],
}
function RowIcon({ row }: { row: MoneyRow }) {
  const [Icon, tone] = ROW_LOOK[row.type] ?? ROW_LOOK.bonus
  return <span className={`pp-ti ${tone} !size-[34px] !rounded-[11px]`}><Icon size={17} strokeWidth={1.8} aria-hidden /></span>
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
          <Empty art="wallet" title={t('pMoney.emptyTitle')} text={t('pMoney.emptyText')}>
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
                  <td><button type="button" className="pp-plain flex items-center gap-3 font-semibold text-start" onClick={(e) => { e.stopPropagation(); onRow(row) }}><RowIcon row={row} />{rowHeading(t, row, lang)}</button></td>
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
                  <RowIcon row={row} />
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
