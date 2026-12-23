import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router-dom'
import type { SeoMeta } from '../../api/seo'
import { BASENAME, toUrlPath } from '../../config/languagePath'
import { isPublicPage, useSeoMeta } from '../../hooks/useSeoMeta'

function addTag(name: string, attributes: Record<string, string | undefined>, text?: string) {
  const element = document.createElement(name)
  for (const [key, value] of Object.entries(attributes)) if (value) element.setAttribute(key, value)
  element.setAttribute('data-seo', '')
  if (text) element.textContent = text
  document.head.append(element)
}

function apply(meta: SeoMeta) {
  document.title = meta.title
  document.querySelector('meta[name="description"]')?.setAttribute('content', meta.description)
  // Replaces the tags the server wrote for the first page, and this component's own after that.
  document.head.querySelectorAll('[data-seo]:not([name="google-site-verification"])').forEach((tag) => tag.remove())
  if (meta.noindex) addTag('meta', { name: 'robots', content: 'noindex' })
  if (meta.canonical) addTag('link', { rel: 'canonical', href: meta.canonical })
  for (const alt of meta.alternates ?? []) addTag('link', { rel: 'alternate', hreflang: alt.hreflang, href: alt.href })
  const og = { type: meta.ogType, title: meta.title, description: meta.description, url: meta.canonical, image: meta.image }
  for (const [key, content] of Object.entries(og)) if (content) addTag('meta', { property: `og:${key}`, content })
  if (meta.jsonLd) addTag('script', { type: 'application/ld+json' }, JSON.stringify(meta.jsonLd))
}

/** Keeps title, canonical, hreflang and JSON-LD right while the shopper moves between pages. */
export function SeoTags() {
  const { pathname, search, hash } = useLocation()
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const meta = useSeoMeta()
  const isPublic = isPublicPage(pathname)
  const english = i18n.language.startsWith('en')

  useEffect(() => {
    if (!isPublic) {
      apply({ title: t('seo.siteTitle'), description: '', h1: '', lang: english ? 'en' : 'ar', noindex: true })
    } else if (english && !BASENAME) {
      // Came from a dashboard in English, which has no /en address of its own.
      window.location.replace(`/en${pathname === '/' ? '' : pathname}${search}${hash}`)
    }
  }, [english, hash, isPublic, pathname, search, t])

  useEffect(() => {
    if (!meta) return
    if (meta.moved) {
      if (meta.moved !== toUrlPath(pathname)) navigate(`${meta.moved.slice(BASENAME.length) || '/'}${search}`, { replace: true })
      return
    }
    apply(meta)
  }, [meta, navigate, pathname, search])

  return null
}
