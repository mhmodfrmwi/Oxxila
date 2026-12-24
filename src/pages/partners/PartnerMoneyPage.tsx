// Money: the balance, every move, and withdrawing.
import { ArrowDown, ArrowDownToLine, ArrowUp, Banknote, Clock, Send, ShoppingBag, Truck, Wallet, X, type LucideIcon } from 'lucide-react'
import { Fragment, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getPartnerMoney } from '../../api/partnerDash'
import { MoneyStatement } from '../../components/partners/MoneyStatement'
import { MethodDialog, RowDialog, WithdrawDialog } from '../../components/partners/MoneyDialogs'
import { Panel, Stat } from '../../components/partners/dashParts'
import { DashPage } from '../../components/partners/DashShell'
import { Hint } from '../../components/partners/help/Hint'
import { usePartner } from '../../components/partners/partnerContext'
import { Banner, Empty, PButton, PLink, Skeleton, Tag } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { PARTNERS_ACCOUNT_PATH } from '../../config/routes'
import { usePartnerShare } from '../../hooks/usePartnerShare'
import { cn } from '../../lib/cn'
import type { MoneyFilter, MoneyPayload, MoneyRow } from '../../types/partnerDash'
import { useNow } from '../../hooks/useNow'
import '../../styles/partners-work.css'
import { dayLabel, egp, isArabic, isWaiting, last4, methodLabel, num, rowHeading, timeOfDay } from '../../utils/partnerDash'

const FILTERS: MoneyFilter[] = ['all', 'onway', 'holding', 'available', 'withdrawals']

