// src/components/admin/website-content/InstagramTab.tsx
import { Images, LayoutGrid, Link2, Plus } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import {
  getInstagramSettings,
  getSocialSettings,
  INSTAGRAM_MAX_POSTS,
  SOCIAL_KEYS,
  updateInstagramSettings,
  type ApiInstagramSettings,
  type ApiSocialLinks,
} from '../../../api/settings'
import { HOME_PATH } from '../../../config/routes'
import { useToast } from '../../../context/ToastContext'
import { useAdminPermissions } from '../../../hooks/useAdminPermissions'
import { useContentSectionForm } from '../../../hooks/useContentSectionForm'
import { cn } from '../../../lib/cn'
import { moveItem, nextListKey } from '../../../utils/listEditing'
import { AdminButton } from '../ui/AdminButton'
import { AdminField } from '../ui/AdminField'
import { adminInputClass } from '../ui/adminInputStyles'
import { StorePreviewFrame } from '../ui/StorePreviewFrame'
import { FileDropZone, IconInput, ListItemActions, ShowOnStoreCheckbox } from './ContentFields'
import { ContentFormSection, ContentSectionLayout, VisibilityCard } from './ContentSectionLayout'
import { FooterPreview } from './StorePreviews'

interface SlotValues {
  key: string
  enabled: boolean
  image: string
  postUrl: string
  alt: string
  file: File | null
  preview: string | null
}

interface InstagramValues {
  enabled: boolean
  slots: SlotValues[]
  /** Read-only: drawn in the footer preview. */
  social: ApiSocialLinks
}

const EMPTY_SOCIAL = Object.fromEntries(SOCIAL_KEYS.map((key) => [key, ''])) as unknown as ApiSocialLinks

const emptySlot = (): SlotValues => ({
  key: nextListKey('photo'),
  enabled: true,
  image: '',
  postUrl: '',
  alt: '',
  file: null,
  preview: null,
})

/** Saved photos in order; slots saved without an image (old data) are dropped. */
function toSlots(data: ApiInstagramSettings | null | undefined): SlotValues[] {
  const slots = (data?.posts ?? [])
    .filter((post) => post.image?.trim())
    .map((post) => ({
      key: nextListKey('photo'),
      enabled: post.enabled !== false,
      image: post.image ?? '',
      postUrl: post.postUrl ?? '',
      alt: post.alt ?? '',
      file: null,
      preview: post.image?.trim() || null,
    }))
  return slots.length ? slots : [emptySlot()]
}

const snapshot = (values: InstagramValues) =>
  JSON.stringify({
    enabled: values.enabled,
    slots: values.slots.map((slot) => ({
      enabled: slot.enabled,
      image: slot.image,
      postUrl: slot.postUrl.trim(),
      alt: slot.alt.trim(),
      file: slot.file ? `${slot.file.name}:${slot.file.size}` : null,
    })),
  })

