// src/pages/admin/AdminPartnerLooseContentPage.tsx — posts that tag us and belong to no task.
import { CheckCircle2, Plug, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getLoose, metaSync } from '../../api/partnerContent.admin'
import { useAct, useCT } from '../../components/admin/partners/content/helpers'
import { KnownGroup, UnknownGroup } from '../../components/admin/partners/content/LooseCards'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { AdminPageHeader, ErrorBlock, LoadingBlock, SectionCard, Segmented } from '../../components/admin/partners/hub/kit'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { ADMIN_PARTNER_CONTENT_SETTINGS_PATH } from '../../config/routes'
import { useToast } from '../../context/ToastContext'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'

const PAGE = 10

export function AdminPartnerLooseContentPage() {
  const { t, num, date } = useCT()
  const toast = useToast()
  const { can } = useAdminPermissions()
  const canUpdate = can('partnerContent', 'update')
  const { data, loading, reload } = useApi((signal) => getLoose({ signal }), [])
  const { busy, run } = useAct(reload)
  const [picked, setPicked] = useState<'known' | 'unknown' | null>(null)
  const [shown, setShown] = useState(PAGE)
  if (!data) return loading ? <LoadingBlock /> : <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>
  const side = picked ?? (data.known.length || !data.unknown.length ? 'known' : 'unknown')
  const posts = (rows: { posts: unknown[] }[]) => rows.reduce((sum, g) => sum + g.posts.length, 0)
  const groups = data[side]
  const sync = () => run('sync', async () => {
    const r = (await metaSync()).data
    if (r) toast.success(t('content.settings.syncDone'), t('content.settings.syncResult', { found: num(r.found), n: num(r.new), u: num(r.updated) }))
  })
  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader
        title={t('content.loose.title')}
        subtitle={t('content.loose.subtitle')}
        actions={canUpdate && data.metaOn ? <AdminButton size="sm" variant="secondary" loading={busy === 'sync'} onClick={() => void sync()}><RefreshCw size={15} aria-hidden /> {t('content.settings.sync')}</AdminButton> : undefined}
      />
      {!data.metaOn ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-primary-text/[0.045] px-4 py-3.5">
          <p className="flex min-w-0 flex-1 basis-64 items-start gap-2.5 text-sm text-primary-text"><Plug size={17} aria-hidden className="mt-0.5 shrink-0 text-accent" />{t('content.loose.off')}</p>
          <Link to={ADMIN_PARTNER_CONTENT_SETTINGS_PATH} className="text-sm font-semibold text-accent hover:underline">{t('content.loose.toSettings')}</Link>
        </div>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented value={side} label={t('content.loose.whose')} onChange={(v) => { setPicked(v); setShown(PAGE) }} options={(['known', 'unknown'] as const).map((value) => ({ value, label: `${t(`content.loose.${value}`)} (${num(posts(data[value]))})` }))} />
        <p className="text-xs text-primary-text/70">{[data.waiting ? t('content.loose.waiting', { n: num(data.waiting) }) : null, data.lastSyncAt ? t('content.loose.lastSync', { d: date(data.lastSyncAt, true) }) : null].filter(Boolean).join(' · ')}</p>
      </div>
      {groups.length === 0 ? (
        <SectionCard><EmptyState bare icon={<CheckCircle2 size={22} aria-hidden />} title={t(`content.loose.empty_${side}`)} description={t(`content.loose.emptyHelp_${side}`)} /></SectionCard>
      ) : side === 'known' ? (
        data.known.slice(0, shown).map((g) => <KnownGroup key={g.key} g={g} canUpdate={canUpdate} onChanged={reload} />)
      ) : (
        data.unknown.slice(0, shown).map((g) => <UnknownGroup key={g.key} g={g} canUpdate={canUpdate} onChanged={reload} />)
      )}
      {groups.length > shown ? <AdminButton variant="secondary" className="self-center" onClick={() => setShown(shown + PAGE)}>{t('content.loose.more', { n: num(groups.length - shown) })}</AdminButton> : null}
    </div>
  )
}
