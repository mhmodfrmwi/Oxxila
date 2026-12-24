// «ارفع ملف» from the library: pick which approved content is waiting for its file, then send it.
import { useState } from 'react'
import { getUploads } from '../../../../api/partnerContent.admin'
import type { UploadRow } from '../../../../types/partnerContentAdmin'
import { AdminButton } from '../../ui/AdminButton'
import { Dialog } from '../../ui/Dialog'
import { useApi } from '../hub/hooks'
import { useCT } from './helpers'
import { UploadDialog } from './parts'

/** `partner`: only that partner's content. */
export function MissingPicker({ open, partner, onClose, onDone }: { open: boolean; partner?: string; onClose: () => void; onDone: () => void }) {
  const { t } = useCT()
  const { data, loading } = useApi((signal) => (open ? getUploads({ signal }) : Promise.resolve({ success: true, message: '', data: undefined })), [open])
  const [picked, setPicked] = useState<UploadRow | null>(null)
  const rows = [...(data?.late ?? []), ...(data?.today ?? [])].filter((row) => !partner || row.content.partner?._id === partner)
  if (picked) {
    return <UploadDialog open contentId={picked.content._id} title={t('content.uploads.uploadFor', { name: picked.content.partner?.name ?? '' })} onClose={() => { setPicked(null); onClose() }} onDone={onDone} />
  }
  return (
    <Dialog open={open} onClose={onClose} size="md" title={t('content.library.pickTitle')} footer={<AdminButton variant="secondary" onClick={onClose}>{t('common.cancel')}</AdminButton>}>
      {loading ? <p className="text-sm text-primary-text/55">…</p> : rows.length === 0 ? (
        <p className="text-sm text-primary-text/70">{t('content.library.pickNone')}</p>
      ) : (
        <ul className="flex max-h-80 flex-col gap-1.5 overflow-y-auto">
          {rows.map((r) => (
            <li key={r.content._id}>
              <button type="button" onClick={() => setPicked(r)} className="flex w-full flex-col items-start rounded-xl border border-primary-text/10 px-3 py-2 text-start hover:border-accent/40 hover:bg-accent/5">
                <span className="text-sm font-medium text-primary-text">{r.content.partner?.name ?? '—'} · {t(`content.format.${r.content.format}`)}</span>
                <span className="text-xs text-primary-text/55">{t('content.uploads.folder', { name: r.content.partner?.name ?? '—', task: r.folderLabel })}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  )
}
