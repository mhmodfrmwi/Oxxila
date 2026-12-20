// Dialogs on a campaign or PR batch page: inviting partners, sending results.
import { Loader2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { inviteToBatch, inviteToCampaign } from '../../../../api/partnerWork.admin'
import { useToast } from '../../../../context/ToastContext'
import { cn } from '../../../../lib/cn'
import type { InviteResult, ProductRef, SendResultsData } from '../../../../types/partnerWorkAdmin'
import { AdminButton } from '../../ui/AdminButton'
import { AdminField } from '../../ui/AdminField'
import { Dialog } from '../../ui/Dialog'
import { adminInputClass } from '../../ui/adminInputStyles'
import { textArea, useWork, type PickedPartner } from './helpers'
import { PartnerPicker } from './pickers'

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