export function PartnerMoneyPage() {
  const { t } = useTranslation('hub')
  const { shell } = usePartner()
  const [filter, setFilter] = useState<MoneyFilter>('all')
  const [page, setPage] = useState(1)
  const { data, failed, reload } = useLoad(() => getPartnerMoney(filter, page), [filter, page], filter === 'all' && page === 1 ? 'money' : undefined)
  const [dialog, setDialog] = useState<'' | 'withdraw' | 'method'>('')
  const [row, setRow] = useState<MoneyRow | null>(null)
  const [justAdded, setJustAdded] = useState(false)
  const [view, setView] = useState<'moves' | 'statement'>('moves')

  return (
    <DashPage title={t('dash.money')} how="money" sub={t('pMoney.sub')}>
      {failed && !data ? (
        <div role="alert" className="pp-alert flex flex-wrap items-center justify-between gap-3">{t('loadFailed')}<PButton kind="w" size="sm" onClick={reload}>{t('retry')}</PButton></div>
      ) : null}
      {!data && !failed ? <><Skeleton className="h-28" /><Skeleton className="h-72" /></> : null}
      {data ? (
        <>
          {data.demo ? <div><Tag tone="wa">{t('sample')}</Tag></div> : null}
          {justAdded ? <AddedNotice data={data} onClose={() => setJustAdded(false)} /> : null}
          <Balance data={data} onWithdraw={() => setDialog(data.payoutMethods.length ? 'withdraw' : 'method')} onRow={setRow} />
          <div className="pp-side">
            <div className="flex min-w-0 flex-col gap-3">
              <div className="pp-seg2 self-start" role="group" aria-label={t('pMoney.st.view')}>
                {(['moves', 'statement'] as const).map((v) => <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}>{t(v === 'moves' ? 'pMoney.moves' : 'pMoney.st.title')}</button>)}
              </div>
              {view === 'moves' ? <Ledger data={data} filter={filter} onFilter={(f) => { setFilter(f); setPage(1) }} onPage={setPage} onRow={setRow} /> : <MoneyStatement />}
            </div>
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
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3 lg:gap-4">
        <section data-pt="money-balance" className="pp-card pp-bal flex flex-col justify-between gap-4 !p-5 lg:!p-6">
          <div className="min-w-0">
            <div className="ph-line text-[14px] text-[var(--pp-body)]">{t('pHome.available')}<Hint topic="money" step="available" about={t('pHome.available')} /></div>
            <div className="pp-bal-v">{egp(t, balance.available)}</div>
            <div className="text-[13px] text-[var(--pp-body)]">
              {data.shortBy > 0 && !open ? t('pMoney.shortBy', { amount: egp(t, data.shortBy), min: egp(t, data.minWithdrawal) }) : method ? <>{t('pMoney.to')} {line}</> : t('pMoney.methodNone')}
            </div>
            {waiting && method ? <div className="text-[13px] text-[var(--pp-body)]">{t('pMoney.worksFrom', { date: `${dayLabel(method.usableAt, lang)} ${timeOfDay(method.usableAt, lang)}` })}</div> : null}
          </div>
          {data.shortBy > 0 && !open ? (
            <div className="w-full max-w-[260px]" role="progressbar" aria-label={t('pMoney.towardMin')} aria-valuemin={0} aria-valuemax={data.minWithdrawal} aria-valuenow={balance.available}>
              <div className="h-2 overflow-hidden rounded-full bg-white/25"><div className="h-full rounded-full bg-white" style={{ width: `${Math.min(100, (balance.available / data.minWithdrawal) * 100)}%` }} /></div>
              <div className="mt-1 text-[13px]" dir="ltr">{num(balance.available)} / {num(data.minWithdrawal)}</div>
            </div>
          ) : (
            <PButton kind="w" icon={ArrowDownToLine} className="self-start" onClick={onWithdraw} disabled={!canTry && !noMethodYet}>{noMethodYet ? t('pMoney.addMethodFirst') : t('pHome.withdraw')}</PButton>
          )}
        </section>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:col-span-2 lg:gap-4">
          <Stat label={t('pHome.onTheWay')} value={egp(t, balance.onTheWay)} note={t('pMoney.onwayNote')} />
          <Stat label={t('pHome.holding')} value={egp(t, balance.holding)} note={t('pMoney.holdingNote')} />
          <Stat label={t('pMoney.withdrawnBefore')} value={egp(t, balance.withdrawn)} note={balance.withdrawn ? undefined : t('pMoney.noWithdrawalYet')} />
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
    <Panel tour="money-method" title={t('pAcc.payout')} hint={<Hint topic="money" step="method" about={t('pAcc.payout')} />}>
      {m ? (
        <div className="flex items-center gap-3">
          <span className="pp-ti"><Wallet size={19} strokeWidth={1.8} aria-hidden /></span>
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
  const steps: [LucideIcon, string][] = [[ShoppingBag, 'howOnway'], [Truck, 'howHolding'], [Clock, 'howAvailable'], [Banknote, 'howPaid']]
  return (
    <Panel title={t('pMoney.journey')}>
      <ol className="flex flex-col">
        {steps.map(([Icon, key], i) => (
          <li key={key} className={cn('relative flex items-center gap-3', i < steps.length - 1 && 'pb-4')}>
            {i < steps.length - 1 ? <span aria-hidden className="absolute start-[18px] top-[38px] bottom-0 w-0.5 bg-[var(--pp-edge)]" /> : null}
            <span className="pp-ti"><Icon size={18} strokeWidth={1.8} aria-hidden /></span><span>{t(`pMoney.${key}`)}</span>
          </li>
        ))}
      </ol>
      <p className="pp-m pp-s mt-3 border-t border-[var(--pp-line)] pt-3">{t('pMoney.howCancel')}</p>
    </Panel>
  )
}

function stateTag(t: ReturnType<typeof useTranslation<'hub'>>['t'], row: MoneyRow) {
  if (row.type === 'withdrawal') {
    const tone = row.state === 'paid' ? 'ok' : row.state === 'rejected' ? 'no' : row.state === 'cancelled' ? 'gr' : 'wa'
    return <Tag tone={tone}>{t(`pMoney.wstate.${row.state}`)}</Tag>
  }
  if (row.type === 'reversal') return null
  if (row.review === 'open' && row.state !== 'cancelled') return <Tag tone="wa">{t('pMoney.review.tag')}</Tag>
  const tone = row.state === 'available' ? 'ok' : row.state === 'cancelled' ? 'gr' : row.state === 'holding' ? 'wa' : undefined
  return <Tag tone={tone}>{t(`pMoney.state.${row.state}`)}</Tag>
}

function detail(t: ReturnType<typeof useTranslation<'hub'>>['t'], row: MoneyRow, lang: string) {
  if (row.type === 'order') {
    if (row.review === 'refused') return t('pMoney.review.refused')
    if (row.takenBack) return t('pMoney.d.takenBack')
    if (row.review === 'open' && row.state === 'holding') return t('pMoney.review.open')
    if (row.state === 'cancelled') return t('pMoney.d.cancelled')
    if (row.state === 'holding') return row.releaseAt ? t('pMoney.d.holding', { date: dayLabel(row.releaseAt, lang) }) : t('pMoney.holdingNote')
    return row.state === 'available' ? t('pMoney.d.delivered', { date: dayLabel(row.deliveredAt ?? row.availableAt, lang) }) : t('pMoney.d.notYet')
  }
  if (row.type === 'withdrawal') {
    if (row.reference) return t('pMoney.d.ref', { ref: row.reference })
    return row.dueAt && row.state !== 'rejected' ? t('pMoney.d.due', { date: dayLabel(row.dueAt, lang) }) : ''
  }
  if (row.type === 'reversal') return [row.of ? t(`pMoney.st.type.${row.of}`) : '', row.orderRef].filter(Boolean).join(' ')
  return row.note
}

type TFn = ReturnType<typeof useTranslation<'hub'>>['t']

/** The sign is kept next to the number (isolated), so it does not jump to the other side in Arabic. */
const signed = (t: TFn, amount: number, sign: '+' | '−' | '') => t('money', { amount: `\u2066${sign}${num(Math.abs(amount))}\u2069` })

/** The amount and how it should look: available in green, on the way plain, cancelled struck through. */
function amountOf(t: TFn, row: MoneyRow): { text: string; tone: 'plus' | 'pend' | 'off' | 'out' } {
  if (row.type === 'order' && row.state === 'cancelled') return { text: row.amount > 0 ? signed(t, row.amount, '') : '—', tone: 'off' }
  if (row.type === 'withdrawal' && (row.state === 'cancelled' || row.state === 'rejected')) return { text: signed(t, row.amount, ''), tone: 'off' }
  if (row.amount < 0) return { text: signed(t, row.amount, '−'), tone: 'out' }
  return { text: signed(t, row.amount, row.amount > 0 ? '+' : ''), tone: row.type === 'order' && row.state !== 'available' ? 'pend' : 'plus' }
}

/** One icon per kind of move: money in (green), money out (violet), cancelled (grey). */
function kindOf(row: MoneyRow): { Icon: LucideIcon; tone: 'in' | 'wd' | 'x' } {
  if ((row.type === 'order' || row.type === 'withdrawal') && (row.state === 'cancelled' || row.state === 'rejected')) return { Icon: X, tone: 'x' }
  if (row.type === 'withdrawal' || row.amount < 0) return { Icon: ArrowUp, tone: 'wd' }
  return { Icon: ArrowDown, tone: 'in' }
}

/** What the first column says: the kind in bold and under it the order id (or the payout method). */
function KindCell({ row }: { row: MoneyRow }) {
  const { t, i18n } = useTranslation('hub')
  const { Icon, tone } = kindOf(row)
  const label = row.type === 'order' ? t('pMoney.kindOrder') : rowHeading(t, row, i18n.language)
  const under = row.type === 'order' ? row.orderRef : row.type === 'withdrawal' && row.method ? `${t(`pMoney.method.${row.method.type}`)} •••• ${row.method.last4}` : null
  return (
    <span className="pw-kind">
      <span className={cn('pw-k', tone)}><Icon size={16} strokeWidth={2} aria-hidden /></span>
      <span className="pw-kind-t">
        <b>{label}</b>
        {under ? <span className={row.type === 'order' ? 'pw-oid' : 'pp-m'}>{under}</span> : null}
      </span>
    </span>
  )
}

const CAIRO_DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' })

/** "النهارده، 20 ديسمبر" / "الجمعة، 19 ديسمبر". */
function groupLabel(t: TFn, value: string, lang: string) {
  const now = new Date()
  const key = CAIRO_DAY.format(new Date(value))
  const date = dayLabel(value, lang)
  if (key === CAIRO_DAY.format(now)) return t('pMoney.today', { date })
  if (key === CAIRO_DAY.format(new Date(now.getTime() - 86_400_000))) return t('pMoney.yesterday', { date })
  const weekday = new Intl.DateTimeFormat(isArabic(lang) ? 'ar-EG-u-nu-latn' : 'en-GB', { weekday: 'long', timeZone: 'Africa/Cairo' }).format(new Date(value))
  return `${weekday}، ${date}`
}

function groupRows(rows: MoneyRow[]) {
  const groups: { key: string; at: string; rows: MoneyRow[] }[] = []
  for (const row of rows) {
    const key = CAIRO_DAY.format(new Date(row.at))
    const last = groups.at(-1)
    if (last?.key === key) last.rows.push(row)
    else groups.push({ key, at: row.at, rows: [row] })
  }
  return groups
}

function Ledger({ data, filter, onFilter, onPage, onRow }: { data: MoneyPayload; filter: MoneyFilter; onFilter: (f: MoneyFilter) => void; onPage: (n: number) => void; onRow: (row: MoneyRow) => void }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const { shell } = usePartner()
  const { share } = usePartnerShare()
  const groups = groupRows(data.rows)
  const amount = (row: MoneyRow) => {
    const a = amountOf(t, row)
    return <span className={cn('pw-amt', a.tone)} dir="ltr">{a.text}</span>
  }
  const from = (data.page - 1) * data.limit + 1
  return (
    <section data-pt="money-moves" className="pw-card">
      <div className="pw-card-h">
        <div className="ph-line"><h2>{t('pMoney.moves')}</h2><Hint topic="money" step="cancelled" about={t('pMoney.moves')} /></div>
        <div className="pp-seg2 max-w-full overflow-x-auto" role="group" aria-label={t('pMoney.filterLabel')}>
          {FILTERS.map((f) => <button key={f} type="button" aria-pressed={filter === f} onClick={() => onFilter(f)}>{t(`pMoney.filter.${f}`)}</button>)}
        </div>
      </div>
      {data.rows.length === 0 ? (
        filter === 'all' && data.balance.earned === 0 ? (
          <Empty art="wallet" title={t('pMoney.emptyTitle')} text={t('pMoney.emptyText')}>
            {shell.suspended ? null : <PButton icon={Send} onClick={share}>{t('dash.shareCode')}</PButton>}
          </Empty>
        ) : (
          <p className="pp-m px-5 py-10 text-center">{t('pMoney.emptyFilter')}</p>
        )
      ) : (
        <>
          <div className="hidden overflow-x-auto lg:block"><table className="pw-tb">
            <thead><tr>
              <th scope="col">{t('pMoney.cols.move')}</th><th scope="col">{t('pMoney.cols.details')}</th>
              <th scope="col">{t('pMoney.cols.state')}</th><th scope="col" className="amt">{t('pMoney.cols.amount')}</th>
            </tr></thead>
            <tbody>
              {groups.map((g) => (
                <Fragment key={g.key}>
                  <tr className="day"><th scope="colgroup" colSpan={4}>{groupLabel(t, g.at, lang)}</th></tr>
                  {g.rows.map((row) => (
                    <tr key={row._id} className="clickable" onClick={() => onRow(row)}>
                      <td><button type="button" className="pp-plain text-start" onClick={(e) => { e.stopPropagation(); onRow(row) }}><KindCell row={row} /></button></td>
                      <td className="pp-m">{detail(t, row, lang)}</td>
                      <td>{stateTag(t, row)}</td>
                      <td className="amt">{amount(row)}</td>
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table></div>
          <div className="lg:hidden">
            {groups.map((g) => (
              <Fragment key={g.key}>
                <div className="pw-day">{groupLabel(t, g.at, lang)}</div>
                <ul className="pp-lines px-4">
                  {g.rows.map((row) => (
                    <li key={row._id}>
                      <button type="button" className="flex w-full items-center gap-3 py-3 text-start" onClick={() => onRow(row)}>
                        <span className="min-w-0 flex-1">
                          <KindCell row={row} />
                          {detail(t, row, lang) ? <span className="pp-m pp-s mt-1 block ps-[42px]">{detail(t, row, lang)}</span> : null}
                        </span>
                        <span className="flex flex-none flex-col items-end gap-1">{amount(row)}{stateTag(t, row)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </Fragment>
            ))}
          </div>
          <div className="pw-pager">
            <span>{t('pMoney.range', { from, to: from + data.rows.length - 1, total: data.total })}</span>
            {data.pages > 1 ? (
              <div className="pw-pg">
                <PButton kind="l" size="sm" disabled={data.page <= 1} onClick={() => onPage(data.page - 1)}>{t('pMoney.prev')}</PButton>
                <span className="pp-m pp-s">{t('pMoney.pageOf', { page: data.page, pages: data.pages })}</span>
                <PButton kind="l" size="sm" disabled={data.page >= data.pages} onClick={() => onPage(data.page + 1)}>{t('pMoney.next')}</PButton>
              </div>
            ) : null}
          </div>
        </>
      )}
    </section>
  )
}
