// Ideas review of one PR batch: rating, decision, reason and team note per request.
import { Loader2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { listBatchRequests, patchPrRequest } from '../../../../api/partnerWork.admin'
import { useToast } from '../../../../context/ToastContext'
import { useAdminPermissions } from '../../../../hooks/useAdminPermissions'
import { cn } from '../../../../lib/cn'
import type { BatchDecision, BatchFull, PrRequestPatch, PrRequestRow, Rating } from '../../../../types/partnerWorkAdmin'
import { AdminPagination } from '../../ui/AdminPagination'
import { adminInputClass } from '../../ui/adminInputStyles'
import { EmptyState } from '../../ui/EmptyState'
import { Select } from '../../ui/Select'
import { ErrorBlock, OwnPosts, PartnerLink, Pill } from '../hub/kit'
import { tierLabel } from '../hub/hooks'
import { useWork } from './helpers'
import { CommitmentText } from './shared'

const RATINGS = ['strong', 'good', 'weak'] as const
const DECISIONS = ['accepted', 'next', 'declined'] as const

export function BatchRequests({ batch, tick, onChanged }: { batch: BatchFull; tick: number; onChanged: () => void }) {
  const { t, pick, money, lang, err, date } = useWork()
  const toast = useToast()
  const { can } = useAdminPermissions()
  const [page, setPage] = useState(1)
  const [rows, setRows] = useState<PrRequestRow[] | null>(null)
  const [pages, setPages] = useState(1)
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)

  const reviewing = (batch.status === 'open' || batch.status === 'closed') && can('partners', 'update')

  const load = useCallback(
    (signal?: AbortSignal) => {
      setError(false)
      listBatchRequests(batch._id, { page }, { signal })
        .then((r) => {
          if (signal?.aborted) return
          setRows(r.data?.rows ?? [])
          setPages(Math.max(r.data?.pagination?.numberOfPages ?? 1, 1))
        })
        .catch((e) => {
          if (!signal?.aborted && !(e instanceof DOMException)) setError(true)
        })
    },
    [batch._id, page],
  )
  useEffect(() => {
    const c = new AbortController()
    load(c.signal)
    return () => c.abort()
  }, [load, tick])

  async function save(row: PrRequestRow, body: PrRequestPatch, reloadOrder = false) {
    setBusy(row._id)
    try {
      const r = await patchPrRequest(row._id, body)
      if (reloadOrder) load()
      else setRows((rs) => rs?.map((x) => (x._id === row._id ? { ...x, ...body, ...(r.data ? { rating: r.data.rating, decision: r.data.decision, reason: r.data.reason, note: r.data.note } : {}) } as PrRequestRow : x)) ?? rs)
      onChanged()
    } catch (e) {
      toast.error(t('common.failed'), err(e))
    } finally {
      setBusy(null)
    }
  }

  if (rows === null && !error) return <div className="flex justify-center py-10 text-primary-text/50" role="status"><Loader2 className="animate-spin" size={20} aria-hidden /></div>
  if (rows === null) return <ErrorBlock onRetry={() => load()} />
  if (!rows || rows.length === 0) return <EmptyState bare compact title={t('work.requests.empty')} />

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-3">
        {rows.map((r) => {
          const editable = reviewing && r.status === 'applied'
          const dis = busy === r._id
          return (
            <li key={r._id} className="flex flex-col gap-3 rounded-2xl border border-primary-text/10 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium leading-6 text-primary-text">“{r.idea?.hook || '—'}”</p>
                  {r.idea?.shows && <p className="mt-1 text-sm text-primary-text/70"><span className="text-primary-text/50">{t('work.requests.shows')}: </span>{r.idea.shows}</p>}
                  {r.idea?.why && <p className="mt-0.5 text-sm text-primary-text/70"><span className="text-primary-text/50">{t('work.requests.why')}: </span>{r.idea.why}</p>}
                  {r.idea?.extra && <p className="mt-0.5 text-sm text-primary-text/70"><span className="text-primary-text/50">{t('work.requests.extra')}: </span>{r.idea.extra}</p>}
                </div>
                <div className="flex flex-col items-end gap-1 text-xs text-primary-text/55">
                  {r.product && <span>{r.format ? `${t(`work.format.${r.format}`)} ` : ''}{t('work.requests.about')} {pick(r.product.nameAr, r.product.nameEn)}</span>}
                  <span>{date(r.createdAt)}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <span>
                  <PartnerLink id={r.partner._id} name={r.partner.name} />
                  <span className="ms-2 text-xs text-primary-text/55">
                    {tierLabel(r.partner.tier, lang)}
                    {r.partner.monthSales != null && ` · ${t('work.entries.monthSales', { v: money(r.partner.monthSales) })}`}
                  </span>
                </span>
                <span className="text-xs text-primary-text/55">{t('work.requests.commitment')}: <CommitmentText value={r.partner.commitment} /></span>
                <span className="flex items-center gap-1.5 text-xs text-primary-text/55">{t('ownPosts.label')}: <OwnPosts value={r.partner.ownPosts} compact /></span>
                {r.challengeWins != null && <span className="text-xs text-primary-text/55">{t('work.requests.challengeWins', { n: r.challengeWins })}</span>}
                {r.source === 'moved' && <Pill tone="accent">{t('work.requests.moved', { n: r.movedFrom?.number ?? '' })}</Pill>}
                {r.source === 'invited' && <Pill tone="accent">{t('work.entries.invitedTag')}</Pill>}
                {!editable && <Pill tone={r.status === 'accepted' || r.status === 'done' ? 'success' : r.status === 'declined' ? 'danger' : r.status === 'next' ? 'warning' : 'neutral'}>{t(`work.requests.status.${r.status}`)}</Pill>}
              </div>

              {editable ? (
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                    <div className="inline-flex gap-1.5" role="group" aria-label={t('work.requests.rating')}>
                      {RATINGS.map((x) => {
                        const on = r.rating === x
                        return (
                          <button
                            key={x}
                            type="button"
                            aria-pressed={on}
                            disabled={dis}
                            onClick={() => void save(r, { rating: (on ? null : x) as Rating })}
                            className={cn('h-8 rounded-lg border px-3 text-sm transition-colors disabled:opacity-50', on ? 'border-accent/60 bg-accent/10 font-medium text-accent' : 'border-primary-text/10 text-primary-text/65 hover:border-primary-text/25')}
                          >
                            {t(`work.requests.rating_${x}`)}
                          </button>
                        )
                      })}
                    </div>
                    <div className="inline-flex gap-1.5" role="group" aria-label={t('work.requests.decision')}>
                      {DECISIONS.map((d) => {
                        const on = r.decision === d
                        return (
                          <button
                            key={d}
                            type="button"
                            aria-pressed={on}
                            disabled={dis}
                            onClick={() => void save(r, { decision: (on ? null : d) as BatchDecision })}
                            className={cn(
                              'h-8 rounded-lg border px-3 text-sm font-medium transition-colors disabled:opacity-50',
                              on && d === 'accepted' && 'border-support-success/50 bg-support-success/10 text-support-success',
                              on && d === 'next' && 'border-support-warning/50 bg-support-warning/10 text-support-warning',
                              on && d === 'declined' && 'border-support-error/50 bg-support-error/10 text-support-error',
                              !on && 'border-primary-text/10 text-primary-text/65 hover:border-primary-text/25',
                            )}
                          >
                            {t(`work.requests.decision_${d}`)}
                          </button>
                        )
                      })}
                    </div>
                    {batch.products.length > 1 && (
                      <div className="w-52">
                        <Select
                          value={r.product?._id ?? ''}
                          aria-label={t('work.requests.product')}
                          onValueChange={(v) => void save(r, { product: v }, true)}
                          options={batch.products.map((p) => ({ value: p.product._id, label: pick(p.product.nameAr, p.product.nameEn) }))}
                        />
                      </div>
                    )}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      className={adminInputClass}
                      maxLength={300}
                      defaultValue={r.note ?? ''}
                      placeholder={t('work.requests.notePlaceholder')}
                      aria-label={t('work.requests.note')}
                      onBlur={(e) => {
                        if (e.target.value.trim() !== (r.note ?? '')) void save(r, { note: e.target.value.trim() })
                      }}
                    />
                    {r.decision === 'declined' && (
                      <input
                        className={adminInputClass}
                        maxLength={300}
                        defaultValue={r.reason ?? ''}
                        placeholder={t('work.requests.reasonPlaceholder')}
                        aria-label={t('work.requests.reason')}
                        onBlur={(e) => {
                          if (e.target.value.trim() !== (r.reason ?? '')) void save(r, { reason: e.target.value.trim() })
                        }}
                      />
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-1 text-sm text-primary-text/70">
                  {r.rating && <span>{t('work.requests.rating')}: {t(`work.requests.rating_${r.rating}`)}</span>}
                  {r.note && <span>{t('work.requests.note')}: {r.note}</span>}
                  {r.reason && <span>{t('work.requests.reason')}: {r.reason}</span>}
                  {r.needsAddress && <Pill tone="warning">{t('work.entries.needsAddress')}</Pill>}
                  {r.order && (
                    <span className="text-xs">
                      {t('work.entries.order', { ref: r.order.orderRef ?? r.order._id.slice(-6) })}
                      {r.order.trackingNo ? ` · ${t('work.entries.tracking', { no: r.order.trackingNo })}` : ''}
                      {r.order.status ? ` · ${t(`work.given.orderStatus.${r.order.status}`, { defaultValue: r.order.status })}` : ''}
                    </span>
                  )}
                  {r.receivedAt && <span className="text-xs text-support-success">{t('work.entries.received', { d: date(r.receivedAt) })}</span>}
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {pages > 1 && <AdminPagination page={page} totalPages={pages} onPageChange={setPage} />}
    </div>
  )
}
