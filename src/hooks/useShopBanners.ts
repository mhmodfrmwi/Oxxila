// src/hooks/useShopBanners.ts
import { useEffect, useMemo, useState } from 'react'
import { getBanners, type ApiBanner } from '../api/banners'
import type { ShopHeroSlide } from '../components/shop/shopData'
import { ApiError } from '../lib/api'
import { mapBannersToShopHeroSlides } from '../utils/bannerMappers'
import { useLandingCatalogContext } from './useLandingCatalogContext'

export interface ShopBannersState {
  loading: boolean
  error: string | null
  slides: ShopHeroSlide[]
}

/** The banners the server put in the page, then the last ones read, so coming back to the shop shows them at once. */
let known: ApiBanner[] | null = (() => {
  try {
    return JSON.parse(document.getElementById('page-banners')?.textContent || 'null') as ApiBanner[] | null
  } catch {
    return null
  }
})()
let knownAt = known ? Date.now() : 0
const FRESH_MS = 60_000

export function useShopBanners(): ShopBannersState {
  const { categories } = useLandingCatalogContext()
  const [loading, setLoading] = useState(!known)
  const [error, setError] = useState<string | null>(null)
  const [banners, setBanners] = useState<ApiBanner[]>(known ?? [])

  useEffect(() => {
    if (known && Date.now() - knownAt < FRESH_MS) return
    let cancelled = false

    async function load() {
      setLoading(!known)
      setError(null)

      try {
        const response = await getBanners()
        known = response.data ?? []
        knownAt = Date.now()
        if (cancelled) return
        setBanners(known)
      } catch (err) {
        // The banners already on screen stay.
        if (cancelled || known) return
        setBanners([])
        setError(err instanceof ApiError ? err.message : 'Unable to load banners.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()

    return () => {
      cancelled = true
    }
  }, [])

  const slides = useMemo(
    () => mapBannersToShopHeroSlides(banners, categories),
    [banners, categories],
  )

  return { loading, error, slides }
}
