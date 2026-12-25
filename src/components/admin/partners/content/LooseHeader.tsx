// The top of both pages of posts nobody submitted: the title, «read from Meta», and whether the connection is on.
import { Plug, RefreshCw } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { metaSync } from '../../../../api/partnerContent.admin'
import { ADMIN_PARTNER_CONTENT_SETTINGS_PATH } from '../../../../config/routes'
import { useToast } from '../../../../context/ToastContext'
import type { LooseData } from '../../../../types/partnerContentAdmin'
import { AdminButton } from '../../ui/AdminButton'
import { AdminPageHeader } from '../hub/kit'
import { useAct, useCT } from './helpers'

export function LooseHeader({ title, subtitle, data, canUpdate, note, onSynced, children }: { title: string; subtitle: string; data: LooseData; canUpdate: boolean; note?: string | null; onSynced: () => void; children?: ReactNode }) {
  const { t, num, date } = useCT()
  const toast = useToast()
  const { busy, run } = useAct(onSynced)
  const sync = () => run('sync', async () => {
    const r = (await metaSync()).data
    if (r) toast.success(t('content.settings.syncDone'), t('content.settings.syncResult', { found: num(r.found), n: num(r.new), u: num(r.updated) }))
  })
  const facts = [note, data.lastSyncAt ? t('content.loose.lastSync', { d: date(data.lastSyncAt, true) }) : null].filter(Boolean).join(' · ')
  return (
    <>
      <AdminPageHeader
        title={title}
        subtitle={subtitle}
        actions={canUpdate && data.metaOn ? <AdminButton size="sm" variant="secondary" loading={busy === 'sync'} onClick={() => void sync()}><RefreshCw size={15} aria-hidden /> {t('content.settings.sync')}</AdminButton> : undefined}
      />
      {!data.metaOn ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-primary-text/[0.045] px-4 py-3.5">
          <p className="flex min-w-0 flex-1 basis-64 items-start gap-2.5 text-sm text-primary-text"><Plug size={17} aria-hidden className="mt-0.5 shrink-0 text-accent" />{t('content.loose.off')}</p>
          <Link to={ADMIN_PARTNER_CONTENT_SETTINGS_PATH} className="text-sm font-semibold text-accent hover:underline">{t('content.loose.toSettings')}</Link>
        </div>
      ) : null}
      {children || facts ? <div className="flex flex-wrap items-center justify-between gap-3">{children}{facts ? <p className="text-xs text-primary-text/70">{facts}</p> : null}</div> : null}
    </>
  )
}

export function MoreGroups({ left, onMore }: { left: number; onMore: () => void }) {
  const { t, num } = useCT()
  return left > 0 ? <AdminButton variant="secondary" className="self-center" onClick={onMore}>{t('content.loose.more', { n: num(left) })}</AdminButton> : null
}
