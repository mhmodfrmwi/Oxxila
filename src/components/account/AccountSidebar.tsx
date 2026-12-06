// src/components/account/AccountSidebar.tsx
import { ChevronRight, LogOut, Mail, Sparkles } from 'lucide-react'
import { useState } from 'react'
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
        'min-w-0 rounded-3xl border border-border-subtle bg-card p-3 shadow-sm sm:p-4 lg:p-5',
        className,
      )}
      aria-label={t('profile.sidebarAria')}
    >
      {/* Who's signed in — the full email stays readable (wraps instead of being cut). */}
      <div className="flex items-center gap-4 rounded-2xl bg-gradient-to-b from-accent/10 to-accent/[0.03] p-4 lg:flex-col lg:p-5 lg:text-center">
        <span className="shrink-0 rounded-full ring-2 ring-accent/30 ring-offset-2 ring-offset-card">
          <UserAvatar name={name} src={avatar} size="md" alt={name} loading={avatarLoading} />
        </span>
        <div className="min-w-0 flex-1 lg:w-full">
          <p className="truncate font-display text-lg font-semibold text-primary-text">{name}</p>
          {email && (
            <p
              className="mt-1.5 inline-flex max-w-full items-start gap-1.5 rounded-xl bg-card/80 px-2.5 py-1.5 text-[13px] text-primary-text/85 ring-1 ring-border-subtle"
              dir="ltr"
            >
              <Mail size={14} aria-hidden className="mt-0.5 shrink-0 text-accent" />
              <span className="min-w-0 text-start [overflow-wrap:anywhere]">
                {/* Long addresses wrap after the @, not in the middle of the name. */}
                {email.includes('@') ? (
                  <>
                    {email.slice(0, email.indexOf('@'))}
                    <wbr />
                    {email.slice(email.indexOf('@'))}
                  </>
                ) : (
                  email
                )}
              </span>
            </p>
          )}
        </div>
      </div>

      {/* Points — same card as the header menu, so it reads as one feature everywhere. */}
      <Link
        to={ACCOUNT_REWARDS_PATH}
        className={cn(
          'mt-3 flex items-center gap-3 rounded-2xl bg-gradient-to-br from-[#7b65fb] via-[#8f7bff] to-[#b78cff] p-3 text-white shadow-[0_8px_20px_-8px_rgba(123,101,251,0.7)] transition-[filter] hover:brightness-110',
          focusRingClasses,
        )}
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/20">
          <Sparkles size={19} aria-hidden />
        </span>
        <span className="flex min-w-0 flex-1 flex-col leading-tight">
          <span className="text-xs text-white/85">{t('loyalty.menu.yourPoints')}</span>
          {summary ? (
            <span className="mt-0.5 flex items-baseline gap-1.5">
              <span dir="ltr" className="text-2xl font-extrabold tabular-nums">
                {summary.balance.toLocaleString('en-US')}
              </span>
              <span className="text-xs text-white/85">{t('loyalty.menu.unit')}</span>
            </span>
          ) : (
            <span className="mt-1 h-6 w-14 animate-pulse rounded-md bg-white/25" aria-hidden />
          )}
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#6b55f0]">
          {summary && summary.balance === 0 ? t('loyalty.menu.earn') : t('loyalty.menu.redeem')}
          <ChevronRight size={13} aria-hidden className="rtl:-scale-x-100" />
        </span>
      </Link>

      <nav aria-label={t('profile.navAria')} className="mt-4 space-y-4">
        {ACCOUNT_NAV_SECTIONS.map((section) => (
          <div key={section.id} role="group" aria-label={t(section.labelKey)}>
            <p className="mb-2 flex items-center gap-2 px-1 text-xs font-semibold text-secondary-text">
              {t(section.labelKey)}
              <span className="h-px flex-1 bg-border-subtle" aria-hidden />
            </p>
            {/* Phones: two tiles a row (a lone last one takes the full row); tablets: four. Desktop: a list with hints. */}
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-1 lg:gap-1 [&>li:last-child:nth-child(odd)]:col-span-2 sm:[&>li:last-child:nth-child(odd)]:col-span-1 lg:[&>li]:col-span-1">
              {section.items.map((item) => {
                const Icon = item.icon
                const active = isAccountNavActive(item, pathname)
                const badge = item.id === 'wishlist' && wishlistCount > 0 ? wishlistCount : null
                return (
                  <li key={item.id} className="min-w-0">
                    <Link
                      to={item.to}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'relative flex h-full items-center gap-2.5 rounded-2xl border px-2.5 py-2.5 text-start transition-colors',
                        'lg:gap-3 lg:border-transparent lg:px-3',
                        focusRingClasses,
                        active
                          ? 'border-accent/40 bg-accent/10 text-accent lg:bg-accent/10'
                          : 'border-border-subtle text-primary-text hover:border-accent/30 hover:bg-accent/5 hover:text-accent',
                      )}
                    >
                      <span
                        className={cn(
                          'inline-flex size-9 shrink-0 items-center justify-center rounded-xl',
                          active ? 'bg-button-primary text-on-emphasis' : 'bg-input text-current',
                        )}
                      >
                        <Icon size={18} strokeWidth={1.7} aria-hidden />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col leading-tight">
                        <span className="truncate text-[13px] font-medium lg:font-serif lg:text-sm lg:font-normal">
                          {t(item.labelKey)}
                        </span>
                        <span className="mt-0.5 hidden truncate text-[11px] text-secondary-text lg:block">
                          {t(item.hintKey)}
                        </span>
                      </span>
                      {badge !== null && (
                        <span
                          className={cn(
                            'min-w-6 shrink-0 rounded-full px-2 py-0.5 text-center text-xs font-semibold tabular-nums',
                            active ? 'bg-button-primary text-on-emphasis' : 'bg-accent/15 text-accent',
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

        <button
          type="button"
          className={cn(
            'flex w-full items-center justify-center gap-2 rounded-2xl border border-support-error/25 bg-support-error/5 px-3 py-3 text-sm font-medium',
            'text-support-error transition-colors hover:bg-support-error/10 lg:justify-start',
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
