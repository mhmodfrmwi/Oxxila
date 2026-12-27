// src/components/admin/website-content/PartnerBannersTab.tsx
import { Calculator, Image as ImageIcon, LayoutTemplate, Type, Undo2, Users } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { getPartnerBanners, updatePartnerBanners } from '../../../api/settings'
import { PARTNERS_PATH } from '../../../config/routes'
import { useToast } from '../../../context/ToastContext'
import { useAdminPermissions } from '../../../hooks/useAdminPermissions'
import { useContentSectionForm } from '../../../hooks/useContentSectionForm'
import { PARTNER_PROGRAM_KEY, usePartnerProgram } from '../../../hooks/usePartnerProgram'
import { getPreviewI18n } from '../../../i18n/previewInstance'
import { clearCached } from '../../../lib/requestCache'
import type { PartnerBannerKey, PartnerBanners } from '../../../types/partnerHub'
import { BANNER_DEFAULTS, bannerProblem } from '../../../utils/partnerBanners'
import { PartnerBandView } from '../../partners/PartnerBand'
import { ProgramHero } from '../../partners/ProgramHero'
import { AdminButton } from '../ui/AdminButton'
import { AdminField } from '../ui/AdminField'
import { AdminSwitch } from '../ui/AdminSwitch'
import { StorePreviewFrame } from '../ui/StorePreviewFrame'
import { adminInputClass } from '../ui/adminInputStyles'
import { BilingualFields, FileDropZone } from './ContentFields'
import { ContentFormSection, ContentSectionLayout, VisibilityCard } from './ContentSectionLayout'

type Section = keyof PartnerBannerKey
interface Picked { file: File; url: string }
interface Values {
  banners: PartnerBanners | null
  /** Pictures picked but not saved yet. */
  picked: Partial<Record<Section, Picked>>
}

const BUILT_IN: Record<Section, string> = { home: '/images/partners/drop.webp', page: '/images/partners/serum.webp' }
/** Same limits as the server (services/partners/banners.js). */
const MAX: Record<string, number> = { title1: 80, title2: 80, text: 300, lead: 300 }
const LONG = ['text', 'lead']

const toValues = (banners: PartnerBanners | null | undefined): Values => ({ banners: banners ?? null, picked: {} })
const snapshot = ({ banners, picked }: Values) =>
  JSON.stringify([banners, picked.home?.url ?? null, picked.page?.url ?? null])

