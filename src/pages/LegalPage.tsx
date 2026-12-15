// src/pages/LegalPage.tsx
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Footer } from '../components/landing/footer/Footer'
import { Layout } from '../components/layout/Layout'
import { PageBleed } from '../components/layout/PageBleed'
import { readLegalSections } from '../content/legalContent'
import { isArabicLocale } from '../utils/cmsLocaleText'

/** Privacy policy, terms and data deletion in the site design; the text comes from content/legal.html. */
export function LegalPage() {
  const { t, i18n } = useTranslation()
  const locale = isArabicLocale(i18n.language) ? 'ar' : 'en'
  const sections = useMemo(() => readLegalSections(locale), [locale])

  return (
    <Layout>
      <PageBleed>
        <div className="docs-policies legal-page">
          <div className="docs-policies__intro">
            <p className="docs-policies__eyebrow">{t('docs.legal.eyebrow')}</p>
            <h1 className="docs-policies__heading">{t('docs.legal.heading')}</h1>
            <p className="docs-policies__lede">{t('docs.legal.lede')}</p>
            <nav className="legal-page__nav" aria-label={t('docs.legal.navAria')}>
              {sections.map((section) => (
                <a key={section.id} href={`#${section.id}`} className="legal-page__nav-link">
                  {section.title}
                </a>
              ))}
            </nav>
          </div>

          <div className="docs-policies__grid">
            {sections.map((section) => (
              <section
                key={section.id}
                id={section.id}
                className="docs-policy-card scroll-mt-24"
                aria-labelledby={`${section.id}-title`}
              >
                <header className="docs-policy-card__header">
                  <h2 id={`${section.id}-title`} className="docs-policy-card__title">
                    {section.title}
                  </h2>
                  {section.updated ? (
                    <p className="docs-policy-card__subtitle">{section.updated}</p>
                  ) : null}
                </header>
                <div className="legal-page__text" dangerouslySetInnerHTML={{ __html: section.html }} />
              </section>
            ))}
          </div>
        </div>

        <Footer />
      </PageBleed>
    </Layout>
  )
}
