// Suspend, adjust-balance and "see as the partner" dialogs for the partner page.
import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { adjustPartner, getPartnerPreview, suspendPartner } from '../../../../api/partnerAdmin'
import { useToast } from '../../../../context/ToastContext'
import { cn } from '../../../../lib/cn'
import type { PartnerPreview } from '../../../../types/partnerAdmin'
import { AdminButton } from '../../ui/AdminButton'
import { AdminField } from '../../ui/AdminField'
import { adminInputClass } from '../../ui/adminInputStyles'
import { Dialog } from '../../ui/Dialog'
import { Pill, Segmented } from './kit'
import { errMsg, tierLabel, useDateFmt, useMoneyFmt, usePT } from './hooks'
import { useEffect } from 'react'

const textareaClass = cn(adminInputClass, 'h-24 resize-none py-2.5 leading-6')

export function SuspendDialog({
  open,
  onClose,
  partnerId,
  name,
  onDone,
}: {
  open: boolean
  onClose: () => void
  partnerId: string
  name: string
  onDone: () => void
}) {
  const { t } = usePT()
  const toast = useToast()
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  async function go() {
    setBusy(true)
    try {
      await suspendPartner(partnerId, reason.trim())
      toast.success(t('partner.suspended'))
      setReason('')
      onDone()
      onClose()
    } catch (e) {
      toast.error(t('common.failed'), errMsg(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('partner.suspendTitle', { name })}
      description={t('partner.suspendHelp')}
      footer={
        <>
          <AdminButton variant="secondary" onClick={onClose}>{t('common.cancel')}</AdminButton>
          <AdminButton variant="danger" disabled={busy || reason.trim().length < 2} onClick={() => void go()}>
            {busy && <Loader2 size={14} className="animate-spin" aria-hidden />}
            {t('partner.suspendConfirm')}
          </AdminButton>
        </>
      }
    >
      <AdminField label={t('partner.suspendReason')} help={t('partner.suspendReasonHelp')}>
        {({ id }) => <textarea id={id} className={textareaClass} value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} />}
      </AdminField>
    </Dialog>
  )
}

export function AdjustDialog({
  open,
  onClose,
  partnerId,
  name,
  available,
  onDone,
}: {
  open: boolean
  onClose: () => void
  partnerId: string
  name: string
  available: number
  onDone: () => void
}) {
  const { t } = usePT()
  const toast = useToast()
  const money = useMoneyFmt()
  const [kind, setKind] = useState<'add' | 'deduct'>('add')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  // One key per movement: pressing twice, or trying again after a lost reply, records it once.
  const [requestKey, setRequestKey] = useState(() => crypto.randomUUID())
  const value = Number(amount)
  const valid = value > 0 && note.trim().length >= 2
  async function go() {
    setBusy(true)
    try {
      await adjustPartner(partnerId, kind === 'add' ? value : -value, note.trim(), requestKey)
      setRequestKey(crypto.randomUUID())
      toast.success(t('partner.adjusted'))
      setAmount('')
      setNote('')
      onDone()
      onClose()
    } catch (e) {
      toast.error(t('common.failed'), errMsg(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('partner.adjustTitle', { name })}
      description={t('partner.adjustHelp', { available: money(available) })}
      footer={
        <>
          <AdminButton variant="secondary" onClick={onClose}>{t('common.cancel')}</AdminButton>
          <AdminButton variant={kind === 'deduct' ? 'danger' : 'primary'} disabled={busy || !valid} onClick={() => void go()}>
            {busy && <Loader2 size={14} className="animate-spin" aria-hidden />}
            {kind === 'add' ? t('partner.adjustAddConfirm', { amount: value > 0 ? money(value) : '' }) : t('partner.adjustDeductConfirm', { amount: value > 0 ? money(value) : '' })}
          </AdminButton>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Segmented
          value={kind}
          onChange={setKind}
          label={t('partner.adjustKind')}
          options={[
            { value: 'add', label: t('partner.adjustAdd') },
            { value: 'deduct', label: t('partner.adjustDeduct') },
          ]}
        />
        <AdminField label={t('partner.adjustAmount')}>
          {({ id }) => (
            <input id={id} type="number" min={0} inputMode="decimal" dir="ltr" className={cn(adminInputClass, 'tabular-nums')} value={amount} onChange={(e) => setAmount(e.target.value)} />
          )}
        </AdminField>
        <AdminField label={t('partner.adjustNote')} help={t('partner.adjustNoteHelp')}>
          {({ id }) => <textarea id={id} className={textareaClass} value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} />}
        </AdminField>
      </div>
    </Dialog>
  )
}

type PreviewPage = 'home' | 'money' | 'levels' | 'account'
type Obj = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any

/** Read-only look at what the partner sees (needs payouts read: it shows money). */
export function PreviewDialog({ open, onClose, partnerId, name }: { open: boolean; onClose: () => void; partnerId: string; name: string }) {
  const { t, i18n } = usePT()
  const money = useMoneyFmt()
  const date = useDateFmt()
  const [page, setPage] = useState<PreviewPage>('home')
  const [data, setData] = useState<PartnerPreview | null>(null)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!open) return
    let live = true
    setLoading(true)
    setFailed(false)
    getPartnerPreview(partnerId, page)
      .then((r) => live && setData(r.data ?? null))
      .catch(() => live && setFailed(true))
      .finally(() => live && setLoading(false))
    return () => {
      live = false
    }
  }, [open, partnerId, page])

  const d: Obj = (data?.data ?? {}) as Obj
  const kv = (label: string, value: React.ReactNode, key?: string) => (
    <div key={key ?? label} className="flex items-baseline justify-between gap-3 border-b border-primary-text/10 py-2 text-sm last:border-0">
      <span className="text-primary-text/60">{label}</span>
      <span className="font-semibold tabular-nums text-primary-text">{value}</span>
    </div>
  )
  const bal: Obj = d.balance ?? {}

  return (
    <Dialog open={open} onClose={onClose} size="lg" title={t('preview.title', { name })} description={t('preview.help')}>
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            value={page}
            onChange={setPage}
            label={t('preview.page')}
            options={(['home', 'money', 'levels', 'account'] as const).map((p) => ({ value: p, label: t(`preview.pages.${p}`) }))}
          />
          <Pill tone="warning">{t('preview.readOnly')}</Pill>
          {data?.tabs && (
            <span className="text-xs text-primary-text/70">
              {t('preview.tabs')}: {Object.entries(data.tabs).filter(([, on]) => on).map(([k]) => t(`tabs.${k}`, { defaultValue: k })).join('، ') || '—'}
            </span>
          )}
        </div>
        <div className={cn('min-h-48 rounded-2xl border border-primary-text/10 bg-primary-text/[0.03] p-4', loading && 'opacity-60')}>
          {failed ? (
            <p className="text-sm text-support-error">{t('common.loadFailed')}</p>
          ) : !data ? (
            <Loader2 className="mx-auto my-10 animate-spin text-primary-text/40" aria-hidden />
          ) : page === 'home' ? (
            <>
              {d.state === 'suspended' && <p className="mb-2 rounded-lg bg-support-error/10 px-3 py-2 text-sm text-support-error">{t('preview.suspended', { reason: d.suspension?.reason ?? '' })}</p>}
              {kv(t('preview.available'), money(bal.available ?? 0))}
              {kv(t('preview.onTheWay'), money(bal.onTheWay ?? 0))}
              {kv(t('preview.holding'), money(bal.holding ?? 0))}
              {kv(t('preview.rate'), `${d.rate?.total ?? 0}%`)}
              {kv(t('preview.monthSales'), money(d.month?.sales ?? 0))}
              {kv(t('preview.level'), tierLabel(d.level?.current, i18n.language))}
              <h4 className="mb-1 mt-4 text-xs font-semibold text-primary-text/70">{t('preview.recent')}</h4>
              {(d.recentOrders ?? []).length === 0 ? <p className="text-sm text-primary-text/70">—</p> : (d.recentOrders as Obj[]).map((o) => kv(`${o.orderRef} · ${date(o.createdAt)}`, money(o.commission ?? 0), String(o._id)))}
            </>
          ) : page === 'money' ? (
            <>
              {kv(t('preview.available'), money(bal.available ?? 0))}
              {kv(t('preview.onTheWay'), money(bal.onTheWay ?? 0))}
              {kv(t('preview.holding'), money(bal.holding ?? 0))}
              {kv(t('preview.inWithdrawal'), money(bal.inWithdrawal ?? 0))}
              {kv(t('preview.withdrawn'), money(bal.withdrawn ?? 0))}
              {kv(t('preview.canWithdraw'), d.canWithdraw ? t('common.yes') : t('preview.shortBy', { amount: money(d.shortBy ?? 0) }))}
              <h4 className="mb-1 mt-4 text-xs font-semibold text-primary-text/70">{t('preview.rows')}</h4>
              {((d.rows ?? []) as Obj[]).slice(0, 8).map((r) => kv(`${t(`ledger.${r.type}`, { defaultValue: r.type })} · ${date(r.at)}`, money(r.amount ?? 0), String(r._id)))}
            </>
          ) : page === 'levels' ? (
            <>
              {!d.enabled ? <p className="text-sm text-primary-text/60">{t('preview.levelsOff')}</p> : (
                <>
                  {kv(t('preview.level'), tierLabel(d.current, i18n.language))}
                  {kv(t('preview.monthSales'), money(d.monthSales ?? 0))}
                  {d.next && kv(t('preview.next', { name: tierLabel(d.next, i18n.language) }), t('preview.missing', { amount: money(d.next.missing ?? 0) }))}
                  {kv(t('preview.daysLeft'), String(d.daysLeft ?? 0))}
                  {d.keptUntil && kv(t('preview.keptUntil'), date(d.keptUntil))}
                </>
              )}
            </>
          ) : (
            <>
              {kv(t('preview.name'), d.name ?? '')}
              {kv(t('preview.email'), <span dir="ltr">{d.email}</span>)}
              {kv(t('preview.phone'), <span dir="ltr">{d.phone || '—'}</span>)}
              {kv(t('preview.code'), <span dir="ltr">{d.code}</span>)}
              {kv(t('preview.methods'), String((d.payoutMethods ?? []).length))}
            </>
          )}
        </div>
      </div>
    </Dialog>
  )
}
