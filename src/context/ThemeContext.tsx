import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { afterPaint } from '../lib/afterPaint'
import { applyTheme, readStoredTheme, type Theme } from '../theme/applyTheme'

interface ThemeContextValue {
  theme: Theme
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    const stored = readStoredTheme()
    applyTheme(stored)
    return stored
  })

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  const setTheme = (next: Theme) => setThemeState(next)
  // Recolours the whole page: the tap is shown first.
  const toggleTheme = () => void afterPaint().then(() => setThemeState((current) => (current === 'light' ? 'dark' : 'light')))

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider')
  return ctx
}

export type { Theme }
