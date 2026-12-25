// The videos the team still has to bring, one card for each: a part of the review page.
import { CheckCircle2, Images } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getUploads } from '../../../../api/partnerContent.admin'
import { useCT } from './helpers'
import { DoneRow, UploadCard } from './UploadCard'
import { useApi } from '../hub/hooks'
import { ErrorBlock, LoadingBlock, SectionCard, Segmented } from '../hub/kit'
import { NumberTiles } from '../people/shared'
import { adminButtonClasses } from '../../ui/adminButtonStyles'
import { EmptyState } from '../../ui/EmptyState'
import { ADMIN_MEDIA_PATH } from '../../../../config/routes'
import { useAuth } from '../../../../context/AuthContext'
import { refreshContentBadges } from '../../../../hooks/useAdminNavBadges'
import { useAdminPermissions } from '../../../../hooks/useAdminPermissions'
import { onUploadDone } from '../../../../lib/mediaUploads'
import type { UploadRow } from '../../../../types/partnerContentAdmin'

type Whose = 'all' | 'mine' | 'free'
/** A story this close to vanishing comes before everything. */
const URGENT_HOURS = 24

export function UploadTasks({ onChanged }: { onChanged: () => void }) {
  const { t, num } = useCT()
  const { user } = useAuth()
  const { can } = useAdminPermissions()
  const { data, loading, reload: load } = useApi((signal) => getUploads({ signal }), [])
  const reload = useCallback(() => { load(); onChanged() }, [load, onChanged])
  const [whose, setWhose] = useState<Whose>('all')
  useEffect(
    () =>
      onUploadDone((item) => {
        if (!('content' in item.place)) return
        refreshContentBadges()
        reload()
      }),
    [reload],
  )
  if (!data) return loading ? <LoadingBlock /> : <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>

  const me = user?.id ?? null
  const all = [...data.late, ...data.today]
  const isMine = (r: UploadRow) => r.content.file.claimedBy?._id === me && me !== null
  const isFree = (r: UploadRow) => !r.content.file.claimedBy
  const urgent = (r: UploadRow) => r.content.format === 'story' && r.content.hoursLeft !== null && r.content.hoursLeft > 0 && r.content.hoursLeft <= URGENT_HOURS
  const shown = (rows: UploadRow[]) => rows.filter((r) => whose === 'all' || (whose === 'mine' ? isMine(r) : isFree(r)))
  const groups = [
    { key: 'urgent', rows: shown(all.filter(urgent)) },
    { key: 'today', rows: shown(data.today.filter((r) => !urgent(r))) },
    { key: 'late', rows: shown(data.late.filter((r) => !urgent(r))) },
  ].filter((g) => g.rows.length)
  const by = new Map<string, number>()
  data.doneToday.forEach((r) => by.set(r.uploadedBy ?? t('content.uploads.system'), (by.get(r.uploadedBy ?? t('content.uploads.system')) ?? 0) + 1))

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-primary-text/75">{t('content.uploads.subtitle')}</p>
        <Link to={`${ADMIN_MEDIA_PATH}?tab=partners`} className={adminButtonClasses({ variant: 'secondary', size: 'sm' })}><Images size={15} aria-hidden /> {t('content.uploads.library')}</Link>
      </div>
      <NumberTiles
        tiles={[
          { label: t('content.uploads.left'), value: num(all.length), tone: all.length ? 'warning' : undefined },
          { label: t('content.uploads.nMine'), value: num(all.filter(isMine).length) },
          { label: by.size ? t('content.uploads.doneBy', { list: [...by].map(([name, n]) => `\u2068${name}\u2069 ${num(n)}`).join(t('content.num.comma')) }) : t('content.uploads.nDone'), value: num(data.doneToday.length), tone: data.doneToday.length ? 'success' : undefined },
        ]}
      />

      {all.length ? (
        <Segmented<Whose>
          value={whose}
          onChange={setWhose}
          label={t('content.uploads.whose')}
          options={(['all', 'mine', 'free'] as const).map((value) => ({ value, label: `${t(`content.uploads.w_${value}`)} (${num(value === 'all' ? all.length : all.filter(value === 'mine' ? isMine : isFree).length)})` }))}
        />
      ) : null}

      {groups.map((g) => (
        <section key={g.key} aria-label={t(`content.uploads.g_${g.key}`)} className="flex flex-col gap-3">
          <h2 className="text-base font-bold text-primary-text">{t(`content.uploads.g_${g.key}`)} <span className="font-normal text-primary-text/65 tabular-nums">{num(g.rows.length)}</span></h2>
          {g.rows.map((row) => <UploadCard key={row.content._id} row={row} me={me} metaOn={data.metaOn} canUpdate={can('partnerContent', 'update')} onChanged={reload} />)}
        </section>
      ))}
      {groups.length === 0 ? (
        <SectionCard>
          <EmptyState bare icon={<CheckCircle2 size={22} aria-hidden />} title={t(all.length ? 'content.uploads.noneHere' : 'content.uploads.empty')} description={all.length ? undefined : t('content.uploads.emptyHelp')} />
        </SectionCard>
      ) : null}

      {data.doneToday.length ? (
        <SectionCard title={t('content.uploads.nDone')}>
          <ul className="divide-y divide-primary-text/[0.08]">{data.doneToday.map((r) => <DoneRow key={r.content._id} row={r} />)}</ul>
        </SectionCard>
      ) : null}
      <p className="text-xs text-primary-text/65">{t('content.uploads.reminder', { h: data.reminder.hour })}</p>
    </div>
  )
}
