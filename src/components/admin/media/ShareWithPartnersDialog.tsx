import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { shareMediaFile, unshareMediaFile } from '../../../api/admin/media'
import { useToast } from '../../../context/ToastContext'
import type { MediaFile, MediaFileProduct } from '../../../types/mediaLibrary'
import { catalogDisplayName } from '../../../utils/catalogDisplayName'
import { BilingualFields } from '../website-content/ContentFields'
import { AdminButton } from '../ui/AdminButton'
import { Dialog } from '../ui/Dialog'
import { ProductSearch } from './ProductSearch'

/** Show a store video to every partner, in the media of their knowledge center; or stop showing it. */
export function ShareWithPartnersDialog({ file, onClose, onDone }: { file: MediaFile; onClose: () => void; onDone: () => void }) {
  const { t, i18n } = useTranslation()
  const toast = useToast()
  const [product, setProduct] = useState<MediaFileProduct | null>(file.shared ? file.shared.product : (file.products[0] ?? null))
  const [choosing, setChoosing] = useState(false)
  const [titleAr, setTitleAr] = useState(file.shared?.titleAr ?? product?.nameAr ?? '')
  const [titleEn, setTitleEn] = useState(file.shared?.titleEn ?? product?.nameEn ?? '')
  const [busy, setBusy] = useState<'share' | 'stop' | null>(null)

  async function run(what: 'share' | 'stop') {
    setBusy(what)
    try {
      if (what === 'share') await shareMediaFile(file._id, { product: product?._id ?? null, titleAr: titleAr.trim(), titleEn: titleEn.trim() })
      else await unshareMediaFile(file._id)
      toast.success(t(what === 'share' ? 'admin.media.share.done' : 'admin.media.share.stopped'))
      onDone()
    } catch (error) {
      toast.error(t('admin.media.saveFailed'), error instanceof Error ? error.message : undefined)
      setBusy(null)
    }
  }

  return (
    <Dialog
      open
      title={t('admin.media.share.title')}
      description={t('admin.media.share.help')}
      onClose={() => !busy && onClose()}
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          {file.shared ? <AdminButton variant="danger" className="me-auto" loading={busy === 'stop'} disabled={busy !== null} onClick={() => void run('stop')}>{t('admin.media.share.stop')}</AdminButton> : null}
          <AdminButton variant="ghost" disabled={busy !== null} onClick={onClose}>{t('admin.media.cancel')}</AdminButton>
          <AdminButton loading={busy === 'share'} disabled={busy !== null || titleAr.trim().length < 2} onClick={() => void run('share')}>{t(file.shared ? 'admin.media.save' : 'admin.media.share.confirm')}</AdminButton>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        <BilingualFields label={t('admin.media.share.name')} ar={titleAr} en={titleEn} onArChange={setTitleAr} onEnChange={setTitleEn} maxLength={120} help={t('admin.media.share.nameHelp')} />
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <p className="min-w-0 flex-1 text-sm text-primary-text">
              {t('admin.media.share.product')}{' '}
              <span className="font-semibold">{product ? catalogDisplayName(product, i18n.language, 'product') : t('admin.media.share.brand')}</span>
            </p>
            {product ? <AdminButton size="sm" variant="ghost" onClick={() => setProduct(null)}>{t('admin.media.share.noProduct')}</AdminButton> : null}
            <AdminButton size="sm" variant="secondary" aria-expanded={choosing} onClick={() => setChoosing(!choosing)}>{t(product ? 'admin.media.share.change' : 'admin.media.share.choose')}</AdminButton>
          </div>
          {choosing ? (
            <ProductSearch
              onPick={(row) => {
                const next = { _id: row._id, nameEn: row.nameEn || row.name || '', nameAr: row.nameAr || '' }
                setProduct(next)
                setChoosing(false)
                if (!titleAr.trim()) setTitleAr(next.nameAr)
                if (!titleEn.trim()) setTitleEn(next.nameEn)
              }}
            />
          ) : null}
        </div>
      </div>
    </Dialog>
  )
}
