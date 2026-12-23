import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { getSeoMeta, type SeoMeta } from '../api/seo'
import { toUrlPath } from '../config/languagePath'
import { fetchCached, peekCached } from '../lib/requestCache'

const MAX_AGE_MS = 5 * 60_000

/** Pages search engines may list (same list as deploy/nginx-oxxilapharma.includes on the server). */
export const isPublicPage = (path: string) =>
  /^\/(|(shop|docs|legal|partners)\/?|(categories|collections|products)(\/[^/]*)?\/?)$/.test(path)

/** Search texts of the page on screen; undefined while loading, on private pages, or if the API is down. */
export function useSeoMeta(): SeoMeta | undefined {
  const { pathname } = useLocation()
  const url = isPublicPage(pathname) ? toUrlPath(pathname) : null
  const [loaded, setLoaded] = useState<{ url: string; meta: SeoMeta } | null>(null)

  useEffect(() => {
    if (!url) return
    let cancelled = false
    fetchCached(`seo:${url}`, async () => (await getSeoMeta(url)).data as SeoMeta, MAX_AGE_MS)
      .then((meta) => {
        if (!cancelled && meta) setLoaded({ url, meta })
      })
      .catch(() => undefined) // the page keeps the tags it has
    return () => {
      cancelled = true
    }
  }, [url])

  if (!url) return undefined
  return loaded?.url === url ? loaded.meta : peekCached<SeoMeta>(`seo:${url}`)
}
