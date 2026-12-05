// src/context/FooterSettingsContext.tsx
import { createContext, useContext, type ReactNode } from 'react'
import {
  useFooterSettings,
  type FooterInstagramTile,
  type FooterSocialLink,
} from '../hooks/useFooterSettings'

export interface FooterSettingsContextValue {
  instagramTiles: FooterInstagramTile[]
  socialLinks: FooterSocialLink[]
  loading: boolean
  socialEnabled: boolean
  instagramEnabled: boolean
}

const FooterSettingsContext = createContext<FooterSettingsContextValue | null>(null)

function LiveFooterSettingsProvider({ children }: { children: ReactNode }) {
  const value = useFooterSettings()
  return <FooterSettingsContext.Provider value={value}>{children}</FooterSettingsContext.Provider>
}

/**
 * Supplies footer social links + Instagram tiles. Pass `value` to render with fixed data
 * (the dashboard's store preview) instead of fetching.
 */
export function FooterSettingsProvider({
  children,
  value,
}: {
  children: ReactNode
  value?: FooterSettingsContextValue
}) {
  if (value) {
    return <FooterSettingsContext.Provider value={value}>{children}</FooterSettingsContext.Provider>
  }
  return <LiveFooterSettingsProvider>{children}</LiveFooterSettingsProvider>
}

export function useFooterSettingsContext() {
  const context = useContext(FooterSettingsContext)
  if (!context) {
    throw new Error('useFooterSettingsContext must be used within FooterSettingsProvider')
  }
  return context
}
