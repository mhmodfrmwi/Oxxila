// src/pages/admin/AdminPartnerContentPage.tsx — the review: the list of posts, and beside it the open one with its decision.
import { ArrowRight, Inbox } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { getReview } from '../../api/partnerContent.admin'
import { OpenPost, RowMarks } from '../../components/admin/partners/content/ContentView'
import { useAccountName, useCT } from '../../components/admin/partners/content/helpers'
import { PostPicture } from '../../components/admin/partners/content/Media'
import { StatusPill } from '../../components/admin/partners/content/parts'
import { UploadTasks } from '../../components/admin/partners/content/UploadTasks'
import { selectLikeClass, useApi } from '../../components/admin/partners/hub/hooks'
import { AdminPageHeader, ErrorBlock, LoadingBlock, SectionCard, Segmented } from '../../components/admin/partners/hub/kit'
import { AdminPagination } from '../../components/admin/ui/AdminPagination'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { focusRingClasses } from '../../components/ui/interactionStyles'
import { refreshContentBadges } from '../../hooks/useAdminNavBadges'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { cn } from '../../lib/cn'
import type { ContentCard, ReviewStatus } from '../../types/partnerContentAdmin'

const STATUSES: ReviewStatus[] = ['queue', 'files', 'changes', 'missing', 'approved', 'rejected', 'all']

