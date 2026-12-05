// src/components/admin/website-content/CertificateTab.tsx
import { ExternalLink, FileBadge, ShieldCheck, Trash2, Type } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import {
  getCertificateSettings,
  updateCertificateSettings,
  type ApiCertificateSettings,
} from '../../../api/settings'
import { DOCS_PATH } from '../../../config/routes'
import { useToast } from '../../../context/ToastContext'
import { useAdminPermissions } from '../../../hooks/useAdminPermissions'
import { useContentSectionForm } from '../../../hooks/useContentSectionForm'
import { isPdfUrl } from '../../../hooks/useHealthCertificate'
import { cn } from '../../../lib/cn'
import { focusRingClasses } from '../../ui/interactionStyles'
import { AdminButton } from '../ui/AdminButton'
import { StorePreviewFrame } from '../ui/StorePreviewFrame'
import { BilingualFields, FileDropZone } from './ContentFields'
import { ContentFormSection, ContentSectionLayout, VisibilityCard } from './ContentSectionLayout'
import { CertificatePreview } from './StorePreviews'

interface CertificateValues {
  enabled: boolean
  titleEn: string
  titleAr: string
  /** Saved file URL. */
  fileUrl: string
  /** New file picked but not saved yet. */
  file: File | null
  /** Blob URL of a picked image (not for PDFs). */
  preview: string | null
  removeFile: boolean
}

function toValues(data: ApiCertificateSettings | null | undefined): CertificateValues {
  return {
    enabled: data?.enabled !== false,
    titleEn: data?.titleEn ?? '',
    titleAr: data?.titleAr ?? '',
    fileUrl: data?.fileUrl ?? '',
    file: null,
    preview: null,
    removeFile: false,
  }
}

const snapshot = (values: CertificateValues) =>
  JSON.stringify({
    enabled: values.enabled,
    titleEn: values.titleEn.trim(),
    titleAr: values.titleAr.trim(),
    file: values.file ? `${values.file.name}:${values.file.size}` : null,
    removeFile: values.removeFile,
  })

const fileNameOf = (url: string) => decodeURIComponent(url.split('?')[0].split('/').pop() ?? '')

