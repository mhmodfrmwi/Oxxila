// src/pages/admin/AdminPartnerContentPage.tsx — content review queue: what the partners posted and the team has to decide on.
import { Inbox } from 'lucide-react'
import { useState } from 'react'
import { getReview } from '../../api/partnerContent.admin'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { ErrorBlock, LoadingBlock, SectionCard, Segmented } from '../../components/admin/partners/hub/kit'
import { selectLikeClass, useApi } from '../../components/admin/partners/hub/hooks'
import { useCT } from '../../components/admin/partners/content/helpers'
import { ReviewCard } from '../../components/admin/partners/content/ContentView'
import { AdminPagination } from '../../components/admin/ui/AdminPagination'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { refreshContentBadges } from '../../hooks/useAdminNavBadges'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { cn } from '../../lib/cn'
import type { ReviewStatus } from '../../types/partnerContentAdmin'

const STATUSES: ReviewStatus[] = ['queue', 'changes', 'approved', 'rejected', 'all']

export function AdminPartnerContentPage() {
  const { t, num } = useCT()
  const { can } = useAdminPermissions()
  const canUpdate = can('partnerContent', 'update')
  const [status, setStatus] = useState<ReviewStatus>('queue')
  const [source, setSource] = useState('')
  const [format, setFormat] = useState('')
  const [page, setPage] = useState(1)
  const { data, loading, error, reload } = useApi(
    (signal) => getReview({ status: status === 'queue' ? undefined : status, source, format, page }, { signal }),
    [status, source, format, page],
  )
  const changed = () => {
    reload()
    refreshContentBadges()
  }
  const counts = data?.counts
  const queueN = counts ? counts.in_review + counts.owner_unknown : 0
  const rows = data?.rows ?? []

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        title={t('content.review.title')}
        subtitle={status === 'queue' && data ? t('content.review.subtitle', { n: queueN }) : t('content.review.subtitleAll')}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented<ReviewStatus>
          value={status}
          onChange={(v) => {
            setStatus(v)
            setPage(1)
          }}
          label={t('content.review.filterStatus')}
          options={STATUSES.map((s) => ({
            value: s,
            label: s === 'queue' ? `${t('content.review.s_queue')}${counts ? ` (${num(queueN)})` : ''}` : s === 'changes' && counts ? `${t('content.review.s_changes')} (${num(counts.changes)})` : t(`content.review.s_${s}`),
          }))}
        />
        <div className="flex flex-wrap gap-2">
          <select className={selectLikeClass} value={source} aria-label={t('content.review.filterSource')} onChange={(e) => { setSource(e.target.value); setPage(1) }}>
            <option value="">{t('content.review.allSources')}</option>
            {(['partner_link', 'meta_ig_tag', 'meta_fb_mention', 'meta_story', 'admin'] as const).map((s) => <option key={s} value={s}>{t(`content.source.${s}`)}</option>)}
          </select>
          <select className={selectLikeClass} value={format} aria-label={t('content.review.filterFormat')} onChange={(e) => { setFormat(e.target.value); setPage(1) }}>
            <option value="">{t('content.review.allFormats')}</option>
            {(['reel', 'post', 'story'] as const).map((s) => <option key={s} value={s}>{t(`content.format.${s}`)}</option>)}
          </select>
        </div>
      </div>

      {counts && counts.awaiting_partner > 0 && status === 'queue' && (
        <p className="rounded-xl bg-primary-text/[0.04] px-4 py-2.5 text-sm text-primary-text/70">{t('content.review.awaiting', { n: counts.awaiting_partner })}</p>
      )}

      {!data && loading && <LoadingBlock />}
      {!data && error && <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>}
      {data && rows.length === 0 && (
        <SectionCard>
          <EmptyState bare icon={<Inbox size={22} aria-hidden />} title={t('content.review.empty')} description={t('content.review.emptyHelp')} />
        </SectionCard>
      )}
      {rows.length > 0 && (
        <div className={cn('flex flex-col gap-3 transition-opacity', loading && 'opacity-60')}>
          {rows.map((c) => <ReviewCard key={c._id} card={c} canUpdate={canUpdate} onChanged={changed} />)}
        </div>
      )}
      {data?.pagination && data.pagination.pages > 1 && (
        <AdminPagination page={page} totalPages={data.pagination.pages} onPageChange={setPage} loading={loading} />
      )}
    </div>
  )
}
