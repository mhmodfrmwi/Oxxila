// src/pages/admin/AdminWebsiteContentPage.tsx
import { Navigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { CertificateTab } from '../../components/admin/website-content/CertificateTab'
import { ContactSocialTab } from '../../components/admin/website-content/ContactSocialTab'
import { HowItWorksTab } from '../../components/admin/website-content/HowItWorksTab'
import { InstagramTab } from '../../components/admin/website-content/InstagramTab'
import { PartnerBannersTab } from '../../components/admin/website-content/PartnerBannersTab'
import { SeoTab } from '../../components/admin/website-content/SeoTab'
import { UtilityBarTab } from '../../components/admin/website-content/UtilityBarTab'
import { ADMIN_WEBSITE_CONTENT_PATH } from '../../config/routes'

const TAB_BY_SLUG = {
  'utility-bar': 'utilityBar',
  'how-it-works': 'howItWorks',
  instagram: 'instagram',
  certificate: 'certificate',
  'partner-banners': 'partnerBanners',
  seo: 'seo',
} as const

type WebsiteContentTab = 'contactSocial' | (typeof TAB_BY_SLUG)[keyof typeof TAB_BY_SLUG]

/** Each website-content section is its own route; sub-tabs come from the admin nav tree. */
export function AdminWebsiteContentPage() {
  const { t } = useTranslation()
  const { tab: slug } = useParams<{ tab?: string }>()

  if (slug && !(slug in TAB_BY_SLUG)) {
    return <Navigate to={ADMIN_WEBSITE_CONTENT_PATH} replace />
  }

  const activeTab: WebsiteContentTab = slug
    ? TAB_BY_SLUG[slug as keyof typeof TAB_BY_SLUG]
    : 'contactSocial'

  return (
    <>
      <AdminPageHeader
        title={t('admin.websiteContent.title')}
        subtitle={t('admin.websiteContent.subtitle')}
      />

      {/* key: a fresh form (and preview language) per tab */}
      <div key={activeTab}>
        {activeTab === 'contactSocial' ? <ContactSocialTab /> : null}
        {activeTab === 'utilityBar' ? <UtilityBarTab /> : null}
        {activeTab === 'howItWorks' ? <HowItWorksTab /> : null}
        {activeTab === 'instagram' ? <InstagramTab /> : null}
        {activeTab === 'certificate' ? <CertificateTab /> : null}
        {activeTab === 'partnerBanners' ? <PartnerBannersTab /> : null}
        {activeTab === 'seo' ? <SeoTab /> : null}
      </div>
    </>
  )
}
