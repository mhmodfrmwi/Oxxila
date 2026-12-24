// Cases waiting for the team: what looks odd, how serious it is, and the decision about the order's commission.
import { Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'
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
import { errMsg, useApi, useDateFmt, useMoneyFmt, useNumFmt, usePT } from './hooks'
import { ErrorBlock, LoadingBlock, PartnerLink, SectionCard, Segmented, StatusBadge } from './kit'

type Decision = 'released' | 'refused'
const RESULT_TONE = { open: 'warn', released: 'ok', refused: 'danger', moot: 'neutral' } as const

function Reason({ signal, pair }: { signal: RiskSignal; pair: boolean }) {
  const { t } = usePT()
  return <li>{t(`risk.${pair ? 'pair' : 'signal'}.${signal.rule}`, { ...signal })}</li>
}

function CaseCard({ row, showPartner, canDecide, onDecide }: { row: RiskCase; showPartner: boolean; canDecide: boolean; onDecide: (row: RiskCase, decision: Decision) => void }) {
  const { t } = usePT()
  const money = useMoneyFmt()
  const date = useDateFmt()
  const o = row.order
  const open = row.status === 'open'
  return (
    <li className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 lg:flex-row lg:items-start lg:justify-between">
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone={row.level === 'high' ? 'danger' : 'warn'}>{t(`risk.level.${row.level}`)}</StatusBadge>
          <span className="text-xs tabular-nums text-primary-text/70">{t('risk.score', { score: row.score })}</span>
          {open ? row.held && <StatusBadge tone="info">{t('risk.held')}</StatusBadge> : <StatusBadge tone={RESULT_TONE[row.status]}>{t(`risk.status.${row.status}`)}</StatusBadge>}
        </div>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-primary-text">
          {showPartner && row.partner && <PartnerLink id={row.partner._id} name={row.partner.name} />}
          {row.other && <><span className="text-primary-text/60">{t('risk.and')}</span><PartnerLink id={row.other._id} name={row.other.name} /></>}
          {o && <span dir="ltr" className="font-mono font-semibold">{o.ref}</span>}
          <span className="text-xs text-primary-text/70">{date(o?.createdAt ?? row.createdAt, true)}</span>
        </p>
        <ul className="list-disc space-y-1 ps-5 text-sm text-primary-text/80 marker:text-primary-text/40">
          {row.signals.map((signal) => <Reason key={signal.rule} signal={signal} pair={Boolean(row.other)} />)}
        </ul>
        {o && (
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-primary-text/70">
            <span>{t('risk.customer')}: {o.customer}{o.phone ? <> · <bdi dir="ltr">{o.phone}</bdi></> : null}</span>
            <span>{t('risk.sales')}: {money(o.sales)}</span>
            {row.commission !== undefined && <span>{t('risk.commission')}: <b className="text-primary-text">{money(row.commission)}</b></span>}
          </p>
        )}
        {!open && (row.decidedBy || row.note) && (
          <p className="flex flex-wrap gap-x-3 text-xs text-primary-text/70">
            {row.decidedBy && <bdi>{row.decidedBy.name}</bdi>}
            {row.decidedAt && <bdi>{date(row.decidedAt, true)}</bdi>}
            {row.note && <bdi>{row.note}</bdi>}
          </p>
        )}
      </div>
      {canDecide && row.status !== 'moot' && (
        <div className="flex shrink-0 flex-wrap gap-2">
          {row.status !== 'released' && <AdminButton size="sm" variant={open ? 'primary' : 'secondary'} onClick={() => onDecide(row, 'released')}>{t(o ? 'risk.release' : 'risk.reviewed')}</AdminButton>}
          {o && row.status !== 'refused' && <AdminButton size="sm" variant="danger" onClick={() => onDecide(row, 'refused')}>{t('risk.refuse')}</AdminButton>}
        </div>
      )}
    </li>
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

  return (
    <>
      <SectionCard
        title={t('risk.listTitle')}
        subtitle={data && data.open.count > 0 ? t('risk.summary', { count: data.open.count, held: num(data.open.held) }) : t('risk.listHint')}
        actions={<Segmented<'open' | 'closed'> label={t('risk.filter')} value={status} onChange={(value) => { setStatus(value); setPage(1) }} options={[{ value: 'open', label: t('risk.open') }, { value: 'closed', label: t('risk.closed') }]} />}
      >
        {error && !data ? (
          <ErrorBlock onRetry={reload} />
        ) : !data ? (
          <LoadingBlock />
        ) : data.list.length === 0 ? (
          <EmptyState title={t(status === 'open' ? 'risk.none' : 'risk.noneClosed')} />
        ) : (
          <ul className={cn('divide-y divide-primary-text/[0.07]', loading && 'opacity-70')}>
            {data.list.map((row) => (
              <CaseCard key={row._id} row={row} showPartner={!partner || row.partner?._id !== partner} canDecide={can('partnerPayouts', 'update')} onDecide={(r, decision) => setTarget({ row: r, decision })} />
            ))}
          </ul>
        )}
        {data && data.pages > 1 && (
          <div className="flex items-center justify-center gap-3 border-t border-primary-text/10 pt-3 text-sm">
            <AdminButton size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('risk.prev')}</AdminButton>
            <span className="tabular-nums text-primary-text/70">{num(page)} / {num(data.pages)}</span>
            <AdminButton size="sm" variant="secondary" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>{t('risk.next')}</AdminButton>
          </div>
        )}
      </SectionCard>
      {/* Outside the card: its blur would keep a fixed dialog inside it. */}
      <DecideDialog target={target} onClose={() => setTarget(null)} onDone={done} />
    </>
  )
}
