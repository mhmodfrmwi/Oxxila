// src/content/legalContent.ts
import legalHtml from './legal.html?raw'

export const LEGAL_SECTION_IDS = ['privacy', 'terms', 'data-deletion'] as const
export type LegalSectionId = (typeof LEGAL_SECTION_IDS)[number]

export interface LegalSection {
  id: LegalSectionId
  title: string
  updated: string
  /** Our own static markup from legal.html, safe to render as HTML. */
  html: string
}

/** Reads the three sections of one language out of legal.html. English ids carry an `en-` prefix in
 * that file (both languages share one page there); it is dropped so links work the same in both. */
export function readLegalSections(locale: 'ar' | 'en'): LegalSection[] {
  const prefix = locale === 'en' ? 'en-' : ''
  const doc = new DOMParser().parseFromString(legalHtml, 'text/html')

  return LEGAL_SECTION_IDS.map((id) => {
    const section = doc.getElementById(`${prefix}${id}`)
    const title = section?.querySelector('h2')
    const updated = section?.querySelector('.meta')
    const result = { id, title: title?.textContent ?? '', updated: updated?.textContent ?? '' }
    title?.remove()
    updated?.remove()
    return { ...result, html: (section?.innerHTML ?? '').replaceAll('href="#en-', 'href="#') }
  })
}
