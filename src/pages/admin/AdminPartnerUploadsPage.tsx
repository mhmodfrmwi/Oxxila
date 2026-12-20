// src/pages/admin/AdminPartnerUploadsPage.tsx — upload tasks: approved posts whose file did not arrive by itself.
import { CheckCircle2, ExternalLink, Upload } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getUploads, noFileNeeded } from '../../api/partnerContent.admin'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { ErrorBlock, LoadingBlock, Pill, PartnerLink, SectionCard } from '../../components/admin/partners/hub/kit'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { hoursLeftOf, useAct, useCT } from '../../components/admin/partners/content/helpers'
import { Countdown, UploadDialog } from '../../components/admin/partners/content/parts'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { adminContentPath } from '../../config/routes'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { cn } from '../../lib/cn'
import type { UploadRow } from '../../types/partnerContentAdmin'

function Row({ r, canUpdate, onUpload, onNotNeeded, busy }: { r: UploadRow; canUpdate: boolean; onUpload?: () => void; onNotNeeded?: () => void; busy?: boolean }) {
  const { t, date } = useCT()
  const c = r.content
  const hours = r.storyVanishAt ? hoursLeftOf(r.storyVanishAt) : null
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5" data-testid="upload-row">
      <div className="min-w-0 flex-1 basis-56">
        <p className="text-sm text-primary-text">
          {c.partner ? <PartnerLink id={c.partner._id} name={c.partner.name} /> : '—'} <span className="text-primary-text/60">· {t(`content.format.${c.format}`)}</span>
        </p>
        <p className="text-xs text-primary-text/55">{t('content.uploads.folder', { name: r.folderLabel })}</p>
      </div>
      {hours !== null && onUpload && <Countdown hours={hours} />}
      {onUpload ? <span className="text-xs text-primary-text/55">{t('content.uploads.since', { d: date(r.since) })}</span> : <span className="text-xs text-support-success">{t('content.uploads.uploadedBy', { who: `\u2068${r.uploadedBy ?? '—'}\u2069`, t: `\u2068${date(r.uploadedAt, true)}\u2069` })}</span>}
      <div className="flex flex-wrap items-center gap-1.5">
        {c.url && (
          <a href={c.url} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-sm text-accent hover:bg-accent/10"><ExternalLink size={13} aria-hidden /> {t('content.openPost')}</a>
        )}
        <Link to={adminContentPath(c._id)} className="inline-flex h-8 items-center rounded-lg px-2.5 text-sm text-primary-text/70 hover:bg-primary-text/[0.06]">{t('content.details')}</Link>
        {canUpdate && onUpload && <AdminButton size="sm" onClick={onUpload}><Upload size={14} aria-hidden /> {t('content.uploads.upload')}</AdminButton>}
        {canUpdate && onNotNeeded && <AdminButton size="sm" variant="secondary" loading={busy} onClick={onNotNeeded}>{t('content.act.notNeeded')}</AdminButton>}
      </div>
    </li>
  )
}

export function AdminPartnerUploadsPage() {
  const { t, num, date } = useCT()
  const { can } = useAdminPermissions()
  const canUpdate = can('partnerContent', 'update')
  const { data, loading, reload } = useApi((signal) => getUploads({ signal }), [])
  const { busy, run } = useAct(reload)
  const [target, setTarget] = useState<UploadRow | null>(null)
  if (!data) return loading ? <LoadingBlock /> : <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>
  const open = data.today.length + data.late.length
  const todayDone = data.doneToday.length
  const list = (rows: UploadRow[]) =>
    rows.map((r) => (
      <Row key={r.content._id} r={r} canUpdate={canUpdate} busy={busy === r.content._id} onUpload={() => setTarget(r)} onNotNeeded={() => void run(r.content._id, () => noFileNeeded(r.content._id), t('content.toast.saved'))} />
    ))
  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader title={t('content.uploads.title')} subtitle={open ? t('content.uploads.subtitle', { n: open }) : t('content.uploads.subtitleNone')} />

      {open === 0 && todayDone === 0 && <SectionCard><EmptyState bare icon={<CheckCircle2 size={22} aria-hidden />} title={t('content.uploads.empty')} description={t('content.uploads.emptyHelp')} /></SectionCard>}

      {data.late.length > 0 && (
        <SectionCard title={t('content.uploads.late', { n: num(data.late.length) })} className="!gap-0 !p-0 [&>div:first-child]:px-5 [&>div:first-child]:pt-4 [&>div:first-child]:pb-3">
          <ul className="divide-y divide-primary-text/[0.08]">{list(data.late)}</ul>
        </SectionCard>
      )}
      {data.today.length > 0 && (
        <SectionCard title={t('content.uploads.today', { n: num(data.today.length) })} className="!gap-0 !p-0 [&>div:first-child]:px-5 [&>div:first-child]:pt-4 [&>div:first-child]:pb-3">
          <ul className="divide-y divide-primary-text/[0.08]">{list(data.today)}</ul>
        </SectionCard>
      )}
      {data.doneToday.length > 0 && (
        <SectionCard title={t('content.uploads.doneToday', { n: num(todayDone) })} className="!gap-0 !p-0 [&>div:first-child]:px-5 [&>div:first-child]:pt-4 [&>div:first-child]:pb-3">
          <ul className="divide-y divide-primary-text/[0.08]">
            {data.doneToday.map((r) => <Row key={r.content._id} r={r} canUpdate={false} />)}
          </ul>
        </SectionCard>
      )}

      <SectionCard title={t('content.uploads.days')}>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {data.days.map((d) => (
            <li key={d.day} className={cn('rounded-xl border px-3 py-2.5', d.total === 0 ? 'border-primary-text/10' : d.allDone ? 'border-support-success/30 bg-support-success/[0.06]' : 'border-support-warning/35 bg-support-warning/[0.08]')}>
              <p className="text-xs text-primary-text/60">{date(d.day)}</p>
              <p className="mt-0.5 text-sm font-semibold text-primary-text">{d.total === 0 ? t('content.uploads.noTasks') : d.allDone ? t('content.uploads.allDone') : t('content.uploads.missing', { n: d.missing })}</p>
            </li>
          ))}
        </ul>
        <p className="text-xs text-primary-text/55">{t('content.uploads.reminder', { h: data.reminder.hour })}</p>
        <div><Pill>{t('content.uploads.storyReminder')}</Pill></div>
      </SectionCard>

      <UploadDialog
        open={target !== null}
        contentId={target?.content._id ?? null}
        title={target ? t('content.uploads.uploadFor', { name: target.content.partner?.name ?? '' }) : ''}
        onClose={() => setTarget(null)}
        onDone={reload}
      />
    </div>
  )
}
