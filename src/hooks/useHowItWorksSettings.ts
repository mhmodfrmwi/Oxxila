// src/hooks/useHowItWorksSettings.ts
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  getHowItWorksSettings,
  type ApiHowItWorksSettings,
} from '../api/settings'
import { howItWorksThumb } from '../components/landing/landingData'
import { cmsLocaleText } from '../utils/cmsLocaleText'

export interface HowItWorksStepView {
  id: string
  title: string
  description: string
}

export interface HowItWorksView {
  title: string
  thumbnailImage: string
  videoUrl: string
  steps: HowItWorksStepView[]
}

const text = (en: string | undefined, ar: string | undefined, legacy: string | undefined, locale: string) =>
  cmsLocaleText({ en, ar, legacy }, locale, { crossFallback: false })

/** Placeholder while loading (the section draws skeletons). */
export const EMPTY_HOW_IT_WORKS: HowItWorksView = {
  title: '',
  thumbnailImage: howItWorksThumb,
  videoUrl: '',
  steps: [],
}

/**
 * The section in the current language, exactly as typed in the dashboard (no built-in text).
 * Steps turned off, or with no title in this language, are left out. Only the picture has a default.
 */
export function mapApiToView(data: ApiHowItWorksSettings, locale: string): HowItWorksView {
  const steps = (data.steps ?? []).flatMap((step, index) => {
    if (step.enabled === false) return []
    const title = text(step.titleEn, step.titleAr, step.title, locale)
    if (!title) return []
    return {
      id: String(step.index ?? index),
      title,
      description: text(step.descriptionEn, step.descriptionAr, step.description, locale),
    }
  })

  return {
    title: text(data.titleEn, data.titleAr, data.title, locale),
    thumbnailImage: data.thumbnailImage?.trim() || howItWorksThumb,
    videoUrl: data.videoUrl?.trim() || '',
    steps,
  }
}

export function useHowItWorksSettings() {
  const { i18n } = useTranslation()
  const [apiData, setApiData] = useState<ApiHowItWorksSettings | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    void (async () => {
      try {
        const response = await getHowItWorksSettings()
        if (cancelled) return
        setApiData(response.data ?? null)
      } catch {
        if (!cancelled) setApiData(null)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [])

  const data = useMemo(
    () => (apiData ? mapApiToView(apiData, i18n.language) : EMPTY_HOW_IT_WORKS),
    [apiData, i18n.language],
  )

  // Shown (as skeletons) while loading; hidden by the dashboard switch, or when there is nothing to show.
  const enabled = loading || (apiData?.enabled !== false && Boolean(data.title || data.steps.length))

  return { data, loading, enabled }
}
