// src/components/admin/website-content/StorePreviews.tsx
// Real storefront pieces fed with the dashboard's unsaved values. Render inside <StorePreviewFrame>.
import { Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type {
  ApiCertificateSettings,
  ApiContactSettings,
  ApiHowItWorksSettings,
  ApiInstagramPost,
  ApiSocialLinks,
  ApiUtilityBarSettings,
} from '../../../api/settings'
import type { FooterSettingsContextValue } from '../../../context/FooterSettingsContext'
import { mapApiToView } from '../../../hooks/useHowItWorksSettings'
import { mapInstagramPosts, mapSocialLinks } from '../../../hooks/useFooterSettings'
import { resolvePromos } from '../../../hooks/useUtilityBarPromos'
import { AboutAuthenticityCtaView } from '../../about/AboutAuthenticityCtaSection'
import { ContactSection } from '../../landing/contact/ContactSection'
import { Footer } from '../../landing/footer/Footer'
import { HowItWorksSectionView } from '../../landing/how-it-works/HowItWorksSection'
import { UtilityBarPromo } from '../../layout/UtilityBarPromo'

export function ContactPreview({ contact }: { contact: ApiContactSettings }) {
  return <ContactSection contact={contact} />
}

interface FooterPreviewProps {
  social: ApiSocialLinks
  posts?: ApiInstagramPost[]
}

/** The real footer; switches are shown with an overlay, so both parts always draw here. */
export function FooterPreview({ social, posts = [] }: FooterPreviewProps) {
  const profileUrl = social.instagram?.trim() || 'https://instagram.com'
  const settings: FooterSettingsContextValue = {
    socialLinks: mapSocialLinks(social),
    instagramTiles: mapInstagramPosts(posts, profileUrl),
    loading: false,
    socialEnabled: true,
    instagramEnabled: true,
  }
  return <Footer settings={settings} />
}

/** Top bar with the rotating offers; search and toggles are drawn as placeholders. */
export function UtilityBarPreview({ settings }: { settings: ApiUtilityBarSettings }) {
  const { t, i18n } = useTranslation()
  // Exactly what the store will show in this language (no built-in text).
  const promos = resolvePromos(settings, i18n.language)
  return (
    <section className="site-header bg-background">
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,28rem)_minmax(0,1fr)] items-center gap-x-large px-[var(--page-gutter)] pt-small pb-medium">
        {promos.length > 0 ? (
          <UtilityBarPromo
            key={promos.map((promo) => promo.title).join('|')}
            promos={promos}
            rotateIntervalMs={Math.max(3, settings.rotateIntervalSeconds || 6) * 1000}
          />
        ) : (
          <p className="site-header__text-xs text-secondary-text">{t('admin.websiteContent.utilityBar.previewEmpty')}</p>
        )}
        <div className="flex h-11 items-center gap-2 rounded-full border border-border-subtle bg-card px-4 text-secondary-text opacity-70">
          <Search size={18} aria-hidden />
          <span className="h-2 w-32 rounded-full bg-secondary-text/20" />
        </div>
        <div className="flex items-center justify-end gap-6 opacity-70" aria-hidden>
          <span className="h-8 w-24 rounded-full bg-secondary-text/15" />
          <span className="h-8 w-28 rounded-full bg-secondary-text/15" />
        </div>
      </div>
    </section>
  )
}

interface HowItWorksPreviewProps {
  settings: ApiHowItWorksSettings
  /** Unsaved thumbnail (blob URL) or the saved one. */
  thumbnail: string | null
}

export function HowItWorksPreview({ settings, thumbnail }: HowItWorksPreviewProps) {
  const { i18n } = useTranslation()
  const data = mapApiToView({ ...settings, thumbnailImage: thumbnail ?? '' }, i18n.language)
  return <HowItWorksSectionView data={data} />
}

export function CertificatePreview({ certificate }: { certificate: ApiCertificateSettings | null }) {
  const { i18n } = useTranslation()
  return <AboutAuthenticityCtaView certificate={certificate} locale={i18n.language} />
}
