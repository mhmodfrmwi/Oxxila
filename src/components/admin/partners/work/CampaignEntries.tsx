// Applicants table of one campaign: decision toggles, orders, «خلص» on accepted content entries.
import { Check, Loader2, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { completeEntry, decideEntry, listCampaignEntries } from '../../../../api/partnerWork.admin'
import { useToast } from '../../../../context/ToastContext'
import { useAdminPermissions } from '../../../../hooks/useAdminPermissions'
import { cn } from '../../../../lib/cn'
import type { CampaignEntryRow, CampaignFull, CampaignStatus, Decision } from '../../../../types/partnerWorkAdmin'
import { AdminButton } from '../../ui/AdminButton'
import { AdminPagination } from '../../ui/AdminPagination'
import { adminInputClass } from '../../ui/adminInputStyles'
import { AdminInitialsAvatar } from '../../ui/AdminInitialsAvatar'
import { EmptyState } from '../../ui/EmptyState'
import { ErrorBlock, OwnPosts, PartnerLink, Pill, Segmented } from '../hub/kit'
import { tierLabel } from '../hub/hooks'
import { useWork } from './helpers'
import { CommitmentText } from './shared'

type Filter = 'all' | 'applied' | 'invited' | 'accepted'
type Sort = 'sales' | 'tier' | 'date' | 'active'

export function CampaignEntries({
  campaign,
  tick,
  onChanged,
}: {
  campaign: CampaignFull
  /** Bump to reload from outside (e.g. after sending the results). */
  tick: number
  onChanged: () => void
}) {
  const { t, num, money, lang, err } = useWork()
  const toast = useToast()
  const { can } = useAdminPermissions()
  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState<Sort>('sales')
  const [page, setPage] = useState(1)
  const [rows, setRows] = useState<CampaignEntryRow[] | null>(null)
  const [pages, setPages] = useState(1)
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [local, setLocal] = useState(0)

  const choosing = campaign.status === 'open' || campaign.status === 'closed'
  const canUpdate = can('partners', 'update')
  const canPayoutUpdate = can('partnerPayouts', 'update')

  const load = useCallback(
    (signal?: AbortSignal) => {
      setError(false)
      listCampaignEntries(campaign._id, { status: filter === 'all' ? undefined : filter, sort, page }, { signal })
        .then((r) => {
          if (signal?.aborted) return
          setRows(r.data?.rows ?? [])
          setPages(Math.max(r.data?.pagination?.numberOfPages ?? 1, 1))
        })
        .catch((e) => {
          if (!signal?.aborted && !(e instanceof DOMException)) setError(true)
        })
    },
    [campaign._id, filter, sort, page],
  )
  useEffect(() => {
    const c = new AbortController()
    load(c.signal)
    return () => c.abort()
  }, [load, tick, local])

  function patch(row: CampaignEntryRow, next: Partial<CampaignEntryRow>) {
    setRows((rs) => rs?.map((x) => (x._id === row._id ? { ...x, ...next } : x)) ?? rs)
  }

  async function decide(row: CampaignEntryRow, d: Decision, reason?: string) {
    setBusy(row._id)
    try {
      const r = await decideEntry(campaign._id, row._id, { decision: d, ...(d === 'declined' && reason !== undefined ? { reason } : {}) })
      patch(row, { decision: r.data?.decision ?? d, reason: r.data?.reason ?? (d === 'declined' ? reason : null) })
      onChanged()
    } catch (e) {
      toast.error(t('common.failed'), err(e))
    } finally {
      setBusy(null)
    }
  }

  async function complete(row: CampaignEntryRow) {
    setBusy(row._id)
    try {
      await completeEntry(campaign._id, row._id)
      toast.success(t('work.entries.completed'))
      setLocal((n) => n + 1)
      onChanged()
    } catch (e) {
      toast.error(t('common.failed'), err(e))
    } finally {
      setBusy(null)
    }
  }

  const decidable = (r: CampaignEntryRow) => choosing && r.status === 'applied' && canUpdate
  /** What to do with this partner, or where they stand. */
  const outcome = (r: CampaignEntryRow, wide = false) =>
    decidable(r) ? (
      <DecisionButtons row={r} busy={busy === r._id} wide={wide} onDecide={(d, reason) => void decide(r, d, reason)} />
    ) : (
      <EntryState row={r} status={campaign.status} kind={campaign.kind} wide={wide} onComplete={() => void complete(r)} busy={busy === r._id} canComplete={canUpdate && (canPayoutUpdate || !campaign.reward?.cash)} />
    )
  // A handful of partners fits on the screen, so filters would only be in the way.
  const few = campaign.counts.applied + campaign.counts.invited <= 5 && filter === 'all'

  const th = 'px-3 py-2 text-start text-xs font-medium text-primary-text/50'
  const td = 'px-3 py-3 align-top text-sm'

  return (
    <div className="flex flex-col gap-3">
      {few ? null : <div className="flex flex-col gap-2 overflow-x-auto sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <Segmented<Filter>
          value={filter}
          onChange={(v) => {
            setFilter(v)
            setPage(1)
          }}
          label={t('work.entries.filter')}
          options={(['all', 'applied', 'invited', 'accepted'] as const).map((f) => ({ value: f, label: t(`work.entries.filter_${f}`) }))}
        />
        <Segmented<Sort>
          value={sort}
          onChange={(v) => {
            setSort(v)
            setPage(1)
          }}
          label={t('work.entries.sort')}
          options={(['sales', 'active', 'tier', 'date'] as const).map((s) => ({ value: s, label: t(`work.entries.sort_${s}`) }))}
        />
      </div>}

      {rows === null && !error && <div className="flex justify-center py-10 text-primary-text/50" role="status"><Loader2 className="animate-spin" size={20} aria-hidden /></div>}
      {rows === null && error && <ErrorBlock onRetry={() => load()} />}
      {rows && rows.length === 0 && <EmptyState bare compact title={t('work.entries.empty')} />}
      {rows && rows.length > 0 && (
        <ul className="flex flex-col gap-3 lg:hidden">
          {rows.map((r) => (
            <li key={r._id} className="flex flex-col gap-3 rounded-2xl border border-primary-text/10 bg-card p-4">
              <div className="flex items-center gap-3">
                <AdminInitialsAvatar initials={initials(r.partner.name)} size="md" />
                <div className="min-w-0 flex-1">
                  <PartnerLink id={r.partner._id} name={r.partner.name} />
                  <p className="text-xs text-primary-text/70">
                    {tierLabel(r.partner.tier, lang)}
                    {r.partner.monthSales != null && <> · {t('work.entries.monthSales', { v: money(r.partner.monthSales) })}</>}
                  </p>
                </div>
                {r.source === 'invited' && <Pill tone="accent">{t('work.entries.invitedTag')}</Pill>}
              </div>
              <dl className="grid grid-cols-3 gap-2 text-xs">
                <div className="min-w-0">
                  <dt className="text-primary-text/70">{t('work.entries.followersShort')}</dt>
                  <dd className="mt-0.5 text-sm text-primary-text">{r.partner.followers != null ? num(r.partner.followers) : '—'}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-primary-text/70">{t('work.entries.commitment')}</dt>
                  <dd className="mt-0.5 text-sm"><CommitmentText value={r.partner.commitment} /></dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-primary-text/70">{t('ownPosts.label')}</dt>
                  <dd className="mt-0.5"><OwnPosts value={r.partner.ownPosts} compact /></dd>
                </div>
              </dl>
              {r.pitch && <p className="text-sm text-primary-text/80">{r.pitch}</p>}
              <div className="border-t border-primary-text/10 pt-3">{outcome(r, true)}</div>
            </li>
          ))}
        </ul>
      )}
      {rows && rows.length > 0 && (
        <div className="admin-table-scroll relative hidden overflow-x-auto lg:block">
          <table className="w-full min-w-[680px] border-collapse">
            <thead>
              <tr className="border-b border-primary-text/10">
                <th className={th}>{t('work.entries.partner')}</th>
                <th className={th}>{t('work.entries.followers')}</th>
                <th className={th}>{t('work.entries.commitment')}</th>
                <th className={th}>{t('ownPosts.label')}</th>
                <th className={th}>{t('work.entries.note')}</th>
                <th className={th}>{t(choosing ? 'work.entries.decision' : 'work.entries.state')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                return (
                  <tr key={r._id} className="border-b border-primary-text/[0.06] last:border-0">
                    <td className={td}>
                      <PartnerLink id={r.partner._id} name={r.partner.name} />
                      <div className="mt-0.5 text-xs text-primary-text/55">
                        {tierLabel(r.partner.tier, lang)}
                        {r.partner.monthSales != null && <> · {t('work.entries.monthSales', { v: money(r.partner.monthSales) })}</>}
                      </div>
                      {r.source === 'invited' && <Pill tone="accent">{t('work.entries.invitedTag')}</Pill>}
                    </td>
                    <td className={td}>
                      <div dir="ltr" className="text-start">{r.partner.instagram ? `@${r.partner.instagram.replace(/^@/, '')}` : '—'}</div>
                      <div className="text-xs text-primary-text/55">{r.partner.followers != null ? num(r.partner.followers) : '—'}</div>
                    </td>
                    <td className={td}><CommitmentText value={r.partner.commitment} /></td>
                    <td className={td}><OwnPosts value={r.partner.ownPosts} compact /></td>
                    <td className={cn(td, 'max-w-[240px] text-primary-text/70')}>{r.pitch || '—'}</td>
                    <td className={td}>
                      {outcome(r)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      {pages > 1 && <AdminPagination page={page} totalPages={pages} onPageChange={setPage} />}
    </div>
  )
}

const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((x) => x[0]).join(' ')

function DecisionButtons({ row, busy, wide, onDecide }: { row: CampaignEntryRow; busy: boolean; wide: boolean; onDecide: (d: Decision, reason?: string) => void }) {
  const { t } = useWork()
  return (
    <div className="flex flex-col gap-2">
      <div className={cn('gap-2', wide ? 'grid grid-cols-2' : 'inline-flex')} role="group" aria-label={t('work.entries.decision')}>
        {(['accepted', 'declined'] as const).map((d) => {
          const on = row.decision === d
          return (
            <button
              key={d}
              type="button"
              aria-pressed={on}
              disabled={busy}
              onClick={() => onDecide(on ? null : d)}
              className={cn(
                'inline-flex items-center justify-center gap-1 rounded-lg border px-3 text-sm font-medium transition-colors disabled:opacity-50',
                wide ? 'h-11' : 'h-8',
                on && d === 'accepted' && 'border-support-success/50 bg-support-success/10 text-support-success',
                on && d === 'declined' && 'border-support-error/50 bg-support-error/10 text-support-error',
                !on && 'border-primary-text/15 text-primary-text/75 hover:border-primary-text/30',
              )}
            >
              {d === 'accepted' ? <Check size={14} aria-hidden /> : <X size={14} aria-hidden />}
              {t(on ? `work.entries.${d}` : `work.entries.do_${d}`)}
            </button>
          )
        })}
      </div>
      {row.decision === 'declined' && (
        <input
          className={cn(adminInputClass, !wide && 'h-8 text-xs')}
          maxLength={300}
          defaultValue={row.reason ?? ''}
          placeholder={t('work.entries.reasonHint')}
          aria-label={t('work.entries.reason')}
          onBlur={(e) => {
            if (e.target.value.trim() !== (row.reason ?? '')) onDecide('declined', e.target.value.trim())
          }}
        />
      )}
    </div>
  )
}

function EntryState({
  row,
  status,
  kind,
  wide,
  onComplete,
  busy,
  canComplete,
}: {
  row: CampaignEntryRow
  status: CampaignStatus
  kind: CampaignFull['kind']
  wide: boolean
  onComplete: () => void
  busy: boolean
  canComplete: boolean
}) {
  const { t, money, date } = useWork()
  const tone = row.status === 'accepted' || row.status === 'done' ? 'success' : row.status === 'declined' ? 'danger' : row.status === 'invited' ? 'accent' : 'neutral'
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <Pill tone={tone}>{t(`work.entries.status.${row.status}`)}</Pill>
        {row.needsAddress && <Pill tone="warning">{t('work.entries.needsAddress')}</Pill>}
      </div>
      {row.status === 'invited' && row.invite?.reservedUntil && <span className="text-xs text-primary-text/55">{t('work.entries.reservedUntil', { d: date(row.invite.reservedUntil) })}</span>}
      {row.status === 'declined' && row.reason && <span className="text-xs text-primary-text/55">{row.reason}</span>}
      {row.order && (
        <span className="text-xs text-primary-text/65">
          {t('work.entries.order', { ref: row.order.orderRef ?? row.order._id.slice(-6) })}
          {row.order.trackingNo ? ` · ${t('work.entries.tracking', { no: row.order.trackingNo })}` : ''}
          {row.order.status ? ` · ${t(`work.given.orderStatus.${row.order.status}`, { defaultValue: row.order.status })}` : ''}
        </span>
      )}
      {row.receivedAt && <span className="text-xs text-support-success">{t('work.entries.received', { d: date(row.receivedAt) })}</span>}
      {kind === 'sales' && row.sales && <span className="text-xs text-primary-text/65">{t('work.entries.salesValue', { v: row.sales.value })}{row.sales.reached ? ` · ${t('work.entries.reached')}` : ''}</span>}
      {row.award?.amount != null && <span className="text-xs text-support-success">{t('work.entries.paid', { v: money(row.award.amount) })}</span>}
      {kind === 'content' && row.status === 'accepted' && status === 'running' && (
        <AdminButton size={wide ? 'md' : 'sm'} variant="secondary" className={wide ? 'mt-1 w-full' : 'self-start'} loading={busy} disabled={!canComplete} onClick={onComplete}>
          {t('work.entries.complete')}
        </AdminButton>
      )}
    </div>
  )
}
