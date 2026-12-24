// Cases waiting for the team: what looks odd, how serious it is, and the decision about the order's commission.
import { Check, CircleX, Loader2, MapPin, PackageX, Phone, Repeat, ShieldCheck, Undo2, Wallet, Zap, type LucideIcon } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { decideRiskCase, listRiskCases } from '../../../../api/partners'
import { useToast } from '../../../../context/ToastContext'
import { refreshRiskBadge } from '../../../../hooks/useAdminNavBadges'
import { useAdminPermissions } from '../../../../hooks/useAdminPermissions'
import { cn } from '../../../../lib/cn'
import type { RiskCase, RiskSignal } from '../../../../types/partner'
import { AdminButton } from '../../ui/AdminButton'
import { AdminField } from '../../ui/AdminField'
import { adminInputClass } from '../../ui/adminInputStyles'
import { Dialog } from '../../ui/Dialog'
import { EmptyState } from '../../ui/EmptyState'
import { GlassCard } from '../../ui/GlassCard'
import { errMsg, useApi, useDateFmt, useMoneyFmt, useNumFmt, usePT } from './hooks'
import { ErrorBlock, LoadingBlock, PartnerLink, Pill, SectionCard, Segmented, StatusBadge } from './kit'

type Decision = 'released' | 'refused'
const RESULT_TONE = { open: 'warn', released: 'ok', refused: 'danger', moot: 'neutral' } as const

const REASON_ICON: Record<RiskSignal['rule'], LucideIcon> = { phone: Phone, phoneUsed: Phone, wallet: Wallet, address: MapPin, repeat: Repeat, burst: Zap, cancelRate: CircleX, refuseRate: PackageX, returnRate: Undo2 }

/** How serious it is: the ring fills with the score. */
function Score({ score, level }: { score: number; level: RiskCase['level'] }) {
  const { t } = usePT()
  const high = level === 'high'
  return (
    <span role="img" aria-label={`${t(`risk.level.${level}`)}، ${t('risk.score', { score })}`} title={t('risk.score', { score })} className="relative flex size-12 shrink-0 items-center justify-center">
      <svg viewBox="0 0 48 48" className={cn('absolute inset-0 -rotate-90', high ? 'text-support-error' : 'text-support-warning')} fill="none" stroke="currentColor" strokeWidth={4} aria-hidden>
        <circle cx={24} cy={24} r={21} className="opacity-20" />
        <circle cx={24} cy={24} r={21} pathLength={100} strokeDasharray={`${score} 100`} />
      </svg>
      <b className="text-sm tabular-nums text-primary-text" aria-hidden>{score}</b>
    </span>
  )
}

function CaseRow({ row, showPartner, canDecide, onDecide }: { row: RiskCase; showPartner: boolean; canDecide: boolean; onDecide: (row: RiskCase, decision: Decision) => void }) {
  const { t } = usePT()
  const money = useMoneyFmt()
  const date = useDateFmt()
  const o = row.order
  const open = row.status === 'open'
  return (
    <li className="grid grid-cols-[3rem_minmax(0,1fr)] gap-x-4 gap-y-3 px-4 py-4 sm:px-5 lg:grid-cols-[3rem_minmax(0,1fr)_8rem_13.5rem] lg:items-center">
      <Score score={row.score} level={row.level} />
      <div className="flex min-w-0 flex-col gap-1.5">
        <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-sm text-primary-text">
          {showPartner && row.partner && <PartnerLink id={row.partner._id} name={row.partner.name} className="font-semibold" />}
          {row.other && <><span className="text-primary-text/70">{t('risk.and')}</span><PartnerLink id={row.other._id} name={row.other.name} className="font-semibold" /></>}
          <span className="text-xs text-primary-text/70">{o && <><bdi dir="ltr" className="pa-mono">{o.ref}</bdi> · </>}<bdi>{date(o?.createdAt ?? row.createdAt, true)}</bdi></span>
        </p>
        <ul className="flex flex-col gap-1 text-sm text-primary-text">
          {row.signals.map((signal) => {
            const Icon = REASON_ICON[signal.rule]
            return (
              <li key={signal.rule} className="flex items-start gap-2">
                <Icon size={15} className="mt-1 shrink-0 text-primary-text/70" aria-hidden />
                <span className="min-w-0">{t(`risk.${row.other ? 'pair' : 'signal'}.${signal.rule}`, { ...signal }) as string}</span>
              </li>
            )
          })}
        </ul>
        {o && <p className="text-xs text-primary-text/70">{t('risk.customer')}: <bdi>{o.customer}</bdi>{o.phone ? <> · <bdi dir="ltr" className="tabular-nums">{o.phone}</bdi></> : null}</p>}
        {!open && (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-primary-text/70">
            <StatusBadge tone={RESULT_TONE[row.status]}>{t(`risk.status.${row.status}`)}</StatusBadge>
            {row.decidedBy && <bdi>{row.decidedBy.name}</bdi>}
            {row.decidedAt && <bdi>{date(row.decidedAt, true)}</bdi>}
            {row.note && <bdi>{row.note}</bdi>}
          </p>
        )}
      </div>
      <div className="max-lg:col-start-2">
        {o && (
          <>
            {row.commission !== undefined && <p className="flex items-baseline gap-1.5 text-xs text-primary-text/70">{t('risk.commission')}<b className="text-base font-bold tabular-nums text-primary-text">{money(row.commission)}</b></p>}
            <p className="text-xs tabular-nums text-primary-text/70">{t('risk.sales')} {money(o.sales)}</p>
          </>
        )}
      </div>
      <div className="flex flex-wrap gap-2 max-lg:col-start-2 lg:justify-end">
        {canDecide && open && (
          <>
            <AdminButton size="sm" variant="secondary" onClick={() => onDecide(row, 'released')}><Check size={14} className="text-support-success" aria-hidden />{t(o ? 'risk.ok' : 'risk.done')}</AdminButton>
            {o && <AdminButton size="sm" variant="danger" onClick={() => onDecide(row, 'refused')}>{t('risk.refuse')}</AdminButton>}
          </>
        )}
        {canDecide && o && (row.status === 'released' || row.status === 'refused') && (
          <AdminButton size="sm" variant="ghost" onClick={() => onDecide(row, row.status === 'refused' ? 'released' : 'refused')}>{t('risk.change')}</AdminButton>
        )}
      </div>
    </li>
  )
}

