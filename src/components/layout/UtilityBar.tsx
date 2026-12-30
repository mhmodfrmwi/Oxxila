// src/components/layout/UtilityBar.tsx
import { Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import moonIcon from '../../assets/header/moon.svg'
import { useTheme } from '../../context/ThemeContext'
import { useUtilityBarPromos } from '../../hooks/useUtilityBarPromos'
import { SearchAutocomplete } from './SearchAutocomplete'
import { UtilityBarPromo } from './UtilityBarPromo'
import { LanguageSwitcher } from '../ui/LanguageSwitcher'
import { MaskIcon } from '../ui/MaskIcon'

export type { UtilityPromo } from './UtilityBarPromo'

export function UtilityBar() {
  const { t } = useTranslation()
  const { theme, toggleTheme } = useTheme()
  const { promos, rotateIntervalMs, enabled, loading } = useUtilityBarPromos()

  return (
    <section className="site-header bg-background">
      <div className="grid grid-cols-1 items-center gap-3 px-[var(--page-gutter)] py-2.5 sm:py-3 md:grid-cols-[minmax(0,1fr)_auto] md:gap-x-large md:gap-y-small lg:pt-small lg:pb-medium xl:grid-cols-[minmax(0,1fr)_minmax(0,28rem)_minmax(0,1fr)]">
        {/* The offers strip can be hidden from the dashboard; search + toggles always stay. */}
        {/* While they load the row keeps its height, so nothing below moves. */}
        {loading ? <div className="site-header__promo" aria-hidden /> : enabled ? <UtilityBarPromo promos={promos} rotateIntervalMs={rotateIntervalMs} /> : null}

        <SearchAutocomplete className="w-full md:col-span-2 md:row-start-2 xl:col-span-1 xl:col-start-2 xl:row-start-1" />

        <div className="flex min-w-0 items-center justify-between gap-3 md:col-start-2 md:row-start-1 md:justify-end md:gap-extra-large xl:col-start-3">
          <LanguageSwitcher />
          <button
            type="button"
            onClick={toggleTheme}
            className="flex min-h-11 min-w-0 items-center gap-1.5 text-start"
          >
            {theme === 'dark' ? (
              <span className="inline-flex size-8 shrink-0 items-center justify-center text-icon-secondary" aria-hidden>
                <Sun size={32} strokeWidth={1.5} />
              </span>
            ) : (
              <MaskIcon
                src={moonIcon}
                width={26.8334}
                height={26.8334}
                frame={32}
                className="text-icon-secondary"
              />
            )}
            <span className="flex flex-col items-start">
              <span className="site-header__text-base text-primary-text">
                {t('theme.changeTheme')}
              </span>
              <strong className="site-header__text-xs text-secondary-text">
                {theme === 'dark' ? t('theme.dark') : t('theme.light')}
              </strong>
            </span>
          </button>
        </div>
      </div>
    </section>
  )
}
