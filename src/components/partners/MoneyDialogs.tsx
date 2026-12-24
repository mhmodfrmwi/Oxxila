// The windows of the money page: one move in detail, withdrawing, and adding a way to get paid.
import { Check, FileText, Landmark, Smartphone, Zap, type LucideIcon } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { addPayoutMethod, cancelWithdrawal, openMyReceipt, withdrawMoney } from '../../api/partnerDash'
import { useToast } from '../../context/ToastContext'
import { cn } from '../../lib/cn'
import type { MoneyPayload, MoneyRow, PayoutMethod, PayoutType } from '../../types/partnerDash'
import { dashError, dayLabel, egp, isArabic, isWaiting, last4, methodLabel, num, rowHeading, timeOfDay } from '../../utils/partnerDash'
import { useNow } from '../../hooks/useNow'
import { isEgyptMobile, mobileDigits } from '../../utils/partnerHub'
import { Field, PButton, PDialog } from './ui'

const TYPE_ICONS: Record<PayoutType, LucideIcon> = { wallet: Smartphone, instapay: Zap, bank: Landmark }


function Kv({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <div className="rounded-[var(--pp-r2,14px)] bg-[var(--pp-tint)] px-4 py-1.5">
      {rows.map(([label, value]) => <div key={label} className="pp-kv"><span className="pp-m">{label}</span><span>{value}</span></div>)}
    </div>
  )
}

/** Steps of one request: done, now, next. */
function Steps({ steps, at }: { steps: [string, string][]; at: number }) {
  return (
    <ol className="my-4 flex flex-col">
      {steps.map(([title, text], i) => {
        const done = i < at
        const now = i === at
        return (
          <li key={title} aria-current={now ? 'step' : undefined} className="relative flex gap-3 pb-3.5 last:pb-0">
            {i < steps.length - 1 ? <span className={cn('absolute start-3 top-7 bottom-0 w-0.5 -translate-x-1/2 rtl:translate-x-1/2', done ? 'bg-[var(--pp-brand)]' : 'bg-[var(--pp-edge)]')} style={{ insetInlineStart: 12 }} /> : null}
            <span className={cn('flex size-[26px] flex-none items-center justify-center rounded-full border-2 text-xs font-semibold', done || now ? 'border-[var(--pp-brand)] bg-[var(--pp-brand)] text-white' : 'border-[var(--pp-dash)] bg-[var(--pp-card)] text-[var(--pp-mute)]')}>
              {done ? <Check size={14} strokeWidth={3} aria-hidden /> : i + 1}
            </span>
            <span className="min-w-0"><span className={cn('block', now ? 'font-semibold' : 'font-medium', !done && !now && 'pp-m')}>{title}</span><span className="pp-m text-xs">{text}</span></span>
          </li>
        )
      })}
    </ol>
  )
}