/** Website Content → Health certificate (the "view certificate" button on the About page). */
export function CertificateTab() {
  const { t } = useTranslation()
  const toast = useToast()
  const { can } = useAdminPermissions()
  const canEdit = can('websiteContent', 'update')

  const form = useContentSectionForm<CertificateValues>({
    initial: toValues(null),
    load: async () => toValues((await getCertificateSettings()).data),
    save: async (values) => {
      const response = await updateCertificateSettings({
        enabled: values.enabled,
        titleEn: values.titleEn.trim(),
        titleAr: values.titleAr.trim(),
        file: values.file,
        removeFile: values.removeFile && !values.file,
      })
      return toValues(response.data)
    },
    snapshot,
  })

  const { values } = form

  const blobUrls = useRef<string[]>([])
  useEffect(() => {
    const urls = blobUrls.current
    return () => urls.forEach((url) => URL.revokeObjectURL(url))
  }, [])

  function pickFile(file: File) {
    let preview: string | null = null
    if (file.type !== 'application/pdf') {
      preview = URL.createObjectURL(file)
      blobUrls.current.push(preview)
    }
    form.update({ file, preview, removeFile: false })
  }

  const savedUrl = values.removeFile ? '' : values.fileUrl.trim()
  const hasFile = Boolean(values.file || savedUrl)
  const isPdf = values.file ? values.file.type === 'application/pdf' : isPdfUrl(savedUrl)
  const imageUrl = values.preview ?? (savedUrl && !isPdf ? savedUrl : null)
  const pdfName = isPdf ? (values.file?.name ?? fileNameOf(savedUrl)) : null

  async function handleSave() {
    try {
      await form.save()
      toast.success(t('admin.websiteContent.save.success'))
    } catch {
      toast.error(t('admin.websiteContent.save.error'))
    }
  }

  return (
    <ContentSectionLayout
      loading={form.loading}
      loadError={form.loaded ? null : form.error}
      onRetry={() => void form.reload()}
      canEdit={canEdit}
      storeHref={`${DOCS_PATH}#authenticity`}
      dirty={form.dirty}
      saving={form.saving}
      error={form.loaded ? form.error : null}
      onSave={() => void handleSave()}
      onDiscard={form.discard}
      previewNote={hasFile ? t('admin.websiteContent.certificate.previewNote') : t('admin.websiteContent.certificate.previewNoFile')}
      preview={(locale) => (
        <StorePreviewFrame
          path={`${DOCS_PATH}#authenticity`}
          locale={locale}
          virtualWidth={1280}
          bodyClassName="max-h-[24rem] pt-10"
          hidden={!values.enabled}
          hiddenLabel={t('admin.websiteContent.certificate.hiddenLabel')}
        >
          <CertificatePreview
            certificate={hasFile ? { fileUrl: imageUrl ?? savedUrl, titleEn: values.titleEn, titleAr: values.titleAr } : null}
          />
        </StorePreviewFrame>
      )}
    >
      <VisibilityCard
        icon={ShieldCheck}
        title={t('admin.settings.certificate.title')}
        description={t('admin.websiteContent.certificate.description')}
        where={t('admin.websiteContent.certificate.where')}
        enabled={values.enabled}
        onEnabledChange={(enabled) => form.update({ enabled })}
        disabled={!canEdit}
      />

      <ContentFormSection
        step={1}
        icon={FileBadge}
        title={t('admin.settings.certificate.file')}
        description={t('admin.settings.certificate.formats')}
      >
        <FileDropZone
          aspectClassName="aspect-[16/9] max-h-72"
          previewUrl={imageUrl}
          fileName={pdfName}
          accept="image/jpeg,image/png,image/webp,application/pdf"
          title={t('admin.settings.certificate.chooseFile')}
          hint={t('admin.websiteContent.certificate.dropHint')}
          replaceLabel={t('admin.websiteContent.replace')}
          disabled={!canEdit}
          onFile={pickFile}
          className={cn(imageUrl && 'bg-white')}
        />
        {hasFile ? (
          <div className="flex flex-wrap items-center gap-2">
            {savedUrl && !values.file ? (
              <a
                href={savedUrl}
                target="_blank"
                rel="noreferrer"
                className={cn('inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-accent hover:bg-accent/10', focusRingClasses)}
              >
                <ExternalLink size={12} aria-hidden />
                {t('admin.settings.certificate.openFile')}
              </a>
            ) : (
              <span className="rounded-full bg-support-warning/12 px-2.5 py-1 text-xs font-medium text-support-warning">
                {t('admin.websiteContent.certificate.newFile')}
              </span>
            )}
            {canEdit ? (
              <AdminButton
                type="button"
                variant="ghost"
                size="sm"
                className="text-support-error hover:bg-support-error/10"
                onClick={() =>
                  // A picked file is just dropped (the saved one stays); otherwise the saved file is removed on save.
                  form.update(values.file ? { file: null, preview: null } : { removeFile: true })
                }
              >
                <Trash2 size={14} aria-hidden />
                {values.file && values.fileUrl && !values.removeFile
                  ? t('admin.websiteContent.certificate.undoPick')
                  : t('admin.settings.certificate.remove')}
              </AdminButton>
            ) : null}
          </div>
        ) : values.removeFile ? (
          <p className="text-xs text-support-warning">{t('admin.websiteContent.certificate.willRemove')}</p>
        ) : null}
      </ContentFormSection>

      <ContentFormSection step={2} icon={Type} title={t('admin.websiteContent.certificate.captionTitle')}>
        <BilingualFields
          label={t('admin.websiteContent.certificate.caption')}
          en={values.titleEn}
          ar={values.titleAr}
          onEnChange={(titleEn) => form.update({ titleEn })}
          onArChange={(titleAr) => form.update({ titleAr })}
          help={t('admin.settings.certificate.titleHint')}
          maxLength={120}
        />
      </ContentFormSection>
    </ContentSectionLayout>
  )
}
