// src/pages/admin/AdminPartnerActivityPage.tsx — the partners activity log: who changed what, when, and from what to what.
import { ArrowLeft, History, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getPartnerActivity, type PartnerActivityQuery } from '../../api/partnerActivity'
import { actionLook, byDay, fieldOf, labelOf, linkOf, valueOf, type LogRow } from '../../components/admin/partners/activity/show'
import { useCT } from '../../components/admin/partners/content/helpers'
import { selectLikeClass, useApi } from '../../components/admin/partners/hub/hooks'
import { AdminPageHeader, ErrorBlock, IconTile, LoadingBlock, Pill, SectionCard } from '../../components/admin/partners/hub/kit'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { AdminPagination } from '../../components/admin/ui/AdminPagination'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { GlassCard } from '../../components/admin/ui/GlassCard'
import { Select } from '../../components/admin/ui/Select'
import { focusRingClasses } from '../../components/ui/interactionStyles'
import { cn } from '../../lib/cn'
import { ADMIN_ACTIVITY_ACTIONS } from '../../types/adminAudit'

const NONE: PartnerActivityQuery = { tab: '', action: '', actor: '', q: '', from: '', to: '', page: 1 }
/** What the partners section writes; the rest of the list belongs to other pages. */
const ACTIONS = ADMIN_ACTIVITY_ACTIONS.filter((a) => !['assign', 'refund', 'sync', 'flag', 'unflag'].includes(a))

export function AdminPartnerActivityPage() {
  const { t, num, date } = useCT()
  const [query, setQuery] = useState(NONE)
  const [text, setText] = useState('')
  const { data, loading, error, reload } = useApi((signal) => getPartnerActivity(query, signal), [query])
  const set = (patch: Partial<PartnerActivityQuery>) => setQuery((q) => ({ ...q, page: 1, ...patch }))
  const filtered = Object.entries(query).some(([key, value]) => key !== 'page' && value !== '')

  useEffect(() => {
    const id = window.setTimeout(() => setQuery((q) => (q.q === text.trim() ? q : { ...q, q: text.trim(), page: 1 })), 300)
    return () => window.clearTimeout(id)
  }, [text])

  const clear = () => {
    setText('')
    setQuery(NONE)
  }
  const all = (label: string) => ({ value: '', label })

  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader title={t('log.title')} subtitle={t('log.subtitle')} />
      <GlassCard strong className="flex flex-col gap-3 rounded-[var(--admin-radius-2xl)]">
        <label className="relative block">
          <span className="sr-only">{t('log.search')}</span>
          <Search size={17} aria-hidden className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-primary-text/60" />
          <input type="search" value={text} maxLength={80} onChange={(e) => setText(e.target.value)} placeholder={t('log.search')} className={cn(selectLikeClass, 'h-11 w-full ps-10')} />
        </label>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <Select size="toolbar" aria-label={t('log.part')} value={query.tab} onValueChange={(tab) => set({ tab })} options={[all(t('log.allParts')), ...(data?.tabs ?? []).map((tab) => ({ value: tab, label: t(`log.tab.${tab}`) }))]} />
          <Select size="toolbar" aria-label={t('log.who')} value={query.actor} onValueChange={(actor) => set({ actor })} options={[all(t('log.everyone')), ...(data?.actors ?? []).map((a) => ({ value: a._id, label: a.name || '—' }))]} />
          <Select size="toolbar" aria-label={t('log.what')} value={query.action} onValueChange={(action) => set({ action })} options={[all(t('log.allActions')), ...ACTIONS.map((value) => ({ value, label: t(`log.action.${value}`) }))]} />
          {(['from', 'to'] as const).map((key) => (
            <label key={key} className="flex items-center gap-2 text-sm text-primary-text/70">
              <span className="shrink-0">{t(`log.${key}`)}</span>
              <input type="date" value={query[key]} max={key === 'from' ? query.to || undefined : undefined} min={key === 'to' ? query.from || undefined : undefined} onChange={(e) => set({ [key]: e.target.value })} className={cn(selectLikeClass, 'h-[43px] min-w-0 flex-1')} />
            </label>
          ))}
        </div>
        {data && (
          <p className="flex min-h-8 flex-wrap items-center gap-3 text-sm text-primary-text/70">
            {t('log.count', { count: data.total, n: num(data.total) })}
            {filtered && <button type="button" onClick={clear} className={cn('min-h-8 rounded-lg text-accent hover:underline', focusRingClasses)}>{t('log.clear')}</button>}
          </p>
        )}
      </GlassCard>

      {!data ? (
        loading || !error ? <LoadingBlock /> : <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>
      ) : data.rows.length === 0 ? (
        <GlassCard strong>
          <EmptyState bare icon={<IconTile className="size-14"><History size={26} /></IconTile>} title={t(filtered ? 'log.noneFound' : 'log.empty')} description={t(filtered ? 'log.noneFoundText' : 'log.emptyText')} action={filtered ? <AdminButton variant="secondary" onClick={clear}>{t('log.clear')}</AdminButton> : undefined} />
        </GlassCard>
      ) : (
        <div className={cn('flex flex-col gap-5', loading && 'opacity-60')} aria-busy={loading}>
          {byDay(data.rows).map((group) => (
            <SectionCard key={group.day} title={date(`${group.day}T12:00:00Z`)}>
              <ol className="flex flex-col">
                {group.rows.map((row, i) => <Entry key={row._id} row={row} last={i === group.rows.length - 1} />)}
              </ol>
            </SectionCard>
          ))}
          {data.pages > 1 && <AdminPagination page={data.page} totalPages={data.pages} onPageChange={(page) => set({ page })} />}
        </div>
      )}
    </div>
  )
}

