// src/components/admin/website-content/ContactSocialTab.tsx
import { ExternalLink, Mail, MapPin, MessageCircle, Phone, Share2, Contact } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  getContactSettings,
  getSocialSettings,
  SOCIAL_KEYS,
  updateContactSettings,
  updateSocialSettings,
  type ApiContactSettings,
  type ApiSocialLinks,
  type ContactFieldKey,
} from '../../../api/settings'
import { HOME_PATH } from '../../../config/routes'
import { WHATSAPP_DIAL_CODE_OPTIONS } from '../../../constants/whatsappDialCodes'
import { useToast } from '../../../context/ToastContext'
import { useAdminPermissions } from '../../../hooks/useAdminPermissions'
import { useContentSectionForm } from '../../../hooks/useContentSectionForm'
import { cn } from '../../../lib/cn'
import { buildWhatsAppUrl } from '../../../utils/contactSettings'
import { FacebookIcon, InstagramIcon, LinkedinIcon, TikTokIcon, TwitterIcon, YoutubeIcon } from '../../landing/footer/SocialIcons'
import { AdminField } from '../ui/AdminField'
import { adminInputClass } from '../ui/adminInputStyles'
import { StorePreviewFrame } from '../ui/StorePreviewFrame'
import { IconInput, ShowOnStoreCheckbox } from './ContentFields'
import { ContentFormSection, ContentSectionLayout, VisibilityCard } from './ContentSectionLayout'
import { ContactPreview, FooterPreview } from './StorePreviews'

interface ContactValues {
  enabled: boolean
  hiddenFields: ContactFieldKey[]
  phone: string
  email: string
  location: string
  whatsapp: string
  whatsappDialCode: string
}

interface SocialValues extends ApiSocialLinks {
  enabled: boolean
  hiddenNetworks: Array<keyof ApiSocialLinks>
}

interface ContactSocialValues {
  contact: ContactValues
  social: SocialValues
}

const SOCIAL_ICONS = {
  facebook: FacebookIcon,
  twitter: TwitterIcon,
  instagram: InstagramIcon,
  linkedin: LinkedinIcon,
  youtube: YoutubeIcon,
  tiktok: TikTokIcon,
} as const

const INITIAL: ContactSocialValues = {
  contact: { enabled: true, hiddenFields: [], phone: '', email: '', location: '', whatsapp: '', whatsappDialCode: '20' },
  social: { enabled: true, hiddenNetworks: [], facebook: '', twitter: '', instagram: '', linkedin: '', youtube: '', tiktok: '' },
}

function toContact(data: ApiContactSettings | null | undefined): ContactValues {
  return {
    enabled: data?.enabled !== false,
    hiddenFields: [...(data?.hiddenFields ?? [])].sort(),
    phone: data?.phone ?? '',
    email: data?.email ?? '',
    location: data?.location ?? '',
    whatsapp: data?.whatsapp ?? '',
    whatsappDialCode: data?.whatsappDialCode || '20',
  }
}

function toSocial(data: Partial<SocialValues> | null | undefined): SocialValues {
  const links = Object.fromEntries(SOCIAL_KEYS.map((key) => [key, data?.[key] ?? ''])) as unknown as ApiSocialLinks
  return { enabled: data?.enabled !== false, hiddenNetworks: [...(data?.hiddenNetworks ?? [])].sort(), ...links }
}

function trimAll<T extends object>(values: T): T {
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [key, typeof value === 'string' ? value.trim() : value]),
  ) as T
}

const looksLikeEmail = (value: string) => !value.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
const looksLikeUrl = (value: string) => !value.trim() || /^(https?:\/\/)?[^\s/]+\.\S+$/i.test(value.trim())

