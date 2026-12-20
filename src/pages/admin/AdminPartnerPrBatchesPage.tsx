// src/pages/admin/AdminPartnerPrBatchesPage.tsx — PR batches: the open one on top, every batch below.
import { PackageOpen, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { batchAction, listBatches } from '../../api/partnerWork.admin'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { ErrorBlock, LoadingBlock, SectionCard } from '../../components/admin/partners/hub/kit'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { useDo, useWork } from '../../components/admin/partners/work/helpers'
import { BatchStatePill, ConfirmDialog, StateStrip } from '../../components/admin/partners/work/shared'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { adminButtonClasses } from '../../components/admin/ui/adminButtonStyles'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { ADMIN_PARTNER_PR_NEW_PATH, adminBatchEditPath, adminBatchPath } from '../../config/routes'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import type { BatchListItem } from '../../types/partnerWorkAdmin'

export function AdminPartnerPrBatchesPage() {
  const { t, pick, date, num } = useWork()
  const { can } = useAdminPermissions()
  const { data, error, loading, reload } = useApi((signal) => listBatches({ signal }), [])
  const { busy, run } = useDo(reload)
  const [closing, setClosing] = useState(false)
  const canUpdate = can('partners', 'update')
  const canCreate = can('partners', 'create')
  const open = data?.open ?? null
  const rows = data?.rows ?? []
  const lastClosed = rows.find((b) => b.status === 'closed')

  function line(b: BatchListItem) {
    if (b.status === 'draft') return t('work.batches.draftLine', { n: num(b.units) })
    if (b.status === 'sent' || b.status === 'done') {
      const late = b.counts.accepted - b.counts.received
      return t('work.batches.deliveredLine', { done: b.counts.received, total: b.counts.accepted }) + (b.status === 'sent' && late > 0 ? ` · ${t('work.batches.pending', { n: late })}` : '')
    }
    return t('work.batches.requestsLine', { n: b.counts.requests, units: num(b.units) })
  }
  function when(b: BatchListItem) {
    if (b.status === 'open') return t('work.batches.resultAt', { d: date(b.resultAt) })
    if (b.status === 'closed') return t('work.batches.resultUntil', { d: date(b.resultAt) })
    if (b.status === 'done') return t('work.batches.doneAt', { d: date(b.doneAt) })
    if (b.status === 'sent') return t('work.batches.shipAt', { d: date(b.shipAt) })
    return '—'
  }
  const actionLabel = (b: BatchListItem) =>
    b.status === 'closed' ? 'work.batches.review' : b.status === 'sent' ? 'work.batches.follow' : b.status === 'draft' ? 'work.card.continue' : 'work.batches.openBtn'

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        title={t('work.batches.title')}
        subtitle={t('work.batches.subtitle')}
        actions={canCreate ? <Link to={ADMIN_PARTNER_PR_NEW_PATH} className={adminButtonClasses()}><Plus size={15} aria-hidden /> {t('work.batches.new')}</Link> : undefined}
      />

      {!data && loading && <LoadingBlock />}
      {!data && error && <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>}

      {data && (
        open ? (
          <StateStrip
            tone="success"
            title={t('work.batches.openStrip', { n: open.number })}
            text={t('work.batches.openStripText', { n: open.counts.requests, d: date(open.closesAt) })}
            actions={
              <>
                <Link to={adminBatchPath(open._id)} className={adminButtonClasses()}>{t('work.batches.openBatch')}</Link>
                {canUpdate && <AdminButton variant="secondary" onClick={() => setClosing(true)}>{t('work.card.close')}</AdminButton>}
              </>
            }
          />
        ) : (
          <StateStrip
            tone="neutral"
            title={t('work.batches.noneOpen')}
            text={t('work.batches.noneOpenText')}
            actions={
              <>
                {canUpdate && lastClosed && (
                  <AdminButton variant="secondary" loading={busy === 'reopen'} onClick={() => void run('reopen', () => batchAction(lastClosed._id, 'reopen'), t('work.toast.reopened'))}>
                    {t('work.batches.reopenN', { n: lastClosed.number })}
                  </AdminButton>
                )}
                {canCreate && <Link to={ADMIN_PARTNER_PR_NEW_PATH} className={adminButtonClasses()}>{t('work.batches.new')}</Link>}
              </>
            }
          />
        )
      )}

      {data && rows.length === 0 && (
        <SectionCard>
          <EmptyState bare icon={<PackageOpen size={22} aria-hidden />} title={t('work.batches.empty')} description={t('work.batches.emptyHelp')} />
        </SectionCard>
      )}

      {rows.length > 0 && (
        <SectionCard className="!gap-0 !p-0">
          <ul className="divide-y divide-primary-text/[0.08]">
            {rows.map((b) => (
              <li key={b._id} className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-4">
                <div className="flex min-w-[140px] items-center gap-2">
                  <span className="text-sm font-bold text-primary-text">{t('work.batches.name', { n: b.number })}</span>
                  <BatchStatePill status={b.status} />
                </div>
                <div className="min-w-0 flex-1 basis-60">
                  <p className="truncate text-sm font-medium text-primary-text">{pick(b.titleAr, b.titleEn)}</p>
                  <p className="text-xs text-primary-text/60">{line(b)}</p>
                </div>
                <span className="text-sm text-primary-text/65">{when(b)}</span>
                <Link to={b.status === 'draft' && canUpdate ? adminBatchEditPath(b._id) : adminBatchPath(b._id)} className={adminButtonClasses({ variant: 'secondary', size: 'sm' })}>
                  {t(actionLabel(b))}
                </Link>
              </li>
            ))}
          </ul>
        </SectionCard>
      )}
      <p className="text-xs text-primary-text/50">{t('work.batches.footnote')}</p>

      <ConfirmDialog
        open={closing && open !== null}
        title={t('work.batches.closeTitle', { n: open?.number ?? '' })}
        lines={[t('work.batches.close1'), t('work.batches.close2', { n: open?.counts.requests ?? 0 }), t('work.batches.close3')]}
        confirmLabel={t('work.card.close')}
        cancelLabel={t('work.close.keep')}
        busy={busy === 'close'}
        onClose={() => setClosing(false)}
        onConfirm={() => {
          if (open) void run('close', () => batchAction(open._id, 'close'), t('work.toast.closed')).then(() => setClosing(false))
        }}
      />
    </div>
  )
}
