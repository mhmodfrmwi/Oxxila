// src/components/account/AccountSidebar.tsx
import { LogOut, Sparkles } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ACCOUNT_NAV_SECTIONS, isAccountNavActive } from '../../config/accountNav'
import { ACCOUNT_REWARDS_PATH, HOME_PATH } from '../../config/routes'
import { useLoyaltySummary } from '../../hooks/useLoyaltySummary'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useWishlist } from '../../context/WishlistContext'
import { cn } from '../../lib/cn'
import { focusRingClasses } from '../ui/interactionStyles'
import { UserAvatar } from './UserAvatar'

interface AccountSidebarProps {
  name: string
  email: string
  avatar?: string
  avatarLoading?: boolean
  className?: string
}

export function AccountSidebar({
  name,
  email,
  avatar,
  avatarLoading = false,
  className,
}: AccountSidebarProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const stripRef = useRef<HTMLDivElement>(null)

  // Phones show the links as a sideways strip: bring the current page's tab into view.
  useEffect(() => {
    const strip = stripRef.current
    if (!strip || strip.scrollWidth <= strip.clientWidth) return
    const current = strip.querySelector<HTMLElement>('[aria-current="page"]')
    if (!current) return
    const stripBox = strip.getBoundingClientRect()
    const box = current.getBoundingClientRect()
    strip.scrollBy({ left: box.left + box.width / 2 - (stripBox.left + stripBox.width / 2) })
  }, [pathname])
  const { logout } = useAuth()
  const { itemCount: wishlistCount } = useWishlist()
  const { summary } = useLoyaltySummary()
  const toast = useToast()
  const [loggingOut, setLoggingOut] = useState(false)

  async function handleLogout() {
    if (loggingOut) return
    setLoggingOut(true)

    try {
      await logout()
      toast.success(t('nav.logOut'))
      navigate(HOME_PATH, { replace: true })
    } catch {
      toast.error(t('nav.logOut'))
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <aside
      className={cn(
        'min-w-0 rounded-3xl border border-border-subtle bg-card p-4 shadow-sm sm:p-5',
        className,
      )}
      aria-label={t('profile.sidebarAria')}
    >
      <div className="flex items-center gap-3 rounded-2xl bg-input/60 p-3 lg:flex-col lg:p-5 lg:text-center">
        <UserAvatar name={name} src={avatar} size="lg" alt={name} loading={avatarLoading} />
        <div className="min-w-0 lg:w-full">
          <p className="truncate font-serif text-lg text-primary-text">{name}</p>
          {email && (
            <p className="mt-0.5 truncate text-sm text-secondary-text" dir="ltr">
              {email}
            </p>
          )}
        </div>
      </div>

      <Link
        to={ACCOUNT_REWARDS_PATH}
        className={cn(
          'mt-3 flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-[#7b65fb] to-[#c084fc] px-4 py-3 text-white transition-[filter] hover:brightness-110',
          focusRingClasses,
        )}
      >
        <span className="inline-flex items-center gap-2 text-sm">
          <Sparkles size={16} aria-hidden />
          {t('loyalty.menu.yourPoints')}
        </span>
        <span className="font-serif text-lg tabular-nums">{summary ? summary.balance : '…'}</span>
      </Link>

      <nav aria-label={t('profile.navAria')} className="mt-4">
        {/* Phones/tablets: one horizontal scroller; desktop: grouped vertical list. */}
        <div ref={stripRef} className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:gap-4 lg:overflow-visible lg:pb-0">
          {ACCOUNT_NAV_SECTIONS.map((section) => (
            <div key={section.id} className="contents lg:block">
              <p className="hidden px-3 pb-1.5 text-[11px] uppercase tracking-[0.08em] text-secondary-text/80 lg:block">
                {t(section.labelKey)}
              </p>
              <ul className="contents lg:flex lg:flex-col lg:gap-1">
                {section.items.map((item) => {
                  const Icon = item.icon
                  const active = isAccountNavActive(item, pathname)
                  const badge = item.id === 'wishlist' && wishlistCount > 0 ? wishlistCount : null
                  return (
                    <li key={item.id} className="shrink-0">
                      <Link
                        to={item.to}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'flex items-center gap-3 whitespace-nowrap rounded-2xl px-3 py-2.5 text-sm transition-colors',
                          focusRingClasses,
                          active
                            ? 'bg-button-primary text-on-emphasis'
                            : 'text-primary-text hover:bg-accent/10 hover:text-accent',
                        )}
                      >
                        <Icon size={18} strokeWidth={1.6} aria-hidden className="shrink-0" />
                        <span className="flex-1 font-serif">{t(item.labelKey)}</span>
                        {badge !== null && (
                          <span
                            className={cn(
                              'min-w-6 rounded-full px-2 py-0.5 text-center text-xs tabular-nums',
                              active ? 'bg-on-emphasis/20' : 'bg-accent/15 text-accent',
                            )}
                          >
                            {badge > 99 ? '99+' : badge}
                          </span>
                        )}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>

        <button
          type="button"
          className={cn(
            'mt-4 flex w-full items-center gap-3 rounded-2xl border-t border-border-subtle px-3 pb-2.5 pt-4 text-start text-sm',
            'text-support-error transition-colors hover:bg-support-error/10',
            focusRingClasses,
            loggingOut && 'pointer-events-none opacity-60',
          )}
          onClick={() => void handleLogout()}
          disabled={loggingOut}
          aria-busy={loggingOut}
        >
          <LogOut size={18} strokeWidth={1.6} aria-hidden className="rtl:-scale-x-100" />
          {loggingOut ? t('nav.loggingOut') : t('profile.nav.logout')}
        </button>
      </nav>
    </aside>
  )
}
