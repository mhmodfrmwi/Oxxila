import { Moon, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useTheme } from '../../context/ThemeContext'
import { cn } from '../../lib/cn'

/** Light or dark: the same choice as the store. `row` is the line in the account menu. */
export function ThemeButton({ className, row }: { className?: string; row?: boolean }) {
  const { t } = useTranslation('hub')
  const { theme, toggleTheme } = useTheme()
  const Icon = theme === 'dark' ? Sun : Moon
  const label = t(theme === 'dark' ? 'theme.light' : 'theme.dark')
  return (
    <button type="button" className={cn(row ? 'pp-row' : 'pp-ib', className)} onClick={toggleTheme} aria-label={row ? undefined : label} title={row ? undefined : label}>
      <Icon size={18} strokeWidth={1.7} aria-hidden />{row ? label : null}
    </button>
  )
}