/** Website Content → Contact & social. */
export function ContactSocialTab() {
  const { t } = useTranslation()
  const toast = useToast()
  const { can } = useAdminPermissions()
  const canEdit = can('websiteContent', 'update')

  const form = useContentSectionForm<ContactSocialValues>({
    initial: INITIAL,
    load: async () => {
      const [contact, social] = await Promise.all([getContactSettings(), getSocialSettings()])
      return { contact: toContact(contact.data), social: toSocial(social.data) }
    },
    save: async (values, saved) => {
      const contactChanged = JSON.stringify(values.contact) !== JSON.stringify(saved.contact)
      const socialChanged = JSON.stringify(values.social) !== JSON.stringify(saved.social)
      const [contact, social] = await Promise.all([
        contactChanged ? updateContactSettings(trimAll(values.contact)).then((r) => toContact(r.data)) : saved.contact,
        socialChanged ? updateSocialSettings(trimAll(values.social)).then((r) => toSocial(r.data)) : saved.social,
      ])
      return { contact, social }
    },
  })

  const { contact, social } = form.values
  const setContact = (patch: Partial<ContactValues>) =>
    form.update((previous) => ({ ...previous, contact: { ...previous.contact, ...patch } }))
  const setSocial = (patch: Partial<SocialValues>) =>
    form.update((previous) => ({ ...previous, social: { ...previous.social, ...patch } }))

  const toggleList = <K extends string>(list: K[], key: K, show: boolean) =>
    (show ? list.filter((item) => item !== key) : [...list, key]).sort()
  const contactShown = (key: ContactFieldKey) => !contact.hiddenFields.includes(key)
  const contactCheckbox = (key: ContactFieldKey, label: string) => (
    <ShowOnStoreCheckbox
      itemLabel={label}
      checked={contactShown(key)}
      disabled={!canEdit}
      onChange={(show) => setContact({ hiddenFields: toggleList(contact.hiddenFields, key, show) })}
    />
  )

  const whatsappUrl = buildWhatsAppUrl(contact.whatsapp, contact.whatsappDialCode)
  const emailError = looksLikeEmail(contact.email) ? null : t('admin.websiteContent.contact.emailInvalid')
  const badSocial = SOCIAL_KEYS.filter((key) => !looksLikeUrl(social[key]))
  const invalidReason = emailError ?? (badSocial.length ? t('admin.websiteContent.social.urlInvalid') : null)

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
      storeHref={`${HOME_PATH}#contact`}
      dirty={form.dirty}
      saving={form.saving}
      error={form.loaded ? form.error : null}
      invalidReason={invalidReason}
      onSave={() => void handleSave()}
      onDiscard={form.discard}
      previewNote={t('admin.websiteContent.preview.note')}
      preview={(locale) => (
        <>
          <p className="text-xs font-medium text-secondary-text">{t('admin.websiteContent.contact.previewLabel')}</p>
          <StorePreviewFrame
            path="/#contact"
            locale={locale}
            virtualWidth={1280}
            bodyClassName="max-h-[22rem]"
            hidden={!contact.enabled}
            hiddenLabel={t('admin.websiteContent.preview.hiddenOnStore')}
          >
            <ContactPreview contact={{ ...contact, whatsappUrl: whatsappUrl ?? '' }} />
          </StorePreviewFrame>
          <p className="mt-2 text-xs font-medium text-secondary-text">{t('admin.websiteContent.social.previewLabel')}</p>
          <StorePreviewFrame
            path="/"
            locale={locale}
            virtualWidth={1280}
            bodyClassName="max-h-[16rem]"
            hidden={!social.enabled}
            hiddenLabel={t('admin.websiteContent.preview.hiddenOnStore')}
          >
            <FooterPreview social={social} />
          </StorePreviewFrame>
        </>
      )}
    >
      <VisibilityCard
        icon={Contact}
        title={t('admin.websiteContent.contact.title')}
        description={t('admin.websiteContent.contact.description')}
        where={t('admin.websiteContent.contact.where')}
        enabled={contact.enabled}
        onEnabledChange={(enabled) => setContact({ enabled })}
        disabled={!canEdit}
      />

      <ContentFormSection step={1} icon={Phone} title={t('admin.websiteContent.contact.detailsTitle')} description={t('admin.websiteContent.contact.detailsHint')}>
        <div className="grid gap-4 sm:grid-cols-2">
          <AdminField label={t('admin.settings.contact.phone')} aside={contactCheckbox('phone', t('admin.settings.contact.phone'))}>
            {({ id, describedBy }) => (
              <IconInput id={id} aria-describedby={describedBy} icon={<Phone size={15} />} type="tel" dir="ltr" autoComplete="tel" value={contact.phone} onChange={(event) => setContact({ phone: event.target.value })} />
            )}
          </AdminField>
          <AdminField label={t('admin.settings.contact.email')} error={emailError} aside={contactCheckbox('email', t('admin.settings.contact.email'))}>
            {({ id, describedBy }) => (
              <IconInput id={id} aria-describedby={describedBy} aria-invalid={Boolean(emailError)} icon={<Mail size={15} />} type="email" dir="ltr" autoComplete="email" value={contact.email} onChange={(event) => setContact({ email: event.target.value })} />
            )}
          </AdminField>
          <AdminField label={t('admin.settings.contact.location')} className="sm:col-span-2" aside={contactCheckbox('location', t('admin.settings.contact.location'))}>
            {({ id, describedBy }) => (
              <IconInput id={id} aria-describedby={describedBy} icon={<MapPin size={15} />} value={contact.location} onChange={(event) => setContact({ location: event.target.value })} />
            )}
          </AdminField>
        </div>
      </ContentFormSection>

      <ContentFormSection
        step={2}
        icon={MessageCircle}
        title={t('admin.settings.contact.whatsapp')}
        description={t('admin.websiteContent.contact.whatsappHint')}
        aside={contactCheckbox('whatsapp', t('admin.settings.contact.whatsapp'))}
      >
        <div className="grid gap-3 sm:grid-cols-[11rem_minmax(0,1fr)]">
          <AdminField label={t('admin.settings.contact.whatsappDialCode')}>
            {({ id, describedBy }) => (
              <select id={id} aria-describedby={describedBy} value={contact.whatsappDialCode} onChange={(event) => setContact({ whatsappDialCode: event.target.value })} className={adminInputClass}>
                {WHATSAPP_DIAL_CODE_OPTIONS.map((option) => (
                  <option key={option.dialCode} value={option.dialCode}>
                    +{option.dialCode} {t(option.labelKey)}
                  </option>
                ))}
              </select>
            )}
          </AdminField>
          <AdminField label={t('admin.websiteContent.contact.whatsappNumber')}>
            {({ id, describedBy }) => (
              <IconInput id={id} aria-describedby={describedBy} icon={<MessageCircle size={15} />} type="tel" dir="ltr" autoComplete="tel" placeholder={t('admin.settings.contact.whatsappPlaceholder')} value={contact.whatsapp} onChange={(event) => setContact({ whatsapp: event.target.value })} />
            )}
          </AdminField>
        </div>
        {whatsappUrl ? (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            dir="ltr"
            className="inline-flex max-w-full items-center gap-2 self-start rounded-full bg-support-success/12 px-3 py-1.5 text-xs font-medium text-support-success hover:bg-support-success/20"
          >
            <ExternalLink size={12} aria-hidden />
            <span className="truncate">{whatsappUrl}</span>
          </a>
        ) : (
          <p className="text-xs text-secondary-text">{t('admin.websiteContent.contact.whatsappEmpty')}</p>
        )}
      </ContentFormSection>

      <VisibilityCard
        icon={Share2}
        title={t('admin.websiteContent.social.title')}
        description={t('admin.websiteContent.social.description')}
        where={t('admin.websiteContent.social.where')}
        enabled={social.enabled}
        onEnabledChange={(enabled) => setSocial({ enabled })}
        disabled={!canEdit}
      />

      <ContentFormSection step={3} icon={Share2} title={t('admin.websiteContent.social.linksTitle')} description={t('admin.websiteContent.social.linksHint')}>
        <div className="grid gap-4 sm:grid-cols-2">
          {SOCIAL_KEYS.map((key) => {
            const Icon = SOCIAL_ICONS[key]
            const invalid = badSocial.includes(key)
            return (
              <AdminField
                key={key}
                label={t(`admin.settings.social.${key}`)}
                error={invalid ? t('admin.websiteContent.social.urlInvalid') : null}
                aside={
                  <ShowOnStoreCheckbox
                    itemLabel={t(`admin.settings.social.${key}`)}
                    checked={Boolean(social[key].trim()) && !social.hiddenNetworks.includes(key)}
                    disabled={!canEdit || !social[key].trim()}
                    onChange={(show) => setSocial({ hiddenNetworks: toggleList(social.hiddenNetworks, key, show) })}
                  />
                }
              >
                {({ id, describedBy }) => (
                  <IconInput
                    id={id}
                    aria-describedby={describedBy}
                    aria-invalid={invalid}
                    icon={<Icon size={15} />}
                    type="url"
                    dir="ltr"
                    placeholder="https://"
                    value={social[key]}
                    onChange={(event) => setSocial({ [key]: event.target.value } as Partial<SocialValues>)}
                    className={cn(!social[key].trim() && 'text-secondary-text')}
                  />
                )}
              </AdminField>
            )
          })}
        </div>
      </ContentFormSection>
    </ContentSectionLayout>
  )
}
