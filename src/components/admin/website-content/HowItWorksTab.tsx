// src/components/admin/website-content/HowItWorksTab.tsx
import { ChevronDown, Film, Heading, ListOrdered, PlayCircle, Plus, Video } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  getHowItWorksSettings,
  HOW_IT_WORKS_MAX_STEPS,
  updateHowItWorksSettings,
  type ApiHowItWorksSettings,
} from '../../../api/settings'
import { HOME_PATH } from '../../../config/routes'
import { useToast } from '../../../context/ToastContext'
import { useAdminPermissions } from '../../../hooks/useAdminPermissions'
import { useContentSectionForm } from '../../../hooks/useContentSectionForm'
import { cn } from '../../../lib/cn'
import { isMissingText, moveItem, nextListKey } from '../../../utils/listEditing'
import { resolveVideoEmbed } from '../../../utils/videoEmbed'
import { focusRingClasses } from '../../ui/interactionStyles'
import { AdminButton } from '../ui/AdminButton'
import { AdminField } from '../ui/AdminField'
import { StorePreviewFrame } from '../ui/StorePreviewFrame'
import { BilingualFields, FileDropZone, IconInput, ListItemActions, ShowOnStoreCheckbox } from './ContentFields'
import { ContentFormSection, ContentSectionLayout, VisibilityCard } from './ContentSectionLayout'
import { HowItWorksPreview } from './StorePreviews'

/** The server needs at least 2 characters per step title / description. */
const STEP_MIN_LENGTH = 2

interface StepValues {
  key: string
  enabled: boolean
  titleEn: string
  titleAr: string
  descriptionEn: string
  descriptionAr: string
}

interface HowItWorksValues {
  enabled: boolean
  titleEn: string
  titleAr: string
  videoUrl: string
  /** Saved thumbnail URL. */
  thumbnailImage: string
  /** New thumbnail picked but not saved yet. */
  thumbnailFile: File | null
  thumbnailPreview: string | null
  steps: StepValues[]
}

const emptyStep = (): StepValues => ({
  key: nextListKey('step'),
  enabled: true,
  titleEn: '',
  titleAr: '',
  descriptionEn: '',
  descriptionAr: '',
})

function toValues(data: ApiHowItWorksSettings | null | undefined): HowItWorksValues {
  const steps = (data?.steps ?? []).map((step) => ({
    key: nextListKey('step'),
    enabled: step.enabled !== false,
    titleEn: step.titleEn || step.title || '',
    titleAr: step.titleAr || '',
    descriptionEn: step.descriptionEn || step.description || '',
    descriptionAr: step.descriptionAr || '',
  }))
  return {
    enabled: data?.enabled !== false,
    titleEn: data?.titleEn || data?.title || '',
    titleAr: data?.titleAr || '',
    videoUrl: data?.videoUrl ?? '',
    thumbnailImage: data?.thumbnailImage ?? '',
    thumbnailFile: null,
    thumbnailPreview: data?.thumbnailImage?.trim() || null,
    steps: steps.length ? steps : [emptyStep()],
  }
}

function toApi(values: HowItWorksValues): ApiHowItWorksSettings {
  return {
    enabled: values.enabled,
    title: values.titleEn.trim(),
    titleEn: values.titleEn.trim(),
    titleAr: values.titleAr.trim(),
    videoUrl: values.videoUrl.trim(),
    thumbnailImage: values.thumbnailImage,
    steps: values.steps.map((step, index) => ({
      index,
      enabled: step.enabled,
      title: step.titleEn.trim(),
      titleEn: step.titleEn.trim(),
      titleAr: step.titleAr.trim(),
      description: step.descriptionEn.trim(),
      descriptionEn: step.descriptionEn.trim(),
      descriptionAr: step.descriptionAr.trim(),
    })),
  }
}

const snapshot = (values: HowItWorksValues) =>
  JSON.stringify({
    ...toApi(values),
    file: values.thumbnailFile ? `${values.thumbnailFile.name}:${values.thumbnailFile.size}` : null,
  })