export function AdminPartnerContentPage() {
  const { t, num } = useCT()
  const { can } = useAdminPermissions()
  const canUpdate = can('partnerContent', 'update')
  const [params, setParams] = useSearchParams()
  const status = (STATUSES.find((s) => s === params.get('status')) ?? 'queue') as ReviewStatus
  const [format, setFormat] = useState('')
  const [page, setPage] = useState(1)
  const wide = useMediaQuery('(min-width: 1024px)')
  const { data, loading, error, reload } = useApi((signal) => getReview({ status: status === 'queue' || status === 'files' ? undefined : status, format, page }, { signal }), [status, format, page])
  const rows = data?.rows ?? []
  const asked = params.get('post')
  // On a wide screen something is always open; on a phone the list comes first.
  const openId = asked ?? (wide ? rows[0]?._id : undefined)
  const top = useRef<HTMLDivElement>(null)

  const open = (id: string | null) =>
    setParams((old) => {
      const next = new URLSearchParams(old)
      if (id) next.set('post', id)
      else next.delete('post')
      return next
    }, { replace: Boolean(asked) || wide })
  const show = (s: ReviewStatus) => {
    setPage(1)
    setParams(s === 'queue' ? {} : { status: s }, { replace: true })
  }
  /** After a decision the next post opens by itself. */
  const decided = () => {
    const at = rows.findIndex((r) => r._id === openId)
    open((rows[at + 1] ?? rows[at - 1])?._id ?? null)
    top.current?.scrollIntoView({ block: 'nearest' })
    reload()
    refreshContentBadges()
  }
  const counts = data?.counts
  const tabs = STATUSES.filter((s) => s !== 'missing' || status === 'missing' || (counts?.missing ?? 0) > 0).filter((s) => s !== 'files' || status === 'files' || (counts?.files ?? 0) > 0)
  const count = (s: ReviewStatus) => (!counts ? undefined : s === 'queue' ? counts.in_review : s === 'files' ? counts.files : s === 'changes' ? counts.changes : s === 'missing' ? counts.missing : undefined)

  return (
    <div className="pa flex flex-col gap-5" ref={top}>
      <AdminPageHeader title={t('content.review.title')} subtitle={counts ? (counts.in_review ? t('content.review.subtitle', { n: num(counts.in_review) }) : t('content.review.subtitleNone')) : undefined} />

      <div className={cn('flex flex-wrap items-center justify-between gap-3', asked && 'max-lg:hidden')}>
        <Segmented<ReviewStatus>
          value={status}
          onChange={show}
          label={t('content.review.filterStatus')}
          options={tabs.map((s) => ({ value: s, label: count(s) ? `${t(`content.review.s_${s}`)} (${num(count(s)!)})` : t(`content.review.s_${s}`) }))}
        />
        {status === 'files' ? null : <select className={selectLikeClass} value={format} aria-label={t('content.review.filterFormat')} onChange={(e) => { setFormat(e.target.value); setPage(1) }}>
          <option value="">{t('content.review.allFormats')}</option>
          {(['reel', 'post', 'story'] as const).map((s) => <option key={s} value={s}>{t(`content.format.${s}`)}</option>)}
        </select>}
      </div>

      {status === 'files' ? <UploadTasks onChanged={reload} /> : !data ? (
        loading || !error ? <LoadingBlock /> : <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>
      ) : rows.length === 0 && !asked ? (
        <SectionCard>
          <EmptyState bare icon={<Inbox size={22} aria-hidden />} title={t(status === 'queue' && !format ? 'content.review.empty' : 'content.review.emptyFilter')} description={status === 'queue' && !format ? t('content.review.emptyHelp') : undefined} />
        </SectionCard>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[19rem_minmax(0,1fr)] xl:grid-cols-[21rem_minmax(0,1fr)]">
          <aside aria-label={t('content.review.list')} className={cn('admin-glass-strong flex min-w-0 flex-col overflow-hidden lg:sticky lg:top-24', asked && 'max-lg:hidden')}>
            <ul className={cn('flex flex-col gap-1 overflow-y-auto p-2 transition-opacity lg:max-h-[calc(100dvh-13rem)]', loading && 'opacity-70')}>
              {rows.map((card) => <Row key={card._id} card={card} on={card._id === openId} showStatus={status === 'all'} onOpen={() => open(card._id)} />)}
            </ul>
            {data.pagination && data.pagination.pages > 1 ? <div className="border-t border-primary-text/10 p-2"><AdminPagination page={page} totalPages={data.pagination.pages} onPageChange={setPage} loading={loading} /></div> : null}
          </aside>
          {openId ? (
            <section aria-label={t('content.review.open')} className="admin-glass-strong min-w-0 p-4 sm:p-5">
              <button type="button" onClick={() => open(null)} className={cn('mb-3 flex min-h-9 items-center gap-1.5 rounded-lg text-sm font-medium text-accent lg:hidden', focusRingClasses)}><ArrowRight size={15} aria-hidden className="ltr:rotate-180" /> {t('content.item.back')}</button>
              <OpenPost key={openId} id={openId} canUpdate={canUpdate} onChanged={reload} onDecided={decided} />
            </section>
          ) : null}
        </div>
      )}
    </div>
  )
}

function Row({ card, on, showStatus, onOpen }: { card: ContentCard; on: boolean; showStatus: boolean; onOpen: () => void }) {
  const { t, date } = useCT()
  const account = useAccountName()
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (on) ref.current?.scrollIntoView({ block: 'nearest' })
  }, [on])
  return (
    <li>
      <button ref={ref} type="button" aria-current={on || undefined} onClick={onOpen} className={cn('flex w-full items-center gap-3 rounded-2xl p-2 text-start transition-colors', focusRingClasses, on ? 'bg-accent/12' : 'hover:bg-primary-text/[0.05]')}>
        <PostPicture post={card} className="h-16 w-13" />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <b className="truncate text-sm font-semibold text-primary-text">{card.partner?.name ?? account(card.platform, card.authorHandle) ?? t('content.ownerUnknown')}</b>
          <span className="truncate text-xs text-primary-text/75">{card.task.kind === 'none' ? t('content.noTask') : card.task.label}</span>
          <span className="flex flex-wrap items-center gap-1.5 text-xs text-primary-text/60">
            {t(`content.format.${card.format}`)} · {date(card.createdAt)}
            {showStatus ? <StatusPill status={card.status} /> : null}
            <RowMarks card={card} />
          </span>
        </span>
      </button>
    </li>
  )
}