export function RowDialog({ row, code, onClose, onChanged }: { row: MoneyRow; code: string; onClose: () => void; onChanged: () => void }) {
  const { t, i18n } = useTranslation('hub')
  const toast = useToast()
  const lang = i18n.language
  const [busy, setBusy] = useState(false)
  const heading = rowHeading(t, row, lang)
  const when = dayLabel(row.at, lang)

  async function cancel() {
    setBusy(true)
    try {
      await cancelWithdrawal(row._id)
      toast.success(t('pMoney.cancelled'))
      onChanged()
      onClose()
    } catch (error) {
      toast.error(dashError(t, error, lang))
      setBusy(false)
    }
  }

  async function receipt() {
    setBusy(true)
    try {
      await openMyReceipt(row._id)
    } catch (error) {
      toast.error(dashError(t, error, lang))
    } finally {
      setBusy(false)
    }
  }

  if (row.type === 'order') {
    const cancelled = row.state === 'cancelled'
    const done = row.deliveredAt ? 2 : 1
    const waits = row.state === 'holding' && row.releaseAt && row.review !== 'open'
    return (
      <PDialog title={heading} lead={t('pMoney.orderLead', { date: when, code })} onClose={onClose} footer={<PButton className="flex-1" onClick={onClose}>{t('pMoney.ok')}</PButton>}>
        <Kv rows={[
          [t('pMoney.base'), egp(t, row.base ?? 0)],
          [t('pMoney.yourRate'), <bdi key="r" dir="ltr">{(row.rate ?? 0) + row.boost}%</bdi>],
          [t('pMoney.yourCommission'), <span key="c" className={cn('text-lg', cancelled ? 'pp-m' : 'text-[var(--pp-ok)]')}>{egp(t, cancelled ? 0 : row.amount)}</span>],
        ]} />
        {row.review === 'open' && !cancelled ? <p className="pp-m mt-3">{t('pMoney.review.openLong')}</p> : null}
        {row.review === 'refused' ? (
          <p className="pp-m mt-3">{t('pMoney.review.refusedLong')}</p>
        ) : row.takenBack ? (
          <p className="pp-m mt-3">{t('pMoney.takenBack')}</p>
        ) : cancelled ? (
          <p className="pp-m mt-3">{t('pMoney.cancelledOrder')}</p>
        ) : (
          <Steps
            at={row.state === 'available' ? 3 : done}
            steps={[
              [t('pMoney.step.created'), when],
              [t('pMoney.step.delivered'), row.deliveredAt ? dayLabel(row.deliveredAt, lang) : t('pMoney.step.deliveredWait')],
              [t('pMoney.step.available'), row.state === 'available' ? t('pMoney.step.from', { date: dayLabel(row.availableAt ?? row.deliveredAt, lang) }) : waits ? t('pMoney.step.from', { date: dayLabel(row.releaseAt, lang) }) : t(row.review === 'open' ? 'pMoney.review.step' : 'pMoney.step.availableWait')],
            ]}
          />
        )}
        {row.customer ? <p className="pp-m pp-s">{t('pMoney.customer', { name: row.customer })}</p> : null}
      </PDialog>
    )
  }

  if (row.type === 'withdrawal') {
    const order = ['requested', 'approved', 'paid'] as const
    const rejected = row.state === 'rejected'
    const cancelled = row.state === 'cancelled'
    const at = rejected || cancelled ? 0 : order.indexOf(row.state as (typeof order)[number]) + (row.state === 'paid' ? 1 : 0)
    return (
      <PDialog
        title={heading}
        lead={row.method ? `${t(`pMoney.method.${row.method.type}`)} •••• ${row.method.last4}` : undefined}
        onClose={onClose}
        footer={
          <>
            <PButton className="flex-1" onClick={onClose}>{t('pMoney.ok')}</PButton>
            {row.hasReceipt ? <PButton kind="l" icon={FileText} loading={busy} onClick={() => void receipt()}>{t('pMoney.receipt')}</PButton> : null}
            {row.canCancel ? <PButton kind="l" loading={busy} onClick={() => void cancel()}>{t('pMoney.cancelRequest')}</PButton> : null}
          </>
        }
      >
        <Kv rows={[
          [t('pMoney.amount'), egp(t, Math.abs(row.amount))],
          [t('pMoney.requestedOn'), when],
          ...(row.state === 'paid' && row.paidAt ? [[t('pMoney.paidOn'), dayLabel(row.paidAt, lang)] as [string, ReactNode]] : row.dueAt && !rejected ? [[t('pMoney.dueBy'), dayLabel(row.dueAt, lang)] as [string, ReactNode]] : []),
          ...(row.reference ? [[t('pMoney.reference'), <bdi key="ref" dir="ltr">{row.reference}</bdi>] as [string, ReactNode]] : []),
        ]} />
        {cancelled ? (
          <p className="pp-m mt-3">{t('pMoney.cancelledByYou')}</p>
        ) : rejected ? (
          <p className="pp-alert mt-3">{t('pMoney.rejectedText')}{row.note ? ` ${row.note}` : ''}</p>
        ) : (
          <Steps at={at} steps={[[t('pMoney.wd.requested'), when], [t('pMoney.wd.approved'), t('pMoney.wd.approvedText')], [t('pMoney.wd.paid'), row.reference ? t('pMoney.wd.paidRef', { ref: row.reference }) : t('pMoney.wd.paidText')]]} />
        )}
      </PDialog>
    )
  }

  // challenge, campaign, bonus, deduction, reversal
  return (
    <PDialog title={heading} lead={when} onClose={onClose} footer={<PButton className="flex-1" onClick={onClose}>{t('pMoney.ok')}</PButton>}>
      <Kv rows={[
        [t('pMoney.amount'), <span key="a" className={row.amount >= 0 ? 'text-[var(--pp-ok)]' : ''}>{t('money', { amount: `\u2066${row.amount >= 0 ? '+' : '−'}${num(Math.abs(row.amount))}\u2069` })}</span>],
        ...(row.type === 'reversal' && row.of ? [[t('pMoney.st.of'), t(`pMoney.st.type.${row.of}`)] as [string, ReactNode]] : []),
        ...(row.type === 'reversal' && row.orderRef ? [[t('pMoney.cols.order'), <bdi key="o" dir="ltr">{row.orderRef}</bdi>] as [string, ReactNode]] : []),
        ...(row.note && row.type !== 'reversal' ? [[t('pMoney.note'), row.note] as [string, ReactNode]] : []),
        ...(row.challenge ? [[t('pMoney.challenge'), isArabic(lang) ? row.challenge.nameAr : row.challenge.nameEn] as [string, ReactNode]] : []),
      ]} />
    </PDialog>
  )
}

