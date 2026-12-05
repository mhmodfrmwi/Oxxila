// src/components/account/AccountSettingsContent.tsx
import { Gift, KeyRound, MapPin, RotateCcw, UserRound, type LucideIcon } from 'lucide-react'
import { useRef, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import type { AccountSettingsTab } from '../../config/routes'
import { cn } from '../../lib/cn'
import { Heading } from '../ui/Heading'
import { focusRingClasses } from '../ui/interactionStyles'
import { AccountAddressesContent } from './AccountAddressesContent'
import { AccountChangePasswordContent } from './AccountChangePasswordContent'
import { ProfileSettingsSection } from './ProfileSettingsSection'
import { InviteSettingsTab } from './InviteSettingsTab'
import { ReturnsSettingsTab } from './ReturnsSettingsTab'

const TABS: ReadonlyArray<{ id: AccountSettingsTab; icon: LucideIcon }> = [
  { id: 'profile', icon: UserRound },
  { id: 'invite', icon: Gift },
  { id: 'addresses', icon: MapPin },
  { id: 'security', icon: KeyRound },
  { id: 'returns', icon: RotateCcw },
]

function parseTab(value: string | null): AccountSettingsTab {
  return TABS.some((tab) => tab.id === value) ? (value as AccountSettingsTab) : 'profile'
}

export function AccountSettingsContent() {
  const { t } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = parseTab(searchParams.get('tab'))
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])

  function selectTab(tab: AccountSettingsTab) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (tab === 'profile') next.delete('tab')
        else next.set('tab', tab)
        // `order` belongs to the returns tab (deep link) — drop it when leaving.
        if (tab !== 'returns') next.delete('order')
        return next
      },
      { replace: true },
    )
  }

  // Roving focus between tabs (WAI-ARIA tabs pattern). Arrow direction follows reading order.
  function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const rtl = document.documentElement.dir === 'rtl'
    const forward = rtl ? 'ArrowLeft' : 'ArrowRight'
    const backward = rtl ? 'ArrowRight' : 'ArrowLeft'
    let nextIndex: number | null = null
    if (event.key === forward) nextIndex = (index + 1) % TABS.length
    else if (event.key === backward) nextIndex = (index - 1 + TABS.length) % TABS.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = TABS.length - 1
    if (nextIndex === null) return
    event.preventDefault()
    selectTab(TABS[nextIndex].id)
    tabRefs.current[nextIndex]?.focus()
  }

  return (
    <div>
      <header className="mb-6 sm:mb-8">
        <Heading variant="page">{t('settings.title')}</Heading>
        <p className="mt-2 text-sm text-secondary-text sm:text-base">{t('settings.subtitle')}</p>
      </header>

      <div
        role="tablist"
        aria-label={t('settings.tabsAria')}
        className="mb-8 flex gap-1 overflow-x-auto rounded-full bg-input p-1 sm:inline-flex"
      >
        {TABS.map((tab, index) => {
          const Icon = tab.icon
          const selected = tab.id === activeTab
          return (
            <button
              key={tab.id}
              ref={(node) => {
                tabRefs.current[index] = node
              }}
              type="button"
              role="tab"
              id={`settings-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`settings-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => selectTab(tab.id)}
              onKeyDown={(event) => onTabKeyDown(event, index)}
              className={cn(
                'inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 py-2.5 text-sm transition-colors sm:flex-none',
                focusRingClasses,
                selected
                  ? 'bg-button-primary text-on-emphasis shadow-sm'
                  : 'text-secondary-text hover:text-primary-text',
              )}
            >
              <Icon size={16} strokeWidth={1.7} aria-hidden />
              {t(`settings.tabs.${tab.id}`)}
            </button>
          )
        })}
      </div>

      <section
        role="tabpanel"
        id={`settings-panel-${activeTab}`}
        aria-labelledby={`settings-tab-${activeTab}`}
      >
        <div className="mb-6">
          <h2 className="font-display text-xl text-primary-text">
            {t(`settings.sections.${activeTab}.title`)}
          </h2>
          <p className="mt-1 text-sm text-secondary-text">
            {t(`settings.sections.${activeTab}.description`)}
          </p>
        </div>

        {activeTab === 'profile' && <ProfileSettingsSection />}
        {activeTab === 'addresses' && <AccountAddressesContent />}
        {activeTab === 'security' && <AccountChangePasswordContent />}
        {activeTab === 'returns' && <ReturnsSettingsTab />}
        {activeTab === 'invite' && <InviteSettingsTab />}
      </section>
    </div>
  )
}
