// src/components/admin/website-content/UtilityBarTab.tsx
import { Megaphone, Plus, Timer } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  getUtilityBarSettings,
  updateUtilityBarSettings,
  UTILITY_BAR_MAX_PROMOS,
  type ApiUtilityBarSettings,
} from '../../../api/settings'
import { HOME_PATH } from '../../../config/routes'
import { useToast } from '../../../context/ToastContext'
import { useAdminPermissions } from '../../../hooks/useAdminPermissions'
import { useContentSectionForm } from '../../../hooks/useContentSectionForm'
import { cn } from '../../../lib/cn'
import { isMissingText, moveItem, nextListKey } from '../../../utils/listEditing'
import { invalidateUtilityBarCache } from '../../../utils/utilityBarCache'
import { AdminButton } from '../ui/AdminButton'
import { AdminField, AdminNumberInput } from '../ui/AdminField'
import { StorePreviewFrame } from '../ui/StorePreviewFrame'
import { BilingualFields, ListItemActions, ShowOnStoreCheckbox } from './ContentFields'
import { ContentFormSection, ContentSectionLayout, VisibilityCard } from './ContentSectionLayout'
import { UtilityBarPreview } from './StorePreviews'

interface PromoValues {
  key: string
  enabled: boolean
  titleEn: string
  titleAr: string
  subtitleEn: string
  subtitleAr: string
}

interface UtilityBarValues {
  enabled: boolean
  rotateIntervalSeconds: string
  promos: PromoValues[]
}

const nextKey = () => nextListKey('promo')
const emptyPromo = (): PromoValues => ({ key: nextKey(), enabled: true, titleEn: '', titleAr: '', subtitleEn: '', subtitleAr: '' })

function toValues(data: ApiUtilityBarSettings | null | undefined): UtilityBarValues {
  const promos = (data?.promos ?? []).map((promo) => ({
    key: nextKey(),
    enabled: promo.enabled !== false,
    titleEn: promo.titleEn || promo.title || '',
    titleAr: promo.titleAr || '',
    subtitleEn: promo.subtitleEn || promo.subtitle || '',
    subtitleAr: promo.subtitleAr || '',
  }))
  return {
    enabled: data?.enabled !== false,
    rotateIntervalSeconds: String(data?.rotateIntervalSeconds ?? 6),
    promos: promos.length ? promos : [emptyPromo()],
  }
}

function toApi(values: UtilityBarValues): ApiUtilityBarSettings {
  return {
    enabled: values.enabled,
    rotateIntervalSeconds: Math.round(Number(values.rotateIntervalSeconds) || 6),
    promos: values.promos.map((promo) => ({
      enabled: promo.enabled,
      title: promo.titleEn.trim(),
      titleEn: promo.titleEn.trim(),
      titleAr: promo.titleAr.trim(),
      subtitle: promo.subtitleEn.trim(),
      subtitleEn: promo.subtitleEn.trim(),
      subtitleAr: promo.subtitleAr.trim(),
    })),
  }
}

/** Comparable snapshot without the React keys. */
const snapshot = (values: UtilityBarValues) => JSON.stringify(toApi(values))

