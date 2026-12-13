// src/components/admin/top-bar/TopBarPreview.tsx
//
// Preview window for the top bar: the real storefront bar above a faded store header, at desktop or
// phone width, light or dark, Arabic or English, as a guest or a signed-in customer.
import { Monitor, Moon, Smartphone, Sun, UserRound, Users } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../../lib/cn'
import type { AppLanguage } from '../../../i18n'
import type { TopBarSettings, TopBarSlideView } from '../../../types/topBar'
import { visibleTopBarSlides } from '../../../utils/topBar'
import { TopBarView } from '../../promotions/TopBarView'
import { focusRingClasses } from '../../ui/interactionStyles'
import { StorePreviewFrame } from '../ui/StorePreviewFrame'

type Device = 'desktop' | 'mobile'
type Theme = 'light' | 'dark'
type Who = 'guest' | 'customer'

function Toggle<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string; icon?: ReactNode }[]
  label: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-full border border-primary-text/10 bg-card p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors',
            value === o.value ? 'bg-accent text-white' : 'text-secondary-text hover:text-primary-text',
            focusRingClasses,
          )}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Faded stand-in for the store header so the bar is seen in place. */
function FakeHeader() {
  return (
    <div aria-hidden className="@container border-b border-border-subtle bg-card">
      <div className="flex items-center justify-between gap-4 px-5 py-4">
        <span className="h-5 w-24 rounded-full bg-primary-text/15" />
        <span className="hidden h-8 flex-1 max-w-md rounded-full bg-primary-text/[0.07] @3xl:block" />
        <span className="flex gap-2">
          <span className="size-8 rounded-full bg-primary-text/10" />
          <span className="size-8 rounded-full bg-primary-text/10" />
        </span>
      </div>
      <div className="grid grid-cols-3 gap-3 px-5 pb-5">
        {[0, 1, 2].map((i) => (
          <span key={i} className="h-20 rounded-2xl bg-primary-text/[0.06]" />
        ))}
      </div>
    </div>
  )
}

export function TopBarPreview({
  slides,
  settings,
  pinnedId,
  compact,
  ignoreAudience,
}: {
  slides: TopBarSlideView[]
  settings: TopBarSettings
  pinnedId?: string | null
  /** Single-slide preview (drawer): no fake header, shorter. */
  compact?: boolean
  /** Show the slide even when the audience toggle wouldn't (drawer: always show what's edited). */
  ignoreAudience?: boolean
}) {
  const { t, i18n } = useTranslation()
  const [device, setDevice] = useState<Device>(compact ? 'mobile' : 'desktop')
  const [theme, setTheme] = useState<Theme>('light')
  const [who, setWho] = useState<Who>('guest')
  const [lang, setLang] = useState<AppLanguage>(i18n.language.startsWith('ar') ? 'ar' : 'en')

  const shown = useMemo(
    () => (ignoreAudience ? slides : visibleTopBarSlides(slides, { isAuthenticated: who === 'customer', pathname: '/' })),
    [ignoreAudience, slides, who],
  )

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Toggle
          label={t('admin.topBar.preview.device')}
          value={device}
          onChange={setDevice}
          options={[
            { value: 'desktop', label: t('admin.topBar.preview.desktop'), icon: <Monitor size={13} aria-hidden /> },
            { value: 'mobile', label: t('admin.topBar.preview.mobile'), icon: <Smartphone size={13} aria-hidden /> },
          ]}
        />
        <Toggle
          label={t('admin.topBar.preview.theme')}
          value={theme}
          onChange={setTheme}
          options={[
            { value: 'light', label: t('admin.topBar.preview.light'), icon: <Sun size={13} aria-hidden /> },
            { value: 'dark', label: t('admin.topBar.preview.dark'), icon: <Moon size={13} aria-hidden /> },
          ]}
        />
        {!ignoreAudience && (
          <Toggle
            label={t('admin.topBar.preview.who')}
            value={who}
            onChange={setWho}
            options={[
              { value: 'guest', label: t('admin.topBar.preview.guest'), icon: <Users size={13} aria-hidden /> },
              { value: 'customer', label: t('admin.topBar.preview.customer'), icon: <UserRound size={13} aria-hidden /> },
            ]}
          />
        )}
        <Toggle
          label={t('admin.topBar.preview.language')}
          value={lang}
          onChange={setLang}
          options={[
            { value: 'ar', label: 'عربي' },
            { value: 'en', label: 'English' },
          ]}
        />
      </div>
      <div className={cn('mx-auto w-full', device === 'mobile' && 'max-w-[400px]')}>
        <StorePreviewFrame
          path="/"
          locale={lang}
          theme={theme}
          virtualWidth={device === 'mobile' ? 390 : 1280}
          className="min-w-0"
          hidden={!settings.enabled}
          hiddenLabel={t('admin.topBar.preview.off')}
        >
          {shown.length === 0 ? (
            <p className="bg-primary-text/[0.04] px-4 py-3 text-center text-xs text-secondary-text">{t('admin.topBar.preview.empty')}</p>
          ) : (
            <TopBarView key={`${device}-${lang}`} slides={shown} settings={settings} pinnedId={pinnedId} preview />
          )}
          {!compact && <FakeHeader />}
        </StorePreviewFrame>
      </div>
    </div>
  )
}