const TYPES: PayoutType[] = ['wallet', 'instapay', 'bank']

/** Adds a way to get paid. It works 24 hours after, the first thing the dialog says. */
export function MethodDialog({ onClose, onAdded }: { onClose: () => void; onAdded: (method: PayoutMethod) => void }) {
  const { t, i18n } = useTranslation('hub')
  const toast = useToast()
  const [type, setType] = useState<PayoutType>('wallet')
  const [account, setAccount] = useState('')
  const [holder, setHolder] = useState('')
  const [bank, setBank] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')

  async function submit(event: FormEvent) {
    event.preventDefault()
    const next: Record<string, string> = {}
    if (type === 'wallet' ? !isEgyptMobile(account) : account.trim().length < 4) next.account = t(type === 'wallet' ? 'pMoney.addMethod.walletBad' : 'pMoney.addMethod.accountBad')
    if (type === 'bank' && !bank.trim()) next.bank = t('pMoney.addMethod.bankBad')
    if (type === 'bank' && !holder.trim()) next.holder = t('pMoney.addMethod.holderBad')
    setErrors(next)
    setProblem('')
    if (Object.keys(next).length) return
    setBusy(true)
    try {
      const saved = (await addPayoutMethod({
        type,
        account: type === 'wallet' ? mobileDigits(account) : account.trim(),
        ...(holder.trim() ? { holderName: holder.trim() } : {}),
        ...(type === 'bank' ? { bankName: bank.trim() } : {}),
      })).data!
      toast.success(t('pMoney.addMethod.done'))
      onAdded(saved)
    } catch (error) {
      setProblem(dashError(t, error, i18n.language))
      setBusy(false)
    }
  }

  return (
    <PDialog title={t('pMoney.addMethod.title')} lead={t('pMoney.addMethod.lead')} onClose={onClose}>
      <form onSubmit={(e) => void submit(e)} noValidate className="flex flex-col gap-3.5">
        <div className="flex flex-col gap-2" role="group" aria-label={t('pMoney.addMethod.title')}>
          {TYPES.map((x) => {
            const Icon = TYPE_ICONS[x]
            return (
              <button key={x} type="button" className="pp-opt" aria-pressed={type === x} onClick={() => { setType(x); setErrors({}) }}>
                <Icon size={18} strokeWidth={1.7} aria-hidden /><span className="flex-1">{t(`pMoney.method.${x}`)}</span>
                {type === x ? <Check size={18} strokeWidth={2.4} aria-hidden className="text-[var(--pp-brand)]" /> : null}
              </button>
            )
          })}
        </div>
        {type === 'bank' ? <Field label={t('pMoney.addMethod.bank')} value={bank} onChange={(e) => setBank(e.target.value)} error={errors.bank} maxLength={100} /> : null}
        <Field
          label={t(type === 'wallet' ? 'pMoney.addMethod.wallet' : type === 'instapay' ? 'pMoney.addMethod.instapay' : 'pMoney.addMethod.iban')}
          value={account}
          onChange={(e) => setAccount(e.target.value)}
          error={errors.account}
          ltr
          inputMode={type === 'wallet' ? 'numeric' : undefined}
          autoComplete="off"
        />
        <Field label={t('pMoney.addMethod.holder')} value={holder} onChange={(e) => setHolder(e.target.value)} error={errors.holder} maxLength={100} />
        <p className="pp-m pp-s">{t('pMoney.addMethod.check')}</p>
        {problem ? <p role="alert" className="pp-alert">{problem}</p> : null}
        <div className="flex gap-2">
          <PButton type="submit" className="flex-1" loading={busy}>{t('pMoney.addMethod.save')}</PButton>
          <PButton kind="l" onClick={onClose}>{t('pMoney.cancel')}</PButton>
        </div>
      </form>
    </PDialog>
  )
}

