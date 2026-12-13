// src/components/promotions/PromoCountdownBar.tsx
import { useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useTopBar } from '../../hooks/useTopBar'
import { visibleTopBarSlides } from '../../utils/topBar'
import { TopBarView } from './TopBarView'

const DISMISS_KEY = 'oxxila-promo-bar-dismissed'

function readDismissed(): string {
  try {
    return sessionStorage.getItem(DISMISS_KEY) ?? ''
  } catch {
    return ''
  }
}

/**
 * Storefront top bar (above the navbar), managed from the dashboard → Marketing → Top bar.
 * Dismissing hides it for the session; it comes back when the set of slides changes.
 */
export function PromoCountdownBar() {
  const { settings, slides } = useTopBar()
  const { isAuthenticated } = useAuth()
  const { pathname } = useLocation()
  const [dismissed, setDismissed] = useState(readDismissed)

  const shown = useMemo(() => visibleTopBarSlides(slides, { isAuthenticated, pathname }), [slides, isAuthenticated, pathname])
  const setKey = shown.map((s) => s._id).join(',')

  if (!settings.enabled || shown.length === 0 || (settings.dismissible && dismissed === setKey)) return null

  return (
    <TopBarView
      slides={shown}
      settings={settings}
      onDismiss={() => {
        setDismissed(setKey)
        try {
          sessionStorage.setItem(DISMISS_KEY, setKey)
        } catch {
          /* storage blocked: dismissed for this page view only */
        }
      }}
    />
  )
}