/** Website Content → How it works (home page video + steps). */
export function HowItWorksTab() {
  const { t } = useTranslation()
  const toast = useToast()
  const { can } = useAdminPermissions()
  const canEdit = can('websiteContent', 'update')
  const [openStep, setOpenStep] = useState(0)

  const form = useContentSectionForm<HowItWorksValues>({
    initial: toValues(null),
    load: async () => toValues((await getHowItWorksSettings()).data),
    save: async (values) => {
      const { steps, ...rest } = toApi(values)
      const response = await updateHowItWorksSettings(
        {
          enabled: rest.enabled,
          titleEn: rest.titleEn,
          titleAr: rest.titleAr,
          videoUrl: rest.videoUrl,
          thumbnailImage: rest.thumbnailImage,
          steps: steps.map(({ enabled, titleEn, titleAr, descriptionEn, descriptionAr }) => ({
            enabled,
            titleEn,
            titleAr,
            descriptionEn,
            descriptionAr,
          })),
        },
        values.thumbnailFile,
      )
      return toValues(response.data)
    },
    snapshot,
  })

  const { values } = form

  // Free the blob URL of an unsaved thumbnail once it's replaced.
  const blobUrl = values.thumbnailFile ? values.thumbnailPreview : null
  useEffect(() => {
    if (!blobUrl) return
    return () => URL.revokeObjectURL(blobUrl)
  }, [blobUrl])

  const setStep = (index: number, patch: Partial<StepValues>) =>
    form.update((previous) => ({
      ...previous,
      steps: previous.steps.map((step, i) => (i === index ? { ...step, ...patch } : step)),
    }))

  const setSteps = (steps: StepValues[]) => form.update({ steps })
  const addStep = () => {
    setSteps([...values.steps, emptyStep()])
    setOpenStep(values.steps.length)
  }
  const removeStep = (index: number) => {
    setSteps(values.steps.filter((_, i) => i !== index))
    setOpenStep(-1)
  }
  const moveStep = (from: number, to: number) => {
    setSteps(moveItem(values.steps, from, to))
    if (openStep === from) setOpenStep(to)
  }

  const videoKnown = Boolean(resolveVideoEmbed(values.videoUrl))
  const videoError = values.videoUrl.trim() && !videoKnown ? t('admin.websiteContent.howItWorks.videoUnknown') : null

  // Heading and every step need both languages; the first gap found is shown next to Save.
  const missingText = (() => {
    const heading = t('admin.websiteContent.howItWorks.headingLabel')
    if (isMissingText(values.titleEn, STEP_MIN_LENGTH)) return t('admin.websiteContent.missing.titleEn', { item: heading })
    if (isMissingText(values.titleAr, STEP_MIN_LENGTH)) return t('admin.websiteContent.missing.titleAr', { item: heading })
    for (const [index, step] of values.steps.entries()) {
      const item = t('admin.websiteContent.howItWorks.stepLabel', { number: index + 1 })
      if (isMissingText(step.titleEn, STEP_MIN_LENGTH)) return t('admin.websiteContent.missing.titleEn', { item })
      if (isMissingText(step.titleAr, STEP_MIN_LENGTH)) return t('admin.websiteContent.missing.titleAr', { item })
      if (isMissingText(step.descriptionEn, STEP_MIN_LENGTH)) return t('admin.websiteContent.missing.descriptionEn', { item })
      if (isMissingText(step.descriptionAr, STEP_MIN_LENGTH)) return t('admin.websiteContent.missing.descriptionAr', { item })
    }
    return null
  })()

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
      storeHref={HOME_PATH}
      dirty={form.dirty}
      saving={form.saving}
      error={form.loaded ? form.error : null}
      invalidReason={videoError ?? missingText}
      onSave={() => void handleSave()}
      onDiscard={form.discard}
      previewNote={t('admin.websiteContent.howItWorks.previewNote')}
      preview={(locale) => (
        <StorePreviewFrame
          path="/"
          locale={locale}
          virtualWidth={1280}
          bodyClassName="max-h-[30rem]"
          hidden={!values.enabled}
          hiddenLabel={t('admin.websiteContent.preview.hiddenOnStore')}
        >
          <HowItWorksPreview settings={toApi(values)} thumbnail={values.thumbnailPreview} />
        </StorePreviewFrame>
      )}
    >
      <VisibilityCard
        icon={PlayCircle}
        title={t('admin.websiteContent.howItWorks.title')}
        description={t('admin.websiteContent.howItWorks.description')}
        where={t('admin.websiteContent.howItWorks.where')}
        enabled={values.enabled}
        onEnabledChange={(enabled) => form.update({ enabled })}
        disabled={!canEdit}
      />

      <ContentFormSection step={1} icon={Heading} title={t('admin.websiteContent.howItWorks.sectionTitle')}>
        <BilingualFields
          label={t('admin.websiteContent.howItWorks.headingLabel')}
          en={values.titleEn}
          ar={values.titleAr}
          onEnChange={(titleEn) => form.update({ titleEn })}
          onArChange={(titleAr) => form.update({ titleAr })}
          help={t('admin.websiteContent.howItWorks.headingHint')}
          required
          maxLength={120}
        />
      </ContentFormSection>

      <ContentFormSection
        step={2}
        icon={Film}
        title={t('admin.websiteContent.howItWorks.videoBlock')}
        description={t('admin.websiteContent.howItWorks.videoHint')}
      >
        <div className="grid gap-4 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] sm:items-start">
          <FileDropZone
            previewUrl={values.thumbnailPreview}
            accept="image/jpeg,image/png,image/webp"
            title={t('admin.websiteContent.howItWorks.uploadThumbnail')}
            hint={t('admin.websiteContent.imageFormats')}
            replaceLabel={t('admin.websiteContent.replace')}
            disabled={!canEdit}
            onFile={(file) =>
              form.update({
                thumbnailFile: file,
                thumbnailPreview: URL.createObjectURL(file),
              })
            }
          />
          <AdminField
            label={t('admin.websiteContent.howItWorks.videoUrl')}
            help={
              videoKnown
                ? t('admin.websiteContent.howItWorks.videoOk')
                : t('admin.websiteContent.howItWorks.videoUrlHint')
            }
            error={videoError}
          >
            {({ id, describedBy }) => (
              <IconInput
                id={id}
                aria-describedby={describedBy}
                aria-invalid={Boolean(videoError)}
                icon={<Video size={15} />}
                type="url"
                dir="ltr"
                placeholder="https://www.youtube.com/watch?v=…"
                value={values.videoUrl}
                onChange={(event) => form.update({ videoUrl: event.target.value })}
              />
            )}
          </AdminField>
        </div>
      </ContentFormSection>

      <ContentFormSection
        step={3}
        icon={ListOrdered}
        title={t('admin.websiteContent.howItWorks.stepsHeading')}
        description={t('admin.websiteContent.howItWorks.stepsHint', { max: HOW_IT_WORKS_MAX_STEPS })}
        aside={
          <span className="shrink-0 rounded-full bg-primary-text/[0.06] px-2 py-0.5 text-xs text-secondary-text tabular-nums">
            {values.steps.length}/{HOW_IT_WORKS_MAX_STEPS}
          </span>
        }
      >
        <ol className="flex flex-col gap-2">
          {values.steps.map((step, index) => {
            const open = openStep === index
            return (
              <li
                key={step.key}
                className={cn(
                  'overflow-hidden rounded-xl border border-primary-text/10 bg-primary-text/[0.02]',
                  !step.enabled && 'border-dashed opacity-70',
                )}
              >
                <div className="flex items-center gap-2 pe-3">
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpenStep(open ? -1 : index)}
                    className={cn('flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-start', focusRingClasses)}
                  >
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent/12 text-xs font-semibold text-accent tabular-nums">
                      {index + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-primary-text">
                        {step.titleEn.trim() ||
                          step.titleAr.trim() ||
                          t('admin.websiteContent.howItWorks.stepLabel', {
                            number: index + 1,
                          })}
                      </span>
                      {!open && (step.descriptionEn.trim() || step.descriptionAr.trim()) ? (
                        <span className="block truncate text-xs text-secondary-text">
                          {step.descriptionEn.trim() || step.descriptionAr.trim()}
                        </span>
                      ) : null}
                    </span>
                    <ChevronDown
                      size={16}
                      aria-hidden
                      className={cn('shrink-0 text-secondary-text transition-transform', open && 'rotate-180')}
                    />
                  </button>
                  <ShowOnStoreCheckbox
                    itemLabel={t('admin.websiteContent.howItWorks.stepLabel', {
                      number: index + 1,
                    })}
                    checked={step.enabled}
                    disabled={!canEdit}
                    onChange={(enabled) => setStep(index, { enabled })}
                  />
                  <ListItemActions
                    index={index}
                    count={values.steps.length}
                    onMove={moveStep}
                    onRemove={() => removeStep(index)}
                    removeLabel={t('admin.websiteContent.howItWorks.removeStep')}
                    disabled={!canEdit}
                  />
                </div>
                {open ? (
                  <div className="flex flex-col gap-4 border-t border-primary-text/10 px-4 py-4">
                    <BilingualFields
                      label={t('admin.websiteContent.howItWorks.stepTitle')}
                      en={step.titleEn}
                      ar={step.titleAr}
                      onEnChange={(titleEn) => setStep(index, { titleEn })}
                      onArChange={(titleAr) => setStep(index, { titleAr })}
                      required
                      maxLength={120}
                    />
                    <BilingualFields
                      label={t('admin.websiteContent.howItWorks.stepDescription')}
                      en={step.descriptionEn}
                      ar={step.descriptionAr}
                      onEnChange={(descriptionEn) => setStep(index, { descriptionEn })}
                      onArChange={(descriptionAr) => setStep(index, { descriptionAr })}
                      multiline
                      required
                      maxLength={500}
                    />
                  </div>
                ) : null}
              </li>
            )
          })}
        </ol>
        <AdminButton
          type="button"
          variant="secondary"
          className="self-start"
          disabled={!canEdit || values.steps.length >= HOW_IT_WORKS_MAX_STEPS}
          onClick={addStep}
        >
          <Plus size={15} aria-hidden />
          {t('admin.websiteContent.howItWorks.addStep')}
        </AdminButton>
      </ContentFormSection>
    </ContentSectionLayout>
  )
}
