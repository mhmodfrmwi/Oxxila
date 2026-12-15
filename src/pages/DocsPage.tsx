// src/pages/DocsPage.tsx
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { AboutAuthenticityCtaSection } from '../components/about/AboutAuthenticityCtaSection'
import { AboutHeroSection } from '../components/about/AboutHeroSection'
import { AboutInfrastructureSection } from '../components/about/AboutInfrastructureSection'
import { AboutIntroSection } from '../components/about/AboutIntroSection'
import { AboutMedicalSection } from '../components/about/AboutMedicalSection'
import { AboutQualitySection } from '../components/about/AboutQualitySection'
import { Footer } from '../components/landing/footer/Footer'
import { Layout } from '../components/layout/Layout'
import { PageBleed } from '../components/layout/PageBleed'
import { LEGAL_PATH } from '../config/routes'
import { DOCS_CONTENT } from '../content/docsContent'
import { isArabicLocale } from '../utils/cmsLocaleText'

/** Section id on /legal → its name (same labels as the footer links). */
const LEGAL_LINKS = [
  { id: 'privacy', labelKey: 'footer.policyLinks.privacy' },
  { id: 'terms', labelKey: 'footer.policyLinks.terms' },
  { id: 'data-deletion', labelKey: 'footer.policyLinks.dataDeletion' },
] as const

/**
 * Docs: About + ordering/payment/shipping/returns guides + policies. Fully static (bilingual copy
 * lives in content/docsContent.ts), so it renders instantly with no API calls.
 */
export function DocsPage() {
  const { t, i18n } = useTranslation()
  const { about, cards } = DOCS_CONTENT[isArabicLocale(i18n.language) ? 'ar' : 'en']

  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, '')
    if (!hash) return
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [])

  return (
    <Layout>
      <PageBleed>
        <AboutHeroSection />
        <AboutIntroSection
          eyebrow={about.intro.eyebrow}
          title={about.intro.title}
          paragraphs={about.intro.paragraphs}
          cards={about.intro.cards}
        />
        <AboutQualitySection
          title={about.quality.title}
          subtitle={about.quality.subtitle}
          cards={about.quality.cards}
        />
        <AboutMedicalSection
          title={about.medical.title}
          subtitle={about.medical.subtitle}
          cards={about.medical.cards}
        />
        <AboutInfrastructureSection
          title={about.infrastructure.title}
          cards={about.infrastructure.cards}
        />
        <AboutAuthenticityCtaSection
          title={about.authenticity.title}
          description={about.authenticity.description}
          buttonLabel={about.authenticity.buttonLabel}
        />

        <div className="docs-policies">
          <div className="docs-policies__intro">
            <p className="docs-policies__eyebrow">{t('docs.policiesEyebrow')}</p>
            <h2 className="docs-policies__heading">{t('docs.policiesHeading')}</h2>
            <p className="docs-policies__lede">{t('docs.policiesLede')}</p>
          </div>

          <div className="docs-policies__grid">
            {cards.map((card) => (
              <section
                key={card.id}
                id={card.id}
                className="docs-policy-card scroll-mt-24"
                aria-labelledby={`${card.id}-title`}
              >
                <header className="docs-policy-card__header">
                  <h2 id={`${card.id}-title`} className="docs-policy-card__title">
                    {card.title}
                  </h2>
                  <p className="docs-policy-card__subtitle">{card.subtitle}</p>
                </header>

                <ol className="docs-policy-card__list">
                  {card.sections.map((section, index) => (
                    <li key={section.title} className="docs-policy-card__item">
                      <span className="docs-policy-card__index" aria-hidden>
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <div className="docs-policy-card__item-body">
                        <h3 className="docs-policy-card__item-title">{section.title}</h3>
                        <p className="docs-policy-card__item-text">{section.body}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            ))}

            <section id="legal" className="docs-policy-card scroll-mt-24" aria-labelledby="legal-title">
              <header className="docs-policy-card__header">
                <h2 id="legal-title" className="docs-policy-card__title">
                  {t('docs.legal.heading')}
                </h2>
                <p className="docs-policy-card__subtitle">{t('docs.legal.lede')}</p>
              </header>
              <div className="docs-legal-links">
                {LEGAL_LINKS.map(({ id, labelKey }) => (
                  <Link key={id} to={`${LEGAL_PATH}#${id}`} className="docs-legal-links__item">
                    <span className="docs-policy-card__item-title">{t(labelKey)}</span>
                    <span className="docs-policy-card__item-text">{t(`docs.legal.${id}`)}</span>
                    <span className="docs-legal-links__more">{t('docs.legal.open')}</span>
                  </Link>
                ))}
              </div>
            </section>
          </div>
        </div>

        <Footer />
      </PageBleed>
    </Layout>
  )
}