/** Website Content → Offers bar (rotating promos above the store header). */
export function UtilityBarTab() {
  const { t } = useTranslation()
  const toast = useToast()
  const { can } = useAdminPermissions()
  const canEdit = can('websiteContent', 'update')

  const form = useContentSectionForm<UtilityBarValues>({
    initial: { enabled: true, rotateIntervalSeconds: '6', promos: [] },
    load: async () => toValues((await getUtilityBarSettings()).data),
    save: async (values) => {
      const response = await updateUtilityBarSettings(toApi(values))
      invalidateUtilityBarCache()
      return toValues(response.data)
    },
    snapshot,
  })

  const { values } = form
  const setPromos = (promos: PromoValues[]) => form.update({ promos })
  const setPromo = (index: number, patch: Partial<PromoValues>) =>
    setPromos(values.promos.map((promo, i) => (i === index ? { ...promo, ...patch } : promo)))

  const seconds = Number(values.rotateIntervalSeconds)
  const secondsError = Number.isFinite(seconds) && seconds >= 3 && seconds <= 60 ? null : t('admin.websiteContent.utilityBar.secondsRange')
  // Every message needs its title in both languages; the first gap found is shown next to Save.
  const missingTitle = values.promos
    .flatMap((promo, index) => {
      const item = t('admin.websiteContent.utilityBar.messageLabel', { number: index + 1 })
      if (isMissingText(promo.titleEn)) return [t('admin.websiteContent.missing.titleEn', { item })]
      if (isMissingText(promo.titleAr)) return [t('admin.websiteContent.missing.titleAr', { item })]
      return []
    })
    .at(0)
  const invalidReason = secondsError ?? missingTitle ?? null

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
      previewNote={t('admin.websiteContent.utilityBar.previewNote')}
      preview={(locale) => (
        <StorePreviewFrame
          path="/"
          locale={locale}
          virtualWidth={1280}
          hidden={!values.enabled}
          hiddenLabel={t('admin.websiteContent.utilityBar.hiddenLabel')}
        >
          <UtilityBarPreview settings={toApi(values)} />
        </StorePreviewFrame>
      )}
    >
      <VisibilityCard
        icon={Megaphone}
        title={t('admin.websiteContent.utilityBar.cardTitle')}
        description={t('admin.websiteContent.utilityBar.description')}
        where={t('admin.websiteContent.utilityBar.where')}
        enabled={values.enabled}
        onEnabledChange={(enabled) => form.update({ enabled })}
        disabled={!canEdit}
      />

      <ContentFormSection
        step={1}
        icon={Megaphone}
        title={t('admin.websiteContent.utilityBar.slidesTitle')}
        description={t('admin.websiteContent.utilityBar.slidesHint', { max: UTILITY_BAR_MAX_PROMOS })}
        aside={
          <span className="shrink-0 rounded-full bg-primary-text/[0.06] px-2 py-0.5 text-xs text-secondary-text tabular-nums">
            {values.promos.length}/{UTILITY_BAR_MAX_PROMOS}
          </span>
        }
      >
        <ol className="flex flex-col gap-3">
          {values.promos.map((promo, index) => (
            <li
              key={promo.key}
              className={cn(
                'flex flex-col gap-4 rounded-xl border border-primary-text/10 bg-primary-text/[0.02] p-4',
                !promo.enabled && 'border-dashed opacity-70',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-sm font-medium text-primary-text">
                  <span className="flex size-6 items-center justify-center rounded-full bg-accent/12 text-xs font-semibold text-accent tabular-nums">
                    {index + 1}
                  </span>
                  {promo.titleEn.trim() || promo.titleAr.trim() || t('admin.websiteContent.utilityBar.untitled')}
                </span>
                <span className="flex items-center gap-0.5">
                  <ShowOnStoreCheckbox
                    itemLabel={promo.titleEn.trim() || t('admin.websiteContent.utilityBar.untitled')}
                    checked={promo.enabled}
                    disabled={!canEdit}
                    onChange={(enabled) => setPromo(index, { enabled })}
                  />
                  <ListItemActions
                    index={index}
                    count={values.promos.length}
                    onMove={(from, to) => setPromos(moveItem(values.promos, from, to))}
                    onRemove={() => setPromos(values.promos.filter((_, i) => i !== index))}
                    removeLabel={t('admin.websiteContent.utilityBar.removeSlide')}
                    disabled={!canEdit}
                  />
                </span>
              </div>
              <BilingualFields
                label={t('admin.websiteContent.utilityBar.promoTitle')}
                en={promo.titleEn}
                ar={promo.titleAr}
                onEnChange={(titleEn) => setPromo(index, { titleEn })}
                onArChange={(titleAr) => setPromo(index, { titleAr })}
                enPlaceholder={t('admin.websiteContent.utilityBar.titlePlaceholder')}
                required
                maxLength={120}
              />
              <BilingualFields
                label={t('admin.websiteContent.utilityBar.promoSubtitle')}
                en={promo.subtitleEn}
                ar={promo.subtitleAr}
                onEnChange={(subtitleEn) => setPromo(index, { subtitleEn })}
                onArChange={(subtitleAr) => setPromo(index, { subtitleAr })}
                enPlaceholder={t('admin.websiteContent.utilityBar.subtitlePlaceholder')}
                maxLength={160}
              />
            </li>
          ))}
        </ol>
        <AdminButton
          type="button"
          variant="secondary"
          className="self-start"
          disabled={values.promos.length >= UTILITY_BAR_MAX_PROMOS}
          onClick={() => setPromos([...values.promos, emptyPromo()])}
        >
          <Plus size={15} aria-hidden />
          {t('admin.websiteContent.utilityBar.addSlide')}
        </AdminButton>
      </ContentFormSection>

      <ContentFormSection step={2} icon={Timer} title={t('admin.websiteContent.utilityBar.rotateInterval')} description={t('admin.websiteContent.utilityBar.rotateHint')}>
        <AdminField label={t('admin.websiteContent.utilityBar.secondsLabel')} error={secondsError} className="max-w-56">
          {({ id, describedBy }) => (
            <AdminNumberInput
              id={id}
              aria-describedby={describedBy}
              min={3}
              max={60}
              value={values.rotateIntervalSeconds}
              onValueChange={(rotateIntervalSeconds) => form.update({ rotateIntervalSeconds })}
              suffix={t('admin.websiteContent.utilityBar.rotateIntervalUnit')}
            />
          )}
        </AdminField>
      </ContentFormSection>
    </ContentSectionLayout>
  )
}