/** Website Content → Partner banners: the band on the home page and the top of /partners. */
export function PartnerBannersTab() {
  const { t, i18n } = useTranslation()
  const toast = useToast()
  const { can } = useAdminPermissions()
  const canEdit = can('websiteContent', 'update')
  const { program, failed } = usePartnerProgram()

  const form = useContentSectionForm<Values>({
    initial: toValues(null),
    load: async () => toValues((await getPartnerBanners()).data),
    save: async ({ banners, picked }) => {
      const response = await updatePartnerBanners(banners!, { home: picked.home?.file, page: picked.page?.file })
      clearCached(PARTNER_PROGRAM_KEY)
      return toValues(response.data)
    },
    snapshot,
  })
  const { banners, picked } = form.values

  const blobUrls = useRef<string[]>([])
  useEffect(() => {
    const urls = blobUrls.current
    return () => urls.forEach((url) => URL.revokeObjectURL(url))
  }, [])

  const patch = (section: Section, change: Record<string, unknown>) =>
    form.update((previous) =>
      previous.banners ? { ...previous, banners: { ...previous.banners, [section]: { ...previous.banners[section], ...change } } } : previous)

  function pickImage(section: Section, file: File) {
    const url = URL.createObjectURL(file)
    blobUrls.current.push(url)
    form.update((previous) => ({ ...previous, picked: { ...previous.picked, [section]: { file, url } } }))
  }
  function resetImage(section: Section) {
    form.update((previous) => ({ ...previous, picked: { ...previous.picked, [section]: undefined } }))
    patch(section, { image: '' })
  }

  const problem = banners ? bannerProblem(banners) : null
  const average = banners?.page.averageOrder ?? 0
  const averageBad = Number.isInteger(average) && average >= 1 && average <= 100000 ? null : t('admin.websiteContent.partnerBanners.averageOrderBad')
  const problemText = problem ? t(`admin.websiteContent.partnerBanners.${problem}`) : averageBad

  async function handleSave() {
    try {
      await form.save()
      toast.success(t('admin.websiteContent.save.success'))
    } catch {
      toast.error(t('admin.websiteContent.save.error'))
    }
  }

  const texts = (section: Section) => {
    const saved = (banners?.[section] ?? {}) as unknown as Record<string, string>
    return Object.entries(BANNER_DEFAULTS[section]).map(([key, builtIn]) => (
      <BilingualFields
        key={key}
        label={t(`admin.websiteContent.partnerBanners.fields.${key}`)}
        en={saved[`${key}En`] ?? ''}
        ar={saved[`${key}Ar`] ?? ''}
        onEnChange={(value) => patch(section, { [`${key}En`]: value })}
        onArChange={(value) => patch(section, { [`${key}Ar`]: value })}
        enPlaceholder={getPreviewI18n(i18n, 'en').t(builtIn, { ns: 'hub' })}
        arPlaceholder={getPreviewI18n(i18n, 'ar').t(builtIn, { ns: 'hub' })}
        multiline={LONG.includes(key)}
        maxLength={MAX[key] ?? 40}
      />
    ))
  }

  const ticketSwitch = (section: Section) => (
    <AdminSwitch
      checked={banners?.[section].showCode !== false}
      onChange={(showCode) => patch(section, { showCode })}
      disabled={!canEdit}
      label={t('admin.websiteContent.partnerBanners.showCode')}
      description={t('admin.websiteContent.partnerBanners.showCodeHint')}
    />
  )

  const image = (section: Section) => (
    <>
      <FileDropZone
        aspectClassName="aspect-[16/9] max-h-72"
        previewUrl={picked[section]?.url || banners?.[section].image || BUILT_IN[section]}
        accept="image/jpeg,image/png,image/webp"
        title={t('admin.websiteContent.partnerBanners.choose')}
        replaceLabel={t('admin.websiteContent.replace')}
        disabled={!canEdit}
        onFile={(file) => pickImage(section, file)}
      />
      {canEdit && (picked[section] || banners?.[section].image) ? (
        <AdminButton type="button" variant="ghost" size="sm" className="self-start" onClick={() => resetImage(section)}>
          <Undo2 size={14} aria-hidden />
          {t('admin.websiteContent.partnerBanners.reset')}
        </AdminButton>
      ) : null}
    </>
  )

  const draft = program && banners
    ? {
        ...program,
        applicationsOpen: true,
        banners: {
          home: { ...banners.home, image: picked.home?.url ?? banners.home.image },
          page: { ...banners.page, image: picked.page?.url ?? banners.page.image },
        },
      }
    : null

  return (
    <ContentSectionLayout
      loading={form.loading}
      loadError={form.loaded ? null : form.error}
      onRetry={() => void form.reload()}
      canEdit={canEdit}
      storeHref={PARTNERS_PATH}
      dirty={form.dirty}
      saving={form.saving}
      error={form.loaded ? form.error : null}
      invalidReason={problemText}
      onSave={() => void handleSave()}
      onDiscard={form.discard}
      previewNote={failed ? t('admin.websiteContent.partnerBanners.programFailed') : null}
      preview={(locale) =>
        draft ? (
          <>
            <StorePreviewFrame
              path="/"
              locale={locale}
              virtualWidth={1280}
              bodyClassName="max-h-[24rem]"
              hidden={!draft.banners.home.enabled}
              hiddenLabel={t('admin.websiteContent.partnerBanners.hidden')}
            >
              <PartnerBandView program={draft} />
            </StorePreviewFrame>
            <StorePreviewFrame path={PARTNERS_PATH} locale={locale} virtualWidth={1280} bodyClassName="max-h-[24rem]">
              <div className="pp store"><ProgramHero program={draft} /></div>
            </StorePreviewFrame>
          </>
        ) : null
      }
    >
      <VisibilityCard
        icon={Users}
        title={t('admin.websiteContent.partnerBanners.homeTitle')}
        description={t('admin.websiteContent.partnerBanners.homeDesc')}
        where={t('admin.websiteContent.partnerBanners.homeWhere')}
        enabled={banners?.home.enabled !== false}
        onEnabledChange={(enabled) => patch('home', { enabled })}
        disabled={!canEdit}
      />
      <ContentFormSection step={1} icon={Type} title={t('admin.websiteContent.partnerBanners.homeTexts')} description={t('admin.websiteContent.partnerBanners.textsHint')}>
        {texts('home')}
        {ticketSwitch('home')}
      </ContentFormSection>
      <ContentFormSection step={2} icon={ImageIcon} title={t('admin.websiteContent.partnerBanners.homeImage')} description={t('admin.websiteContent.partnerBanners.imageHint')}>
        {image('home')}
      </ContentFormSection>
      <ContentFormSection step={3} icon={LayoutTemplate} title={t('admin.websiteContent.partnerBanners.pageTexts')} description={t('admin.websiteContent.partnerBanners.pageDesc')}>
        {texts('page')}
        {ticketSwitch('page')}
      </ContentFormSection>
      <ContentFormSection step={4} icon={ImageIcon} title={t('admin.websiteContent.partnerBanners.pageImage')} description={t('admin.websiteContent.partnerBanners.imageHint')}>
        {image('page')}
      </ContentFormSection>
      <ContentFormSection step={5} icon={Calculator} title={t('admin.websiteContent.partnerBanners.averageOrder')} description={t('admin.websiteContent.partnerBanners.averageOrderHint')}>
        <AdminField label={t('admin.websiteContent.partnerBanners.averageOrder')} error={averageBad ?? undefined}>
          {({ id, describedBy }) => (
            <input
              id={id}
              aria-describedby={describedBy}
              type="number"
              min={1}
              max={100000}
              step={1}
              className={adminInputClass}
              value={average || ''}
              onChange={(event) => patch('page', { averageOrder: Number(event.target.value) })}
            />
          )}
        </AdminField>
      </ContentFormSection>
    </ContentSectionLayout>
  )
}
