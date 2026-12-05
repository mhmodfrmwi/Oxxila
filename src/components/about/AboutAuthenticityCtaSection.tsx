// src/components/about/AboutAuthenticityCtaSection.tsx
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import oxxilaLogo from '../../assets/Oxxila.svg'
import type { ApiCertificateSettings } from '../../api/settings'
import { isPdfUrl, useHealthCertificate } from '../../hooks/useHealthCertificate'
import { isArabicLocale } from '../../utils/cmsLocaleText'
import { Button } from '../ui/Button'
import { CertificateDialog } from './CertificateDialog'

interface AboutAuthenticityCtaSectionProps {
  title?: string | null
  description?: string | null
  buttonLabel?: string | null
}

export function AboutAuthenticityCtaSection(props: AboutAuthenticityCtaSectionProps = {}) {
  const certificate = useHealthCertificate()
  return <AboutAuthenticityCtaView {...props} certificate={certificate} />
}

interface AboutAuthenticityCtaViewProps extends AboutAuthenticityCtaSectionProps {
  /** null hides the "view certificate" button. */
  certificate: ApiCertificateSettings | null
  /** Force a language for the certificate caption (dashboard preview). */
  locale?: string
}

/** The About page closing panel, drawn from given data (also used by the dashboard preview). */
export function AboutAuthenticityCtaView({
  title,
  description,
  buttonLabel,
  certificate,
  locale,
}: AboutAuthenticityCtaViewProps) {
  const { t, i18n } = useTranslation()
  const [dialogOpen, setDialogOpen] = useState(false)

  const certificateTitle =
    (isArabicLocale(locale ?? i18n.language) ? certificate?.titleAr : certificate?.titleEn)?.trim() ||
    certificate?.titleEn?.trim() ||
    t('about.cta.button')

  function handleView() {
    if (!certificate) return
    // PDFs open in the browser's own viewer; images open in the on-page dialog.
    if (isPdfUrl(certificate.fileUrl)) {
      window.open(certificate.fileUrl, '_blank', 'noopener,noreferrer')
      return
    }
    setDialogOpen(true)
  }

  return (
    <section
      id="authenticity"
      className="container-content scroll-mt-24 pb-10 sm:pb-12 lg:pb-16"
      aria-labelledby="about-cta-title"
    >
      <div className="about-cta-panel">
        <img src={oxxilaLogo} alt="" aria-hidden className="about-cta-panel__watermark" />

        <div className="about-cta-panel__content">
          <h2 id="about-cta-title" className="about-cta-panel__title">
            {title?.trim() || t('about.cta.title')}
          </h2>
          <p className="about-cta-panel__description">
            {description?.trim() || t('about.cta.description')}
          </p>
          {/* Only shown once the Ministry of Health certificate is uploaded from the dashboard. */}
          {certificate ? (
            <div className="about-cta-panel__button">
              <Button
                type="button"
                variant="primary"
                pill
                className="min-w-[12rem] px-8"
                onClick={handleView}
              >
                {buttonLabel?.trim() || t('about.cta.button')}
              </Button>
            </div>
          ) : null}
        </div>
      </div>

      {certificate && !isPdfUrl(certificate.fileUrl) ? (
        <CertificateDialog
          open={dialogOpen}
          imageUrl={certificate.fileUrl}
          title={certificateTitle}
          onClose={() => setDialogOpen(false)}
        />
      ) : null}
    </section>
  )
}
