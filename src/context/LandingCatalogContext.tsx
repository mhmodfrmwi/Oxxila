import { createContext, useCallback, useMemo, useState, type ReactNode } from 'react'
import { useLandingCatalog } from '../hooks/useLandingCatalog'
import type { LandingCatalogState } from '../hooks/useLandingCatalog'

export interface LandingCatalogContextValue extends LandingCatalogState {
  /** Starts the (one-time) catalog fetch; called by the first component that reads the catalog. */
  ensureLoaded: () => void
}

export const LandingCatalogContext = createContext<LandingCatalogContextValue | null>(null)

/**
 * Products/categories/brands for the home + shop pages. The fetch is lazy: it only runs once a
 * component actually reads the catalog, so /docs, /cart, /account… no longer pull 100 products.
 */
export function LandingCatalogProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState(false)
  const catalog = useLandingCatalog(enabled)
  const ensureLoaded = useCallback(() => setEnabled(true), [])
  const value = useMemo(() => ({ ...catalog, ensureLoaded }), [catalog, ensureLoaded])

  return <LandingCatalogContext.Provider value={value}>{children}</LandingCatalogContext.Provider>
}
