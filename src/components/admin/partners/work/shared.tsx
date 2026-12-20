// Shared pieces for the admin phase-4 pages (campaigns, PR batches, stock).
import { Loader2, Search, X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { getPartnerDirectory } from '../../../../api/partnerAdmin'
import { inviteToBatch, inviteToCampaign, searchStoreProducts } from '../../../../api/partnerWork.admin'
import { useToast } from '../../../../context/ToastContext'
import { ADMIN_PARTNER_PR_STOCK_PATH } from '../../../../config/routes'
import { cn } from '../../../../lib/cn'
import type { BatchStatus, CampaignCard, CampaignStatus, InviteResult, ProductRef, SendResultsData } from '../../../../types/partnerWorkAdmin'
import { AdminButton } from '../../ui/AdminButton'
import { AdminField } from '../../ui/AdminField'
import { adminInputClass } from '../../ui/adminInputStyles'
import { Dialog } from '../../ui/Dialog'
import { Pill } from '../hub/kit'
import { usePT } from '../hub/hooks'
import { textArea, useWork, type PickedPartner } from './helpers'

const CAMPAIGN_TONE: Record<CampaignStatus, 'success' | 'warning' | 'neutral' | 'accent' | 'danger'> = {
  draft: 'neutral',
  open: 'success',
  closed: 'warning',
  running: 'accent',
  done: 'neutral',
  cancelled: 'danger',
}
export function CampaignStatePill({ status }: { status: CampaignStatus }) {
  const { t } = usePT()
  return <Pill tone={CAMPAIGN_TONE[status]}>{t(`work.campaignState.${status}`)}</Pill>
}

const BATCH_TONE: Record<BatchStatus, 'success' | 'warning' | 'neutral' | 'accent'> = { draft: 'neutral', open: 'success', closed: 'warning', sent: 'accent', done: 'neutral' }
export function BatchStatePill({ status }: { status: BatchStatus }) {
  const { t } = usePT()
  return <Pill tone={BATCH_TONE[status]}>{t(`work.batchState.${status}`)}</Pill>
}

/** Row of "label · value" facts used for the dates strip. */
export function DatesStrip({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-2xl border border-primary-text/10 bg-primary-text/[0.025] p-4 sm:grid-cols-3 lg:grid-cols-5">
      {items.map((i) => (
        <div key={i.label} className="min-w-0">
          <dt className="text-xs text-primary-text/50">{i.label}</dt>
          <dd className="mt-0.5 text-sm font-medium text-primary-text">{i.value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** The coloured band that tells the admin where a campaign/batch stands. */
export function StateStrip({
  tone,
  title,
  text,
  actions,
}: {
  tone: 'success' | 'warning' | 'accent' | 'neutral'
  title: string
  text: ReactNode
  actions?: ReactNode
}) {
  const cls = {
    success: 'border-support-success/30 bg-support-success/[0.07]',
    warning: 'border-support-warning/35 bg-support-warning/[0.08]',
    accent: 'border-accent/30 bg-accent/[0.07]',
    neutral: 'border-primary-text/10 bg-primary-text/[0.04]',
  }[tone]
  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3.5', cls)} role="status">
      <div className="min-w-0">
        <p className="text-sm font-bold text-primary-text">{title}</p>
        <p className="mt-0.5 text-sm text-primary-text/70">{text}</p>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

/** "Are you sure" dialog with a body and two buttons. */
export function ConfirmDialog({
  open,
  title,
  lines,
  confirmLabel,
  cancelLabel,
  danger,
  busy,
  onConfirm,
  onClose,
}: {
  open: boolean
  title: string
  lines: string[]
  confirmLabel: string
  cancelLabel: string
  danger?: boolean
  busy?: boolean
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      title={title}
      footer={
        <>
          <AdminButton variant="secondary" onClick={onClose}>{cancelLabel}</AdminButton>
          <AdminButton variant={danger ? 'danger' : 'primary'} loading={busy} onClick={onConfirm}>{confirmLabel}</AdminButton>
        </>
      }
    >
      <div className="flex flex-col gap-1.5 text-sm text-primary-text/75">
        {lines.map((l) => (
          <p key={l}>{l}</p>
        ))}
      </div>
    </Dialog>
  )
}

/** Search the store's products and pick one (shows the free PR units). */
export function ProductPicker({ onPick, exclude = [], disabled }: { onPick: (p: ProductRef) => void; exclude?: string[]; disabled?: boolean }) {
  const { t, pick } = useWork()
  const [q, setQ] = useState('')
  const [rows, setRows] = useState<ProductRef[]>([])
  const [loading, setLoading] = useState(false)
  useEffect(() => {
    const c = new AbortController()
    const id = window.setTimeout(() => {
      setLoading(true)
      searchStoreProducts(q.trim(), { signal: c.signal })
        .then((r) => !c.signal.aborted && setRows(r.data ?? []))
        .catch(() => !c.signal.aborted && setRows([]))
        .finally(() => !c.signal.aborted && setLoading(false))
    }, 250)
    return () => {
      window.clearTimeout(id)
      c.abort()
    }
  }, [q])
  const list = rows.filter((r) => !exclude.includes(r._id)).slice(0, 8)
  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <Search size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-primary-text/40" aria-hidden />
        <input
          className={cn(adminInputClass, 'ps-9')}
          value={q}
          disabled={disabled}
          placeholder={t('work.product.search')}
          aria-label={t('work.product.search')}
          onChange={(e) => setQ(e.target.value)}
        />
        {loading && <Loader2 size={14} className="absolute end-3 top-1/2 -translate-y-1/2 animate-spin text-primary-text/40" aria-hidden />}
      </div>
      {list.length > 0 ? (
        <ul className="max-h-48 overflow-y-auto rounded-xl border border-primary-text/10" role="listbox" aria-label={t('work.product.results')}>
          {list.map((p) => (
            <li key={p._id}>
              <button
                type="button"
                className="flex w-full items-center justify-between gap-3 px-3 py-2 text-start text-sm hover:bg-primary-text/[0.05] focus-visible:bg-primary-text/[0.05] focus-visible:outline-none"
                onClick={() => {
                  onPick(p)
                  setQ('')
                }}
              >
                <span className="min-w-0 truncate text-primary-text">{pick(p.nameAr, p.nameEn)}</span>
                <span className="shrink-0 text-xs text-primary-text/55">{t('work.product.prLeft', { n: p.prLeft ?? 0 })}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        !loading && <p className="text-xs text-primary-text/50">{t('work.product.none')}</p>
      )}
    </div>
  )
}

/** Search active partners and collect them (or just one when `single`). */
export function PartnerPicker({
  value,
  onChange,
  max,
  single,
  search,
}: {
  value: PickedPartner[]
  onChange: (v: PickedPartner[]) => void
  /** Other search (the content team has no `partners` permission). */
  search?: (q: string) => Promise<PickedPartner[]>
  max?: number
  single?: boolean
}) {
  const { t } = useWork()
  const [q, setQ] = useState('')
  const [found, setFound] = useState<PickedPartner[]>([])
  useEffect(() => {
    if (!q.trim()) {
      setFound([])
      return
    }
    const id = window.setTimeout(() => {
      const run = search
        ? search(q)
        : getPartnerDirectory({ status: 'active', q, sort: 'name', page: 1, limit: 6 }).then((r) => (r.data?.rows ?? []).map((x) => ({ _id: x._id, name: x.name, code: x.code })))
      run.then(setFound).catch(() => setFound([]))
    }, 300)
    return () => window.clearTimeout(id)
  }, [q, search])
  const full = !single && max !== undefined && value.length >= max
  return (
    <div className="flex flex-col gap-2">
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((p) => (
            <span key={p._id} className="inline-flex items-center gap-1 rounded-full bg-accent/10 py-1 ps-3 pe-1.5 text-sm text-accent">
              {p.name}
              <button type="button" aria-label={t('common.remove')} className="rounded-full p-0.5 hover:bg-accent/15" onClick={() => onChange(value.filter((x) => x._id !== p._id))}>
                <X size={13} aria-hidden />
              </button>
            </span>
          ))}
        </div>
      )}
      {!(single && value.length > 0) && (
        <>
          <div className="relative">
            <Search size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-primary-text/40" aria-hidden />
            <input
              className={cn(adminInputClass, 'ps-9')}
              value={q}
              disabled={full}
              placeholder={t('work.partner.search')}
              aria-label={t('work.partner.search')}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          {found.length > 0 && (
            <ul className="rounded-xl border border-primary-text/10">
              {found
                .filter((f) => !value.some((v) => v._id === f._id))
                .map((f) => (
                  <li key={f._id}>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between gap-3 px-3 py-2 text-start text-sm hover:bg-primary-text/[0.05] focus-visible:outline-none"
                      onClick={() => {
                        onChange(single ? [f] : [...value, f])
                        setQ('')
                        setFound([])
                      }}
                    >
                      <span className="text-primary-text">{f.name}</span>
                      <span className="text-xs text-primary-text/50" dir="ltr">{f.code}</span>
                    </button>
                  </li>
                ))}
            </ul>
          )}
        </>
      )}
      {max !== undefined && !single && <p className="text-xs text-primary-text/50">{t('work.partner.count', { n: value.length, max })}</p>}
    </div>
  )
}

/** A small "not enough PR stock" note with a link to the stock page. */
export function StockWarn({ children }: { children: ReactNode }) {
  const { t } = useWork()
  return (
    <p className="rounded-lg bg-support-warning/10 px-3 py-2 text-xs text-support-warning">
      {children}{' '}
      <Link to={ADMIN_PARTNER_PR_STOCK_PATH} className="font-medium underline underline-offset-2">
        {t('work.stock.link')}
      </Link>
    </p>
  )
}

/** Invite partners to a campaign or a batch. */
export function InviteDialog({
  open,
  kind,
  id,
  batchProducts,
  onClose,
  onDone,
}: {
  open: boolean
  kind: 'campaign' | 'batch'
  id: string
  batchProducts?: ProductRef[]
  onClose: () => void
  onDone: () => void
}) {
  const { t, err, pick } = useWork()
  const toast = useToast()
  const [partners, setPartners] = useState<PickedPartner[]>([])
  const [message, setMessage] = useState('')
  const [until, setUntil] = useState('')
  const [prods, setProds] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [tried, setTried] = useState(false)
  const [result, setResult] = useState<InviteResult | null>(null)

  useEffect(() => {
    if (!open) return
    setPartners([])
    setMessage('')
    setUntil('')
    setProds([])
    setTried(false)
    setResult(null)
  }, [open])

  const errors = {
    partners: partners.length === 0 ? t('work.invite.errPartners') : undefined,
    until: !until ? t('work.invite.errUntil') : undefined,
  }
  async function send() {
    setTried(true)
    if (errors.partners || errors.until) return
    if (new Date(until).getTime() <= Date.now()) {
      toast.error(t('common.failed'), t('work.invite.errUntil'))
      return
    }
    setBusy(true)
    try {
      const body = { partners: partners.map((p) => p._id), message: message.trim(), reservedUntil: new Date(until).toISOString(), ...(kind === 'batch' && prods.length ? { products: prods } : {}) }
      const r = await (kind === 'campaign' ? inviteToCampaign(id, body) : inviteToBatch(id, body))
      setResult(r.data ?? { invited: 0, skipped: [] })
      toast.success(t('work.invite.sent', { n: r.data?.invited ?? 0 }))
      onDone()
    } catch (e) {
      toast.error(t('common.failed'), err(e))
    } finally {
      setBusy(false)
    }
  }
  const skippedName = (s: InviteResult['skipped'][number]) => {
    const p = partners.find((x) => x._id === (typeof s.partner === 'string' ? s.partner : s.partner._id))
    return p?.name ?? (typeof s.partner === 'string' ? s.partner : s.partner.name ?? '')
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title={t(kind === 'campaign' ? 'work.invite.titleCampaign' : 'work.invite.titleBatch')}
      description={t('work.invite.help')}
      footer={
        result ? (
          <AdminButton onClick={onClose}>{t('common.close')}</AdminButton>
        ) : (
          <>
            <AdminButton variant="secondary" onClick={onClose}>{t('common.cancel')}</AdminButton>
            <AdminButton loading={busy} onClick={() => void send()}>{t('work.invite.send')}</AdminButton>
          </>
        )
      }
    >
      {result ? (
        <div className="flex flex-col gap-3 text-sm">
          <p className="font-medium text-primary-text">{t('work.invite.sent', { n: result.invited })}</p>
          {result.skipped.length > 0 && (
            <div>
              <p className="text-primary-text/60">{t('work.invite.skipped')}</p>
              <ul className="mt-1 list-disc ps-5 text-primary-text/75">
                {result.skipped.map((s, i) => (
                  <li key={i}>
                    {skippedName(s)}: {t(`work.invite.skip.${s.reason}`, { defaultValue: s.reason })}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <AdminField label={t('work.invite.partners')} error={tried ? errors.partners : undefined}>
            {() => <PartnerPicker value={partners} onChange={setPartners} max={50} />}
          </AdminField>
          <AdminField label={t('work.invite.message')} help={t('work.invite.messageHelp')}>
            {({ id: fid }) => <textarea id={fid} className={textArea} maxLength={300} value={message} onChange={(e) => setMessage(e.target.value)} />}
          </AdminField>
          <AdminField label={t('work.invite.until')} help={t('work.invite.untilHelp')} error={tried ? errors.until : undefined}>
            {({ id: fid }) => <input id={fid} type="datetime-local" dir="ltr" className={adminInputClass} value={until} onChange={(e) => setUntil(e.target.value)} />}
          </AdminField>
          {kind === 'batch' && batchProducts && batchProducts.length > 0 && (
            <fieldset className="flex flex-col gap-1.5">
              <legend className="text-sm font-medium text-primary-text">{t('work.invite.products')}</legend>
              <p className="text-xs text-primary-text/55">{t('work.invite.productsHelp')}</p>
              <div className="flex flex-wrap gap-2">
                {batchProducts.map((p) => {
                  const on = prods.includes(p._id)
                  return (
                    <label key={p._id} className={cn('inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm', on ? 'border-accent/60 bg-accent/10 text-accent' : 'border-primary-text/10 text-primary-text/70')}>
                      <input type="checkbox" className="accent-[var(--color-accent)]" checked={on} onChange={() => setProds(on ? prods.filter((x) => x !== p._id) : [...prods, p._id])} />
                      {pick(p.nameAr, p.nameEn)}
                    </label>
                  )
                })}
              </div>
            </fieldset>
          )}
        </div>
      )}
    </Dialog>
  )
}

/** Dry-run the results first, then send them for real. */
export function SendResultsDialog({
  open,
  kind,
  send,
  onClose,
  onDone,
}: {
  open: boolean
  kind: 'campaign' | 'batch'
  send: (dryRun: boolean) => Promise<{ data?: SendResultsData }>
  onClose: () => void
  onDone: () => void
}) {
  const { t, err, num } = useWork()
  const toast = useToast()
  const [data, setData] = useState<SendResultsData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const sendRef = useRef(send)
  useEffect(() => {
    sendRef.current = send
  })

  useEffect(() => {
    if (!open) return
    let live = true
    setData(null)
    setError(null)
    setLoading(true)
    sendRef
      .current(true)
      .then((r) => live && setData(r.data ?? null))
      .catch((e) => live && setError(err(e)))
      .finally(() => live && setLoading(false))
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  async function confirm() {
    setBusy(true)
    try {
      await send(false)
      toast.success(t('work.results.done'))
      onDone()
      onClose()
    } catch (e) {
      toast.error(t('common.failed'), err(e))
    } finally {
      setBusy(false)
    }
  }

  const rows: [string, number | undefined][] =
    kind === 'campaign'
      ? [
          ['accepted', data?.accepted],
          ['declined', data?.declined],
          ['orders', data?.orders],
          ['waitingAddress', data?.waitingAddress],
        ]
      : [
          ['accepted', data?.accepted],
          ['next', data?.next],
          ['declined', data?.declined],
          ['orders', data?.orders],
          ['waitingAddress', data?.waitingAddress],
        ]

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="md"
      title={t('work.results.title')}
      description={t(kind === 'campaign' ? 'work.results.helpCampaign' : 'work.results.helpBatch')}
      footer={
        <>
          <AdminButton variant="secondary" onClick={onClose}>{t('common.cancel')}</AdminButton>
          <AdminButton loading={busy} disabled={!data || loading} onClick={() => void confirm()}>{t('work.results.sendNow')}</AdminButton>
        </>
      }
    >
      {loading && <div className="flex justify-center py-8 text-primary-text/50" role="status"><Loader2 className="animate-spin" size={20} aria-hidden /></div>}
      {error && <p className="rounded-lg bg-support-error/10 px-3 py-2 text-sm text-support-error" role="alert">{error}</p>}
      {data && (
        <div className="flex flex-col gap-3">
          <dl className="grid grid-cols-2 gap-3">
            {rows.map(([k, v]) => (
              <div key={k} className="rounded-xl border border-primary-text/10 px-3 py-2.5">
                <dt className="text-xs text-primary-text/55">{t(`work.results.${k}`)}</dt>
                <dd className="text-lg font-bold tabular-nums text-primary-text">{num(v ?? 0)}</dd>
              </div>
            ))}
          </dl>
          {kind === 'batch' && data.movedTo ? <p className="text-sm text-primary-text/70">{t('work.results.movedTo', { n: data.movedTo })}</p> : null}
          <p className="text-xs text-primary-text/55">{t('work.results.note')}</p>
        </div>
      )}
    </Dialog>
  )
}

/** The card the partner sees, drawn the way the admin tokens allow. */
export function PartnerCardPreview({ card, className }: { card: CampaignCard; className?: string }) {
  const { t, pick, money, date } = useWork()
  const chip = card.state === 'open' ? t('work.preview.open') : card.state === 'closed' ? t('work.preview.closed') : t('work.preview.running')
  const cash = card.reward?.cash
  const bundle = card.reward?.bundle ?? []
  return (
    <div className={cn('flex flex-col gap-3 rounded-2xl border border-primary-text/10 bg-card p-4', className)}>
      {card.coverImage ? <img src={card.coverImage} alt="" className="h-28 w-full rounded-xl object-cover" /> : null}
      <div className="flex flex-wrap items-center gap-2">
        <Pill tone={card.state === 'closed' ? 'warning' : 'success'}>{chip}</Pill>
        {card.daysLeft != null && card.state === 'open' && <span className="text-xs text-primary-text/55">{t('work.preview.daysLeft', { n: card.daysLeft })}</span>}
      </div>
      <div>
        <p className="text-base font-bold text-primary-text">{pick(card.titleAr, card.titleEn) || t('work.preview.noTitle')}</p>
        {(card.descAr || card.descEn) && <p className="mt-1 text-sm leading-6 text-primary-text/70">{pick(card.descAr, card.descEn)}</p>}
      </div>
      {card.boost ? (
        <p className="text-sm text-primary-text">{t('work.preview.boost', { n: card.boost.extraRate })} · {card.boost.products.map((p) => p.name).join('، ')}</p>
      ) : (
        <ul className="flex flex-col gap-1 text-sm text-primary-text/80">
          {cash ? <li>{t('work.preview.cash', { v: money(cash) })}</li> : null}
          {bundle.map((b) => (
            <li key={b.name}>{b.qty > 1 ? `${b.qty} × ` : ''}{b.name}</li>
          ))}
          {card.reward?.productChoice ? <li>{t('work.preview.productChoice', { n: card.reward.productChoice })}</li> : null}
        </ul>
      )}
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-primary-text/55">
        {card.places ? <span>{t('work.preview.places', { n: card.places })}</span> : null}
        {card.applyUntil ? <span>{t('work.preview.until', { d: date(card.applyUntil) })}</span> : null}
        {card.resultAt ? <span>{t('work.preview.result', { d: date(card.resultAt) })}</span> : null}
      </div>
      <span className="inline-flex h-9 items-center justify-center rounded-xl bg-accent text-sm font-medium text-on-emphasis">{t(card.type === 'batch' ? 'work.preview.ctaBatch' : card.kind === 'boost' ? 'work.preview.ctaBoost' : 'work.preview.cta')}</span>
    </div>
  )
}

/** "4/5" coloured by how much was delivered on time; "—" when the partner has no finished task yet. */
export function CommitmentText({ value }: { value?: { done: number; total: number } | null }) {
  if (!value || !value.total) return <span className="text-primary-text/40">—</span>
  const ratio = value.done / value.total
  return (
    <span dir="ltr" className={cn('font-semibold', ratio >= 0.8 ? 'text-support-success' : ratio >= 0.5 ? 'text-support-warning' : 'text-support-error')}>
      {value.done}/{value.total}
    </span>
  )
}
