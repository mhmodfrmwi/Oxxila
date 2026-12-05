// src/hooks/useAdminChromePrefs.ts
import { useCallback, useEffect, useState } from 'react'
import { STORAGE_KEYS } from '../config/storage'

export type AdminTheme = 'dark' | 'light'

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function writeStorage(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    /* private mode / blocked storage — preference just won't persist */
  }
}

export function initialTheme(): AdminTheme {
  const stored = readStorage(STORAGE_KEYS.adminTheme)
  if (stored === 'dark' || stored === 'light') return stored
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

export function initialCollapsed(): boolean {
  const stored = readStorage(STORAGE_KEYS.adminSidebarCollapsed)
  if (stored === '1') return true
  if (stored === '0') return false
  // No saved choice: icon rail on laptop widths, full sidebar on wide screens.
  return window.innerWidth < 1280
}

/** Admin shell preferences: colour theme and desktop sidebar rail. */
export function useAdminChromePrefs() {
  const [theme, setTheme] = useState<AdminTheme>(initialTheme)
  const [collapsed, setCollapsed] = useState<boolean>(initialCollapsed)

  useEffect(() => writeStorage(STORAGE_KEYS.adminTheme, theme), [theme])

  const toggleTheme = useCallback(
    () => setTheme((value) => (value === 'dark' ? 'light' : 'dark')),
    [],
  )

  const toggleCollapsed = useCallback(() => {
    setCollapsed((value) => {
      writeStorage(STORAGE_KEYS.adminSidebarCollapsed, value ? '0' : '1')
      return !value
    })
  }, [])

  return { theme, toggleTheme, collapsed, toggleCollapsed }
}