function Group({ title, hint, count, children }: { title?: string; hint?: string; count?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5">
      {title && (
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-primary-text">{title}<Pill>{count}</Pill></h2>
          <p className="mt-0.5 text-sm text-primary-text/70">{hint}</p>
        </div>
      )}
      <GlassCard strong padding="none"><ul className="divide-y divide-primary-text/[0.07]">{children}</ul></GlassCard>
    </section>
  )
}

function DecideDialog({ target, onClose, onDone }: { target: { row: RiskCase; decision: Decision } | null; onClose: () => void; onDone: () => void }) {
  const { t } = usePT()
  const toast = useToast()
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => setNote(''), [target])
  const refuse = target?.decision === 'refused'
  const kind = refuse ? 'refuse' : target?.row.order ? 'release' : 'reviewed'

  async function go() {
    if (!target) return
    setBusy(true)
    try {
      await decideRiskCase(target.row._id, target.decision, note.trim())
      toast.success(t('risk.saved'))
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
      open={Boolean(target)}
      onClose={onClose}
      title={t(`risk.${kind}`)}
      description={t(`risk.${kind}Help`)}
      footer={
        <>
          <AdminButton variant="secondary" onClick={onClose}>{t('common.cancel')}</AdminButton>
          <AdminButton variant={refuse ? 'danger' : 'primary'} disabled={busy || (refuse && note.trim().length < 2)} onClick={() => void go()}>
            {busy && <Loader2 size={14} className="animate-spin" aria-hidden />}
            {t(`risk.${kind}`)}
          </AdminButton>
        </>
      }
    >
      <AdminField label={t(refuse ? 'risk.reason' : 'risk.note')} help={t('risk.noteHelp')}>
        {({ id }) => <textarea id={id} className={cn(adminInputClass, 'h-24 resize-none py-2.5 leading-6')} value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} />}
      </AdminField>
    </Dialog>
  )
}

/** `partner`: only the cases of one partner (their page). */
export function RiskCases({ partner, onChanged }: { partner?: string; onChanged?: () => void }) {
  const { t } = usePT()
  const num = useNumFmt()
  const { can } = useAdminPermissions()
  const [status, setStatus] = useState<'open' | 'closed'>('open')
  const [page, setPage] = useState(1)
  const [target, setTarget] = useState<{ row: RiskCase; decision: Decision } | null>(null)
  const { data, loading, error, reload } = useApi((signal) => listRiskCases({ status, partner, page }, { signal }), [status, partner, page])
  useEffect(() => {
    if (data && page > data.pages) setPage(data.pages)
  }, [data, page])

  function done() {
    refreshRiskBadge()
    reload()
    onChanged?.()
  }

  const row = (item: RiskCase) => (
    <CaseRow key={item._id} row={item} showPartner={!partner || item.partner?._id !== partner} canDecide={can('partnerPayouts', 'update')} onDecide={(r, decision) => setTarget({ row: r, decision })} />
  )
  const held = data?.list.filter((item) => item.held) ?? []
  const rest = data?.list.filter((item) => !item.held) ?? []

  return (
    <div className="flex flex-col gap-5">
      <div>
        <Segmented<'open' | 'closed'>
          label={t('risk.filter')} value={status} onChange={(value) => { setStatus(value); setPage(1) }}
          options={[{ value: 'open', label: <>{t('risk.open')}{data && data.open.count > 0 ? <span className="ms-1.5 tabular-nums">{num(data.open.count)}</span> : null}</> }, { value: 'closed', label: t('risk.closed') }]}
        />
      </div>
      {error && !data ? (
        <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>
      ) : !data ? (
        <LoadingBlock />
      ) : data.list.length === 0 ? (
        <EmptyState icon={<ShieldCheck size={28} />} title={t(status === 'open' ? 'risk.none' : 'risk.noneClosed')} description={status === 'open' ? t('risk.listHint') : undefined} />
      ) : (
        <div className={cn('flex flex-col gap-6', loading && 'opacity-70')}>
          {status === 'closed' ? (
            <Group>{data.list.map(row)}</Group>
          ) : (
            <>
              {held.length > 0 && <Group title={t('risk.heldTitle')} hint={t('risk.heldHint')} count={num(data.open.held)}>{held.map(row)}</Group>}
              {rest.length > 0 && <Group title={t('risk.infoTitle')} hint={t('risk.infoHint')} count={num(data.open.count - data.open.held)}>{rest.map(row)}</Group>}
            </>
          )}
        </div>
      )}
      {data && data.pages > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm">
          <AdminButton size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('risk.prev')}</AdminButton>
          <span className="tabular-nums text-primary-text/70">{num(page)} / {num(data.pages)}</span>
          <AdminButton size="sm" variant="secondary" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>{t('risk.next')}</AdminButton>
        </div>
      )}
      <DecideDialog target={target} onClose={() => setTarget(null)} onDone={done} />
    </div>
  )
}
