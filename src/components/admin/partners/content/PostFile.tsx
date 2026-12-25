// Where a post's video stands, and what the team can do about it.
import { Download, Film, Trash2, Upload } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { askOriginal, deleteContent, fetchFile, markFile, markGone, noFileNeeded } from '../../../../api/partnerContent.admin'
import { ADMIN_PARTNER_CONTENT_PATH } from '../../../../config/routes'
import type { ContentDetail } from '../../../../types/partnerContentAdmin'
import { AdminButton } from '../../ui/AdminButton'
import { Pill, SectionCard, Segmented } from '../hub/kit'
import { ConfirmDialog } from '../work/shared'
import { useAct, useCT } from './helpers'
import { DownloadButton, UploadDialog } from './parts'

export function PostFile({ card: c, canUpdate, canDelete, onChanged }: { card: ContentDetail; canUpdate: boolean; canDelete: boolean; onChanged: () => void }) {
  const { t, date } = useCT()
  const nav = useNavigate()
  const { busy, run } = useAct(onChanged)
  const [dlg, setDlg] = useState<null | 'delete' | 'gone' | 'upload'>(null)
  const saved = c.file.mediaFile
  const open = canUpdate && ['approved', 'in_review', 'changes', 'owner_unknown'].includes(c.status)
  return (
    <SectionCard title={t('content.item.fileTitle')} subtitle={c.file.askedAt && c.file.state !== 'saved' ? t('content.item.askedOn', { d: date(c.file.askedAt) }) : t(`content.item.fileState_${c.file.state}`)}>
      {saved ? (
        <div className="flex flex-wrap items-center gap-2">
          {saved.source ? <Pill tone={saved.source === 'partner_upload' ? 'success' : 'neutral'}>{t(`content.item.src_${saved.source}`)}</Pill> : null}
          <DownloadButton file={saved} />
        </div>
      ) : null}
      {canUpdate && c.file.state === 'saved' ? (
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-primary-text/70">{t('content.item.markTitle')}</span>
          <Segmented label={t('content.item.markTitle')} disabled={busy !== null} value={c.file.mark ?? 'none'} onChange={(v) => void run('mark', () => markFile(c._id, v === 'none' ? null : v), t('content.toast.saved'))} options={(['none', 'clean', 'watermark'] as const).map((value) => ({ value, label: t(`content.item.mark_${value}`) }))} />
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {open ? <AdminButton size="sm" variant={saved ? 'secondary' : 'primary'} onClick={() => setDlg('upload')}><Upload size={14} aria-hidden /> {t(saved ? 'content.item.replace' : 'content.item.upload')}</AdminButton> : null}
        {canUpdate && (c.file.state === 'task' || (c.status === 'owner_unknown' && !saved)) && c.can.meta && c.platform === 'instagram' ? <AdminButton size="sm" variant="secondary" loading={busy === 'fetch'} onClick={() => void run('fetch', () => fetchFile(c._id), t('content.toast.fileSaved'))}><Download size={14} aria-hidden /> {t('content.uploads.fetch')}</AdminButton> : null}
        {open && c.partner && c.format === 'reel' && !c.file.askedAt && saved?.source !== 'partner_upload' ? <AdminButton size="sm" variant="secondary" loading={busy === 'ask'} onClick={() => void run('ask', () => askOriginal(c._id), t('content.toast.asked'))}><Film size={14} aria-hidden /> {t('content.item.askOriginal')}</AdminButton> : null}
        {canUpdate && c.file.state === 'task' ? <AdminButton size="sm" variant="ghost" loading={busy === 'noFile'} onClick={() => void run('noFile', () => noFileNeeded(c._id), t('content.toast.saved'))}>{t('content.act.notNeeded')}</AdminButton> : null}
        {canUpdate && ['approved', 'in_review'].includes(c.status) ? <AdminButton size="sm" variant="ghost" onClick={() => setDlg('gone')}>{t('content.act.gone')}</AdminButton> : null}
        {canDelete ? <AdminButton size="sm" variant="ghost" className="text-support-error" onClick={() => setDlg('delete')}><Trash2 size={14} aria-hidden /> {t('content.act.delete')}</AdminButton> : null}
      </div>
      <UploadDialog open={dlg === 'upload'} contentId={c._id} title={t('content.item.upload')} onClose={() => setDlg(null)} onDone={onChanged} />
      <ConfirmDialog
        open={dlg === 'gone'}
        title={t('content.dlg.goneTitle')}
        lines={[t('content.dlg.gone1')]}
        confirmLabel={t('content.act.gone')}
        cancelLabel={t('common.cancel')}
        danger
        busy={busy === 'gone'}
        onClose={() => setDlg(null)}
        onConfirm={() => void run('gone', () => markGone(c._id), t('content.toast.gone')).then((ok) => ok && setDlg(null))}
      />
      <ConfirmDialog
        open={dlg === 'delete'}
        title={t('content.dlg.deleteTitle')}
        lines={[t('content.dlg.delete1'), t('content.dlg.delete2')]}
        confirmLabel={t('content.act.delete')}
        cancelLabel={t('common.cancel')}
        danger
        busy={busy === 'delete'}
        onClose={() => setDlg(null)}
        onConfirm={() => void run('delete', () => deleteContent(c._id), t('content.toast.deleted')).then((ok) => ok && nav(ADMIN_PARTNER_CONTENT_PATH))}
      />
    </SectionCard>
  )
}
