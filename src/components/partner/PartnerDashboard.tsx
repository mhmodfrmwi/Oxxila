// src/components/partner/PartnerDashboard.tsx
//
// The certified partner's tab: badge + balance, challenges, how their code performs, who used it
// (masked names), payout methods they manage themselves, withdrawals and the money ledger.
import {
  ArrowDownToLine,
  BadgeCheck,
  Check,
  Copy,
  Flame,
  Gift,
  Landmark,
  Loader2,
  MessageCircle,
  Plus,
  ShieldCheck,
  Smartphone,
  Trash2,
  Wallet,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { addPayoutMethod, cancelWithdrawal, getMyPartner, removePayoutMethod, requestWithdrawal } from '../../api/partners'
import { ACCOUNT_REWARDS_PATH } from '../../config/routes'
import { useToast } from '../../context/ToastContext'
import { ApiError } from '../../lib/api'
import { cn } from '../../lib/cn'
import { isAbortError } from '../../lib/isAbortError'
import type {
  CommissionStatus,
  LedgerRow,
  MyPartner,
  PayoutMethod,
  PayoutType,
  WithdrawalStatus,
} from '../../types/partner'
import { formatMoney } from '../../utils/formatProductPrice'
import { ProductFormDialog } from '../product/ProductFormDialog'
import { Button } from '../ui/Button'
import { focusRingClasses } from '../ui/interactionStyles'
import { PartnerChallenges } from './PartnerChallenges'

const METHOD_ICON: Record<PayoutType, LucideIcon> = { wallet: Smartphone, instapay: Zap, bank: Landmark }

const STATUS_CLASS: Record<CommissionStatus | WithdrawalStatus, string> = {
  pending: 'bg-support-warning/12 text-support-warning',
  holding: 'bg-support-info/12 text-support-info',
  available: 'bg-support-success/12 text-support-success',
  reversed: 'bg-primary-text/[0.06] text-secondary-text line-through',
  approved: 'bg-support-info/12 text-support-info',
  paid: 'bg-support-success/12 text-support-success',
  rejected: 'bg-support-error/10 text-support-error',
}

const fieldClass = cn(
  'h-11 w-full rounded-xl border border-border-subtle bg-input px-3 text-sm text-primary-text',
  'placeholder:text-secondary-text/60 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25',
)

function Pill({ status }: { status: CommissionStatus | WithdrawalStatus }) {
  const { t } = useTranslation('partner')
  return (
    <span className={cn('inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold', STATUS_CLASS[status])}>
      {t(`status.${status}`)}
    </span>
  )
}

function Card({ title, icon: Icon, action, children, className, id }: {
  title: string
  icon?: LucideIcon
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
  id?: string
}) {
  return (
    <section id={id} className={cn('scroll-mt-24 rounded-[22px] border border-border-subtle bg-card p-4 sm:p-5', className)}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-bold text-primary-text">
          {Icon && <Icon size={18} aria-hidden className="text-accent" />}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  )
}

function maskAccount(account: string) {
  return account.length <= 4 ? account : `•••• ${account.slice(-4)}`
}

/** `preview`: sample data from the admin's preview window (no fetching). */
export function PartnerDashboard({ name, preview }: { name: string; preview?: MyPartner }) {
  const { t, i18n } = useTranslation('partner')
  const locale = i18n.language
  const isAr = locale.startsWith('ar')
  const toast = useToast()
  const money = (v: number) => formatMoney(v, locale)
  const date = (v: string | null | undefined, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) =>
    v ? new Date(v).toLocaleDateString(locale, opts) : '—'

  const [fetched, setData] = useState<MyPartner | null>(null)
  const [fetching, setLoading] = useState(!preview)
  const data = preview ?? fetched
  const loading = !preview && fetching
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [methodOpen, setMethodOpen] = useState(false)
  const [withdrawOpen, setWithdrawOpen] = useState(false)
  const [now] = useState(() => Date.now())

  const load = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const response = await getMyPartner({ signal })
        setData(response.data ?? null)
        setError(null)
      } catch (err) {
        if (isAbortError(err)) return
        setError(err instanceof ApiError ? err.message : t('loadFailed'))
      } finally {
        if (!signal?.aborted) setLoading(false)
      }
    },
    [t],
  )

  useEffect(() => {
    if (preview) return
    const controller = new AbortController()
    void load(controller.signal)
    return () => controller.abort()
  }, [load, preview])

  const maxSeries = useMemo(() => Math.max(1, ...(data?.series ?? []).map((s) => s.amount)), [data?.series])

  if (loading) {
    return (
      <div className="grid gap-4" aria-busy>
        {[180, 320, 140].map((h) => (
          <div key={h} className="animate-pulse rounded-[22px] bg-card" style={{ height: h }} />
        ))}
      </div>
    )
  }
  if (error || !data) {
    return (
      <div className="rounded-[22px] border border-border-subtle bg-card p-6 text-center">
        <p className="text-sm text-support-error">{error ?? t('loadFailed')}</p>
        <Button className="mt-4" onClick={() => void load()}>
          {t('retry')}
        </Button>
      </div>
    )
  }
  if (!data.isPartner) {
    return (
      <div className="rounded-[22px] border border-border-subtle bg-card p-8 text-center">
        <BadgeCheck size={36} className="mx-auto text-accent" aria-hidden />
        <h1 className="mt-3 text-xl font-bold text-primary-text">{t('notPartner.title')}</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-secondary-text">{t('notPartner.body')}</p>
      </div>
    )
  }

  const balance = data.balance!
  const rate = data.rate!
  const methods = data.payoutMethods ?? []
  const openRequest = (data.withdrawals ?? []).find((w) => w.status === 'pending' || w.status === 'approved')
  const canWithdraw = balance.available >= (data.minWithdrawal ?? 0) && !openRequest
  const shareText = t('share.text', { code: data.code, link: data.link })

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(data!.link ?? data!.code ?? '')
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      toast.error(t('share.copyFailed'))
    }
  }

  async function deleteMethod(method: PayoutMethod) {
    if (!window.confirm(t('methods.confirmDelete'))) return
    try {
      await removePayoutMethod(method._id)
      toast.success(t('methods.deleted'))
      void load()
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t('genericError'))
    }
  }

  async function cancelRequest(id: string) {
    try {
      await cancelWithdrawal(id)
      toast.success(t('withdraw.cancelled'))
      void load()
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t('genericError'))
    }
  }

  const ledgerLabel = (row: LedgerRow) => {
    if (row.kind === 'order') return t('ledger.order', { rate: row.rate })
    if (row.kind === 'challenge') {
      const c = row.challenge
      return c ? t('ledger.challengeNamed', { name: isAr ? c.nameAr : c.nameEn }) : t('ledger.challenge')
    }
    return row.note || t(`ledger.${row.kind}`)
  }

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4">
      {/* Hero: badge, rate, code, balance */}
      <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#2e2b55] via-[#4b3fa8] to-[#7b65fb] p-5 text-white sm:p-7">
        <span aria-hidden className="pointer-events-none absolute -end-20 -top-24 size-72 rounded-full bg-white/10 blur-2xl" />
        <div className="relative grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold ring-1 ring-white/25">
              <BadgeCheck size={15} aria-hidden />
              {t('badge')}
            </span>
            <h1 className="mt-3 text-2xl font-bold sm:text-3xl">{t('hero.hello', { name: name.split(/\s+/)[0] })}</h1>
            <p className="mt-1.5 max-w-xl text-sm text-white/80">
              {rate.boost > 0
                ? t('hero.rateBoost', { total: rate.total, base: rate.base, boost: rate.boost, date: date(rate.boostUntil ? new Date(new Date(rate.boostUntil).getTime() - 1).toISOString() : null, { day: 'numeric', month: 'long' }) })
                : t('hero.rate', { rate: rate.total })}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-2xl bg-white px-3 py-2 text-[#2e2b55]">
                <span className="text-xs text-[#5d5a88]">{t('hero.yourCode')}</span>
                <b className="font-mono text-base tracking-wider" dir="ltr">
                  {data.code}
                </b>
              </span>
              <button
                type="button"
                onClick={() => void copyCode()}
                className={cn('inline-flex h-10 items-center gap-1.5 rounded-2xl bg-white/15 px-3 text-sm font-medium ring-1 ring-white/25 hover:bg-white/25', focusRingClasses)}
              >
                {copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
                {copied ? t('share.copied') : t('share.copyLink')}
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noreferrer"
                className={cn('inline-flex h-10 items-center gap-1.5 rounded-2xl bg-white/15 px-3 text-sm font-medium ring-1 ring-white/25 hover:bg-white/25', focusRingClasses)}
              >
                <MessageCircle size={16} aria-hidden />
                {t('share.whatsapp')}
              </a>
              <a
                href="#partner-challenges"
                className={cn('inline-flex h-10 items-center gap-1.5 rounded-2xl bg-[#ffb547] px-3 text-sm font-semibold text-[#3a2400] hover:brightness-105', focusRingClasses)}
              >
                <Flame size={16} aria-hidden />
                {t('hero.toChallenges')}
              </a>
            </div>
          </div>

          <div className="min-w-0 rounded-[22px] bg-card p-4 text-primary-text shadow-xl ring-1 ring-white/10 sm:min-w-[300px]">
            <p className="text-xs text-secondary-text">{t('balance.available')}</p>
            <p className="mt-0.5 text-3xl font-extrabold tabular-nums">{money(balance.available)}</p>
            <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl bg-input/70 px-2.5 py-2">
                <dt className="text-secondary-text">{t('balance.pending')}</dt>
                <dd className="font-bold tabular-nums">{money(balance.pending)}</dd>
              </div>
              <div className="rounded-xl bg-input/70 px-2.5 py-2">
                <dt className="text-secondary-text">{t('balance.holding', { days: data.holdDays })}</dt>
                <dd className="font-bold tabular-nums">{money(balance.holding)}</dd>
              </div>
            </dl>
            <Button className="mt-3 w-full" pill onClick={() => setWithdrawOpen(true)} disabled={!canWithdraw}>
              <ArrowDownToLine size={16} aria-hidden />
              {t('withdraw.cta')}
            </Button>
            <p className="mt-2 text-center text-[11px] text-secondary-text">
              {openRequest
                ? t('withdraw.openRequest', { amount: money(openRequest.amount) })
                : t('withdraw.minimum', { amount: money(data.minWithdrawal ?? 0) })}
            </p>
          </div>
        </div>
      </section>

      <PartnerChallenges
        challenges={data.challenges ?? []}
        earned={data.challengeEarnings ?? 0}
        wonThisMonth={data.challengesWonThisMonth ?? 0}
      />

      {/* KPIs + chart */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="grid grid-cols-2 gap-3">
          {[
            [t('kpi.monthOrders'), String(data.monthOrders ?? 0)],
            [t('kpi.monthCommission'), money(data.monthCommission ?? 0)],
            [t('kpi.customers'), String(data.customers ?? 0)],
            [t('kpi.earned'), money(balance.earned)],
          ].map(([label, value]) => (
            <div key={label} className="rounded-[20px] border border-border-subtle bg-card p-4">
              <p className="text-xs text-secondary-text">{label}</p>
              <p className="mt-1 text-xl font-extrabold tabular-nums text-primary-text">{value}</p>
            </div>
          ))}
        </div>
        <Card title={t('chart.title')}>
          {(data.series ?? []).every((s) => !s.amount) && (
            <p className="mb-2 text-xs text-secondary-text">{t('chart.empty')}</p>
          )}
          <div className="flex h-36 items-end gap-2" role="img" aria-label={t('chart.aria')}>
            {(data.series ?? []).map((s) => (
              <div key={s.month} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
                <span className="text-[10px] tabular-nums text-secondary-text">{s.amount ? Math.round(s.amount).toLocaleString('en-US') : ''}</span>
                <span className="relative flex w-full max-w-10 flex-1 items-end overflow-hidden rounded-t-lg bg-[color-mix(in_srgb,var(--accent)_10%,var(--card-background))]">
                  <span
                    className="block w-full rounded-t-lg bg-gradient-to-t from-[#7b65fb] to-[#a48cff] transition-[height] duration-700 motion-reduce:transition-none"
                    style={{ height: `${s.amount ? Math.max(4, (s.amount / maxSeries) * 100) : 0}%` }}
                  />
                </span>
                <span className="text-[11px] text-secondary-text">
                  {new Date(`${s.month}-01T12:00:00Z`).toLocaleDateString(locale, { month: 'short' })}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Who used the code */}
      <Card title={t('orders.title')} action={<span className="text-xs text-secondary-text">{t('orders.privacy')}</span>}>
        {(data.orders ?? []).length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border-subtle p-5 text-center text-sm text-secondary-text">{t('orders.empty')}</p>
        ) : (
          <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="text-start text-xs text-secondary-text">
                  <th className="pb-2 text-start font-medium">{t('orders.customer')}</th>
                  <th className="pb-2 text-start font-medium">{t('orders.date')}</th>
                  <th className="pb-2 text-start font-medium">{t('orders.value')}</th>
                  <th className="pb-2 text-start font-medium">{t('orders.rate')}</th>
                  <th className="pb-2 text-start font-medium">{t('orders.commission')}</th>
                  <th className="pb-2 text-start font-medium">{t('orders.status')}</th>
                </tr>
              </thead>
              <tbody>
                {(data.orders ?? []).map((o) => (
                  <tr key={o._id} className="border-t border-border-subtle">
                    <td className="py-2.5 font-medium text-primary-text">{o.customer}</td>
                    <td className="py-2.5 text-secondary-text">{date(o.createdAt)}</td>
                    <td className="py-2.5 tabular-nums">{money(o.base)}</td>
                    <td className="py-2.5 tabular-nums">
                      <span dir="ltr">{o.rate}%</span>
                      {o.boost > 0 && <span className="ms-1 text-[11px] font-semibold text-support-success">+{o.boost}</span>}
                    </td>
                    <td className="py-2.5 font-bold tabular-nums text-primary-text">{money(o.amount)}</td>
                    <td className="py-2.5">
                      <Pill status={o.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs text-secondary-text">{t('orders.lifecycle', { days: data.holdDays })}</p>
      </Card>

      {/* Points rewards live on the rewards page */}
      <Link
        to={ACCOUNT_REWARDS_PATH}
        className={cn('flex items-center gap-3 rounded-[22px] border border-border-subtle bg-card p-4 transition-colors hover:border-accent/40', focusRingClasses)}
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent/10 text-accent">
          <Gift size={20} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <b className="block text-primary-text">{t('points.title')}</b>
          <span className="text-sm text-secondary-text">{t('points.body')}</span>
        </span>
      </Link>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Payout methods */}
        <Card
          title={t('methods.title')}
          icon={Wallet}
          action={
            methods.length < 5 && (
              <button
                type="button"
                onClick={() => setMethodOpen(true)}
                className={cn('inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-semibold text-accent hover:bg-accent/10', focusRingClasses)}
              >
                <Plus size={16} aria-hidden />
                {t('methods.add')}
              </button>
            )
          }
        >
          {methods.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border-subtle p-5 text-center text-sm text-secondary-text">{t('methods.empty')}</p>
          ) : (
            <ul className="grid gap-2">
              {methods.map((m) => {
                const Icon = METHOD_ICON[m.type]
                const waiting = new Date(m.usableAt).getTime() > now
                return (
                  <li key={m._id} className="flex items-center gap-3 rounded-2xl border border-border-subtle p-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent">
                      <Icon size={18} aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <b className="block text-sm text-primary-text">
                        {t(`methods.type.${m.type}`)}
                        {m.bankName ? ` · ${m.bankName}` : m.provider ? ` · ${m.provider}` : ''}
                      </b>
                      <span className="block truncate text-xs text-secondary-text" dir="ltr">
                        {maskAccount(m.account)}
                        {m.holderName ? ` · ${m.holderName}` : ''}
                      </span>
                      {waiting && (
                        <span className="mt-0.5 block text-[11px] text-support-warning">
                          {t('methods.waiting', { time: new Date(m.usableAt).toLocaleString(locale, { hour: 'numeric', minute: '2-digit', day: 'numeric', month: 'short' }) })}
                        </span>
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => void deleteMethod(m)}
                      aria-label={t('methods.delete')}
                      className={cn('grid size-9 place-items-center rounded-xl text-secondary-text hover:bg-support-error/10 hover:text-support-error', focusRingClasses)}
                    >
                      <Trash2 size={16} aria-hidden />
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
          <p className="mt-3 flex items-start gap-1.5 text-xs text-secondary-text">
            <ShieldCheck size={14} aria-hidden className="mt-0.5 shrink-0 text-support-success" />
            {t('methods.security')}
          </p>
        </Card>

        {/* Withdrawals */}
        <Card title={t('withdraw.history')} icon={ArrowDownToLine}>
          {(data.withdrawals ?? []).length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border-subtle p-5 text-center text-sm text-secondary-text">{t('withdraw.none')}</p>
          ) : (
            <ul className="grid gap-2">
              {(data.withdrawals ?? []).map((w) => (
                <li key={w._id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-border-subtle p-3">
                  <b className="tabular-nums text-primary-text">{money(w.amount)}</b>
                  <span className="text-xs text-secondary-text">
                    {t(`methods.type.${w.method.type}`)} · <span dir="ltr">{maskAccount(w.method.account)}</span> · {date(w.createdAt)}
                  </span>
                  <span className="ms-auto">
                    <Pill status={w.status} />
                  </span>
                  {w.reference && (
                    <span className="w-full text-xs text-secondary-text">
                      {t('withdraw.reference')} <b dir="ltr" className="text-primary-text">{w.reference}</b>
                    </span>
                  )}
                  {w.status === 'rejected' && w.adminNote && <span className="w-full text-xs text-support-error">{w.adminNote}</span>}
                  {w.status === 'pending' && (
                    <button type="button" onClick={() => void cancelRequest(w._id)} className="text-xs text-secondary-text underline">
                      {t('withdraw.cancel')}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Money ledger */}
      <Card title={t('ledger.title')}>
        {(data.history ?? []).length === 0 ? (
          <p className="text-sm text-secondary-text">{t('ledger.empty')}</p>
        ) : (
          <ul className="divide-y divide-border-subtle">
            {(data.history ?? []).map((row) => (
              <li key={row._id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-sm">
                <span className="min-w-0 flex-1 text-primary-text">{ledgerLabel(row)}</span>
                <span className="text-xs text-secondary-text">{date(row.createdAt)}</span>
                <Pill status={row.status} />
                <b className={cn('w-24 text-end tabular-nums', row.amount < 0 ? 'text-support-error' : 'text-primary-text')} dir="ltr">
                  {row.amount > 0 ? '+' : ''}
                  {Math.round(row.amount * 100) / 100}
                </b>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <PayoutMethodDialog
        open={methodOpen}
        onClose={() => setMethodOpen(false)}
        onSaved={() => {
          setMethodOpen(false)
          void load()
        }}
      />
      <WithdrawDialog
        open={withdrawOpen}
        onClose={() => setWithdrawOpen(false)}
        available={balance.available}
        minimum={data.minWithdrawal ?? 0}
        methods={methods}
        onAddMethod={() => {
          setWithdrawOpen(false)
          setMethodOpen(true)
        }}
        onDone={() => {
          setWithdrawOpen(false)
          void load()
        }}
      />
    </div>
  )
}

function PayoutMethodDialog({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved: () => void }) {
  const { t } = useTranslation('partner')
  const toast = useToast()
  const [type, setType] = useState<PayoutType>('wallet')
  const [account, setAccount] = useState('')
  const [holderName, setHolderName] = useState('')
  const [bankName, setBankName] = useState('')
  const [provider, setProvider] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setType('wallet')
      setAccount('')
      setHolderName('')
      setBankName('')
      setProvider('')
      setError(null)
    }
  }, [open])

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await addPayoutMethod({ type, account: account.trim(), holderName: holderName.trim(), bankName: bankName.trim(), provider: provider.trim() })
      toast.success(t('methods.added'))
      onSaved()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('genericError'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <ProductFormDialog open={open} onClose={onClose} title={t('methods.addTitle')} description={t('methods.addBody')}>
      <form onSubmit={(e) => void submit(e)} className="grid gap-3">
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={t('methods.typeLabel')}>
          {(['wallet', 'instapay', 'bank'] as const).map((value) => {
            const Icon = METHOD_ICON[value]
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={type === value}
                onClick={() => setType(value)}
                className={cn(
                  'flex flex-col items-center gap-1 rounded-2xl border p-3 text-xs font-semibold',
                  type === value ? 'border-accent bg-accent/10 text-accent' : 'border-border-subtle text-secondary-text',
                  focusRingClasses,
                )}
              >
                <Icon size={20} aria-hidden />
                {t(`methods.type.${value}`)}
              </button>
            )
          })}
        </div>
        <label className="grid gap-1 text-sm font-medium text-primary-text">
          {t(`methods.account.${type}`)}
          <input
            className={fieldClass}
            dir="ltr"
            inputMode={type === 'bank' ? 'text' : 'tel'}
            value={account}
            onChange={(e) => setAccount(e.target.value)}
            placeholder={type === 'wallet' ? '01xxxxxxxxx' : type === 'instapay' ? 'name@instapay' : 'EG00 0000 …'}
            required
          />
        </label>
        {type === 'wallet' && (
          <label className="grid gap-1 text-sm font-medium text-primary-text">
            {t('methods.provider')}
            <input className={fieldClass} value={provider} onChange={(e) => setProvider(e.target.value)} placeholder={t('methods.providerHint')} />
          </label>
        )}
        {type === 'bank' && (
          <label className="grid gap-1 text-sm font-medium text-primary-text">
            {t('methods.bankName')}
            <input className={fieldClass} value={bankName} onChange={(e) => setBankName(e.target.value)} required />
          </label>
        )}
        <label className="grid gap-1 text-sm font-medium text-primary-text">
          {t('methods.holderName')}
          <input className={fieldClass} value={holderName} onChange={(e) => setHolderName(e.target.value)} required={type === 'bank'} />
        </label>
        {error && <p className="text-sm text-support-error">{error}</p>}
        <p className="text-xs text-secondary-text">{t('methods.waitNote')}</p>
        <Button type="submit" pill disabled={saving}>
          {saving && <Loader2 size={16} className="animate-spin" aria-hidden />}
          {t('methods.save')}
        </Button>
      </form>
    </ProductFormDialog>
  )
}

function WithdrawDialog({
  open,
  onClose,
  available,
  minimum,
  methods,
  onAddMethod,
  onDone,
}: {
  open: boolean
  onClose: () => void
  available: number
  minimum: number
  methods: PayoutMethod[]
  onAddMethod: () => void
  onDone: () => void
}) {
  const { t, i18n } = useTranslation('partner')
  const locale = i18n.language
  const toast = useToast()
  const [now] = useState(() => Date.now())
  const usable = methods.filter((m) => new Date(m.usableAt).getTime() <= now)
  const [amount, setAmount] = useState('')
  const [methodId, setMethodId] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setAmount(String(Math.floor(available)))
      setMethodId(usable[0]?._id ?? '')
      setError(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const value = Number(amount)
  const invalid = !value || value < minimum || value > available || !methodId

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (invalid) return
    setSaving(true)
    setError(null)
    try {
      await requestWithdrawal(value, methodId)
      toast.success(t('withdraw.sent'))
      onDone()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('genericError'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <ProductFormDialog
      open={open}
      onClose={onClose}
      title={t('withdraw.title')}
      description={t('withdraw.body', { amount: formatMoney(available, locale) })}
    >
      <form onSubmit={(e) => void submit(e)} className="grid gap-4">
        <label className="grid gap-1 text-sm font-medium text-primary-text">
          {t('withdraw.amount')}
          <input
            className={cn(fieldClass, 'text-lg font-bold')}
            type="number"
            inputMode="decimal"
            min={minimum}
            max={available}
            step="1"
            dir="ltr"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          <span className="text-xs font-normal text-secondary-text">
            {t('withdraw.range', { min: formatMoney(minimum, locale), max: formatMoney(available, locale) })}
          </span>
        </label>

        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm font-medium text-primary-text">{t('withdraw.method')}</legend>
          {methods.map((m) => {
            const Icon = METHOD_ICON[m.type]
            const waiting = new Date(m.usableAt).getTime() > now
            return (
              <label
                key={m._id}
                className={cn(
                  'flex cursor-pointer items-center gap-3 rounded-2xl border p-3',
                  methodId === m._id ? 'border-accent bg-accent/5' : 'border-border-subtle',
                  waiting && 'cursor-not-allowed opacity-55',
                )}
              >
                <input
                  type="radio"
                  name="withdraw-method"
                  className="accent-[#7b65fb]"
                  checked={methodId === m._id}
                  disabled={waiting}
                  onChange={() => setMethodId(m._id)}
                />
                <Icon size={18} aria-hidden className="text-accent" />
                <span className="min-w-0 flex-1 text-sm">
                  <b className="text-primary-text">{t(`methods.type.${m.type}`)}</b>{' '}
                  <span className="text-secondary-text" dir="ltr">
                    {maskAccount(m.account)}
                  </span>
                  {waiting && <span className="block text-[11px] text-support-warning">{t('methods.waitingShort')}</span>}
                </span>
              </label>
            )
          })}
          <button
            type="button"
            onClick={onAddMethod}
            className={cn('flex items-center justify-center gap-1.5 rounded-2xl border border-dashed border-border-subtle p-3 text-sm font-semibold text-accent hover:bg-accent/5', focusRingClasses)}
          >
            <Plus size={16} aria-hidden />
            {t('methods.addNew')}
          </button>
        </fieldset>

        {error && <p className="text-sm text-support-error">{error}</p>}
        <Button type="submit" pill disabled={saving || invalid}>
          {saving && <Loader2 size={16} className="animate-spin" aria-hidden />}
          {t('withdraw.submit', { amount: formatMoney(value || 0, locale) })}
        </Button>
        <p className="text-center text-xs text-secondary-text">{t('withdraw.after')}</p>
      </form>
    </ProductFormDialog>
  )
}