function Entry({ row, last }: { row: LogRow; last: boolean }) {
  const { t, lang } = useCT()
  const { icon: Icon, tone } = actionLook(row.action)
  const label = labelOf(row, t)
  const to = linkOf(row)
  const time = new Date(row.createdAt).toLocaleTimeString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { timeZone: 'Africa/Cairo', hour: 'numeric', minute: '2-digit' })
  const changes = Object.entries(row.changes ?? {})
  return (
    <li className="flex gap-3">
      <span className="flex flex-col items-center">
        <IconTile tone={tone}><Icon size={16} /></IconTile>
        {!last && <span aria-hidden className="w-px flex-1 bg-primary-text/10" />}
      </span>
      <div className={cn('flex min-w-0 flex-1 flex-col gap-2', !last && 'pb-6')}>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm leading-6">
          <b className="font-semibold text-primary-text">{row.actorName}</b>
          <span className="text-primary-text/80">{t(`log.did.${row.action}`, { defaultValue: t('log.did.update') })} {t(`log.type.${row.resourceType}`, { defaultValue: row.resourceType })}</span>
          {label && (to ? <Link to={to} className={cn('rounded font-semibold text-accent hover:underline', focusRingClasses)}><bdi>{label}</bdi></Link> : <b className="font-semibold text-primary-text"><bdi>{label}</bdi></b>)}
          <span className="ms-auto flex items-center gap-2 text-xs text-primary-text/70"><Pill>{t(`log.tab.${row.tab}`)}</Pill><time dateTime={row.createdAt}>{time}</time></span>
        </div>
        {changes.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {changes.map(([field, c]) => (
              <li key={field} className="flex max-w-full flex-wrap items-center gap-1.5 rounded-xl bg-primary-text/[0.05] px-3 py-1.5 text-sm text-primary-text">
                <span className="text-primary-text/70">{fieldOf(field, t)}:</span>
                <bdi className="text-primary-text/70 line-through decoration-primary-text/30">{valueOf(c?.from, t)}</bdi>
                <ArrowLeft size={13} aria-hidden className="shrink-0 text-primary-text/60 ltr:rotate-180" />
                <b className="min-w-0 break-words font-semibold"><bdi>{valueOf(c?.to, t)}</bdi></b>
              </li>
            ))}
          </ul>
        )}
        <p dir="auto" className="text-xs leading-5 text-primary-text/60">{row.summary}</p>
      </div>
    </li>
  )
}