export function WithdrawDialog({ data, onClose, onDone, onAddMethod }: { data: MoneyPayload; onClose: () => void; onDone: () => void; onAddMethod: () => void }) {
  const { t, i18n } = useTranslation('hub')
  const toast = useToast()
  const lang = i18n.language
  const { available } = data.balance
  const methods = data.payoutMethods
  const now = useNow()
  const firstUsable = [...methods].reverse().find((m) => !isWaiting(m, now))
  const [amount, setAmount] = useState(String(available))
  const [methodId, setMethodId] = useState((firstUsable ?? methods.at(-1))?._id ?? '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const value = Number(amount.replace(/,/g, ''))
  const picked = methods.find((m) => m._id === methodId)
  const waiting = picked && isWaiting(picked, now)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!Number.isFinite(value) || value <= 0) return setError(t('pErr.amountBad'))
    if (value < data.minWithdrawal) return setError(t('pErr.BELOW_MINIMUM', { min: num(data.minWithdrawal) }))
    if (value > available) return setError(t('pErr.ABOVE_BALANCE', { available: num(available) }))
    if (!picked) return setError(t('pErr.NO_METHOD'))
    if (waiting) return setError(t('pErr.METHOD_NEW', { date: `${dayLabel(picked.usableAt, lang)} ${timeOfDay(picked.usableAt, lang)}` }))
    setError('')
    setBusy(true)
    try {
      await withdrawMoney(value, picked._id)
      toast.success(t('pMoney.requested'))
      onDone()
      onClose()
    } catch (e) {
      setError(dashError(t, e, lang))
      setBusy(false)
    }
  }

  return (
    <PDialog
      title={t('pMoney.wdTitle')}
      lead={t('pMoney.wdLead', { available: egp(t, available), min: egp(t, data.minWithdrawal) })}
      onClose={onClose}
      footer={
        <>
          <PButton type="submit" form="wd-form" className="flex-1" loading={busy}>{t('pMoney.withdrawBtn')}</PButton>
          <PButton kind="l" onClick={onClose}>{t('pMoney.cancel')}</PButton>
        </>
      }
    >
      <form id="wd-form" onSubmit={(e) => void submit(e)} noValidate>
        <label className="pp-f" htmlFor="wd-amount">{t('pMoney.amountLabel')}
          <input
            id="wd-amount" className="pp-in !min-h-[60px] !text-[26px] !font-semibold" inputMode="numeric" value={amount} autoFocus
            onChange={(e) => { setAmount(e.target.value.replace(/[^\d.]/g, '')); setError('') }} aria-invalid={error ? true : undefined} aria-describedby="wd-error"
          />
        </label>
        <div id="wd-error" role="alert" className="pp-err mt-1.5 min-h-[22px] text-sm">{error}</div>
        <div className="mt-0.5 mb-4 flex gap-1.5">
          {[data.minWithdrawal, 1000].filter((x, i, a) => x <= available && a.indexOf(x) === i).map((x) => (
            <button key={x} type="button" className="pp-chip" onClick={() => { setAmount(String(x)); setError('') }}>{num(x)}</button>
          ))}
          <button type="button" className="pp-chip" onClick={() => { setAmount(String(available)); setError('') }}>{t('pMoney.all')}</button>
        </div>
        {methods.length ? (
          <fieldset className="flex flex-col gap-2">
            <legend className="pp-s mb-2 font-semibold">{t('pMoney.toWhere')}</legend>
            {methods.map((m) => {
              const wait = isWaiting(m, now)
              const Icon = TYPE_ICONS[m.type]
              return (
                <button key={m._id} type="button" className="pp-opt" aria-pressed={methodId === m._id} onClick={() => { setMethodId(m._id); setError('') }}>
                  <Icon size={18} strokeWidth={1.7} aria-hidden />
                  <span className="min-w-0 flex-1"><span className="block">{methodLabel(t, m)} <bdi dir="ltr" className="font-semibold">•••• {last4(m.account)}</bdi></span>
                    {wait ? <span className="pp-m text-xs">{t('pMoney.worksFrom', { date: `${dayLabel(m.usableAt, lang)} ${timeOfDay(m.usableAt, lang)}` })}</span> : null}
                  </span>
                  {methodId === m._id ? <Check size={18} strokeWidth={2.4} aria-hidden className="text-[var(--pp-brand)]" /> : null}
                </button>
              )
            })}
            <PButton kind="g" size="sm" className="self-start" onClick={onAddMethod}>{t('pMoney.addAnother')}</PButton>
          </fieldset>
        ) : null}
        <p className="pp-m pp-s mt-3">{t('pMoney.wdNote', { days: data.payoutDays })}</p>
      </form>
    </PDialog>
  )
}
