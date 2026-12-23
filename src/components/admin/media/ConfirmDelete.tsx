import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../../context/ToastContext'
import { AdminButton } from '../ui/AdminButton'
import { Dialog } from '../ui/Dialog'

export interface Deleting {
  title: string
  run: () => Promise<unknown>
}

export function ConfirmDelete({ what, onClose, onDone }: { what: Deleting; onClose: () => void; onDone: () => void }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  async function run() {
    setBusy(true)
    try {
      await what.run()
      onDone()
    } catch (error) {
      toast.error(t('admin.media.deleteFailed'), error instanceof Error ? error.message : undefined)
      setBusy(false)
    }
  }
  return (
    <Dialog
      open
      size="sm"
      title={what.title}
      onClose={() => !busy && onClose()}
      footer={
        <div className="flex justify-end gap-2">
          <AdminButton variant="ghost" disabled={busy} onClick={onClose}>{t('admin.media.cancel')}</AdminButton>
          <AdminButton variant="danger" loading={busy} onClick={() => void run()}>{t('admin.media.delete')}</AdminButton>
        </div>
      }
    >
      <p className="text-sm leading-6 text-secondary-text">{t('admin.media.deleteHelp')}</p>
    </Dialog>
  )
}