/** Website Content → Footer Instagram (photos under "Follow us on Instagram"). */
export function InstagramTab() {
  const { t } = useTranslation()
  const toast = useToast()
  const { can } = useAdminPermissions()
  const canEdit = can('websiteContent', 'update')

  const form = useContentSectionForm<InstagramValues>({
    initial: { enabled: true, slots: toSlots(null), social: EMPTY_SOCIAL },
    load: async () => {
      const [instagram, social] = await Promise.all([
        getInstagramSettings(),
        getSocialSettings().catch(() => null),
      ])
      return { enabled: instagram.data.enabled !== false, slots: toSlots(instagram.data), social: { ...EMPTY_SOCIAL, ...social?.data } }
    },
    save: async (values) => {
      const response = await updateInstagramSettings(
        values.slots.map(({ enabled, image, postUrl, alt }) => ({ enabled, image, postUrl: postUrl.trim(), alt: alt.trim() })),
        values.slots.map((slot) => slot.file),
        values.enabled,
      )
      return { ...values, enabled: response.data.enabled !== false, slots: toSlots(response.data) }
    },
    snapshot,
  })

  const { values } = form

  // Blob URLs for picked images; freed when leaving the tab.
  const blobUrls = useRef<string[]>([])
  useEffect(() => {
    const urls = blobUrls.current
    return () => urls.forEach((url) => URL.revokeObjectURL(url))
  }, [])
  const previewFor = (file: File) => {
    const url = URL.createObjectURL(file)
    blobUrls.current.push(url)
    return url
  }

  const setSlot = (index: number, patch: Partial<SlotValues>) =>
    form.update((previous) => ({
      ...previous,
      slots: previous.slots.map((slot, i) => (i === index ? { ...slot, ...patch } : slot)),
    }))

  const setSlots = (slots: SlotValues[]) => form.update({ slots })
  const photoLabel = (index: number) => t('admin.websiteContent.instagram.photoLabel', { number: index + 1 })

  // Every photo needs an image; the first gap found is shown next to Save.
  const emptyIndex = values.slots.findIndex((slot) => !slot.file && !slot.image.trim())
  const invalidReason = emptyIndex >= 0 ? t('admin.websiteContent.instagram.needImage', { item: photoLabel(emptyIndex) }) : null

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
      invalidReason={invalidReason}
      onSave={() => void handleSave()}
      onDiscard={form.discard}
      previewNote={t('admin.websiteContent.instagram.previewNote')}
      preview={(locale) => (
        <StorePreviewFrame
          path="/"
          locale={locale}
          virtualWidth={1280}
          bodyClassName="max-h-[24rem]"
          hidden={!values.enabled}
          hiddenLabel={t('admin.websiteContent.preview.hiddenOnStore')}
        >
          <FooterPreview
            social={values.social}
            posts={values.slots.map((slot, index) => ({ index, enabled: slot.enabled, image: slot.preview ?? '', postUrl: slot.postUrl, alt: slot.alt }))}
          />
        </StorePreviewFrame>
      )}
    >
      <VisibilityCard
        icon={Images}
        title={t('admin.websiteContent.instagram.title')}
        description={t('admin.websiteContent.instagram.description')}
        where={t('admin.websiteContent.instagram.where')}
        enabled={values.enabled}
        onEnabledChange={(enabled) => form.update({ enabled })}
        disabled={!canEdit}
      />

      <ContentFormSection
        step={1}
        icon={LayoutGrid}
        title={t('admin.websiteContent.instagram.tilesTitle')}
        description={t('admin.websiteContent.instagram.tilesHint', { max: INSTAGRAM_MAX_POSTS })}
        aside={
          <span className="shrink-0 rounded-full bg-primary-text/[0.06] px-2 py-0.5 text-xs text-secondary-text tabular-nums">
            {values.slots.length}/{INSTAGRAM_MAX_POSTS}
          </span>
        }
      >
        <ul className="grid gap-4 sm:grid-cols-2">
          {values.slots.map((slot, index) => (
            <li
              key={slot.key}
              className={cn(
                'flex flex-col gap-3 rounded-xl border border-primary-text/10 bg-primary-text/[0.02] p-3',
                !slot.enabled && 'border-dashed opacity-70',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-sm font-medium text-primary-text">
                  <span className="flex size-6 items-center justify-center rounded-full bg-accent/12 text-xs font-semibold text-accent tabular-nums">
                    {index + 1}
                  </span>
                  {photoLabel(index)}
                </span>
                <span className="flex items-center gap-0.5">
                  <ShowOnStoreCheckbox
                    itemLabel={photoLabel(index)}
                    checked={slot.enabled}
                    disabled={!canEdit}
                    onChange={(enabled) => setSlot(index, { enabled })}
                  />
                  <ListItemActions
                    index={index}
                    count={values.slots.length}
                    onMove={(from, to) => setSlots(moveItem(values.slots, from, to))}
                    onRemove={() => setSlots(values.slots.filter((_, i) => i !== index))}
                    removeLabel={t('admin.websiteContent.instagram.removePhoto')}
                    disabled={!canEdit}
                  />
                </span>
              </div>
              <FileDropZone
                aspectClassName="aspect-square"
                previewUrl={slot.preview}
                accept="image/jpeg,image/png,image/webp"
                title={t('admin.websiteContent.instagram.upload')}
                hint={t('admin.websiteContent.imageFormats')}
                replaceLabel={t('admin.websiteContent.replace')}
                disabled={!canEdit}
                onFile={(file) => setSlot(index, { file, preview: previewFor(file) })}
              />
              <AdminField label={t('admin.settings.instagram.postUrl')}>
                {({ id, describedBy }) => (
                  <IconInput
                    id={id}
                    aria-describedby={describedBy}
                    icon={<Link2 size={15} />}
                    type="url"
                    dir="ltr"
                    placeholder="https://instagram.com/p/…"
                    value={slot.postUrl}
                    onChange={(event) => setSlot(index, { postUrl: event.target.value })}
                  />
                )}
              </AdminField>
              <AdminField label={t('admin.settings.instagram.alt')} help={index === 0 ? t('admin.websiteContent.instagram.altHint') : undefined}>
                {({ id, describedBy }) => (
                  <input
                    id={id}
                    aria-describedby={describedBy}
                    type="text"
                    maxLength={200}
                    placeholder={t('admin.settings.instagram.altPlaceholder')}
                    value={slot.alt}
                    onChange={(event) => setSlot(index, { alt: event.target.value })}
                    className={adminInputClass}
                  />
                )}
              </AdminField>
            </li>
          ))}
        </ul>
        <AdminButton
          type="button"
          variant="secondary"
          className="self-start"
          disabled={!canEdit || values.slots.length >= INSTAGRAM_MAX_POSTS}
          onClick={() => setSlots([...values.slots, emptySlot()])}
        >
          <Plus size={15} aria-hidden />
          {t('admin.websiteContent.instagram.addPhoto')}
        </AdminButton>
      </ContentFormSection>
    </ContentSectionLayout>
  )
}
