// src/components/account/AccountSidebar.tsx
import { BadgeCheck, ChevronRight, LogOut, Mail, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { accountNavSections, isAccountNavActive } from '../../config/accountNav'
import { ACCOUNT_REWARDS_PATH, HOME_PATH, PARTNERS_APP_PATH } from '../../config/routes'
import { useLoyaltySummary } from '../../hooks/useLoyaltySummary'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useWishlist } from '../../context/WishlistContext'
import { cn } from '../../lib/cn'
import { focusRingClasses } from '../ui/interactionStyles'
import { usePartnerHub } from '../../hooks/usePartnerHub'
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
  const { hub } = usePartnerHub()
  // Customers who have not applied yet see the programme marked as new.
  const newProgramme = Boolean(hub && !hub.isPartner && !hub.suspended && !hub.application && hub.applicationsOpen)
  const sections = accountNavSections(Boolean(summary?.hasPartnerPortal))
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
          {summary?.isPartner && (
            <Link
              to={PARTNERS_APP_PATH}
              className={cn(
                'mt-1 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#2e2b55] to-[#7b65fb] px-2.5 py-0.5 text-xs font-semibold text-white',
                focusRingClasses,
              )}
            >
              <BadgeCheck size={13} aria-hidden />
              {t('accountNav.partnerBadge')}
            </Link>
          )}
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

      <nav aria-label={t('profile.navAria')} className="mt-5 space-y-4">
        {sections.map((section) => (
          <div key={section.id} role="group" aria-label={t(section.labelKey)}>
            <p className="mb-1.5 px-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-secondary-text/80">
              {t(section.labelKey)}
            </p>
            {/* Grouped list (one card per section, rows split by hairlines) — same on every size. */}
            <ul className="overflow-hidden rounded-2xl border border-border-subtle bg-input/30">
              {section.items.map((item) => {
                const Icon = item.icon
                const active = isAccountNavActive(item, pathname)
                const badge = item.id === 'wishlist' && wishlistCount > 0 ? wishlistCount : null
                const isNew = item.id === 'partner' && newProgramme
                return (
                  <li key={item.id} className="border-b border-border-subtle last:border-b-0">
                    <Link
                      to={item.to}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'group relative flex items-center gap-3 px-3 py-3 transition-colors',
                        focusRingClasses,
                        active ? 'bg-accent/10' : 'hover:bg-accent/5',
                      )}
                    >
                      {/* Current page: accent bar on the reading-start edge. */}
                      {active && (
                        <span className="absolute inset-y-2 start-0 w-1 rounded-e-full bg-accent" aria-hidden />
                      )}
                      <span
                        className={cn(
                          'inline-flex size-9 shrink-0 items-center justify-center rounded-xl transition-colors',
                          active
                            ? 'bg-button-primary text-on-emphasis'
                            : 'bg-card text-secondary-text ring-1 ring-border-subtle group-hover:text-accent',
                        )}
                      >
                        <Icon size={18} strokeWidth={1.7} aria-hidden />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col leading-tight">
                        <span
                          className={cn(
                            'truncate text-sm font-medium',
                            active ? 'font-semibold text-primary-text' : 'text-primary-text',
                          )}
                        >
                          {t(item.labelKey)}
                        </span>
                        <span className="mt-0.5 truncate text-xs text-secondary-text">{t(item.hintKey)}</span>
                      </span>
                      {isNew && (
                        <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-on-emphasis">
                          {t('accountNav.newBadge')}
                        </span>
                      )}
                      {badge !== null && (
                        <span className="min-w-6 shrink-0 rounded-full bg-accent/15 px-2 py-0.5 text-center text-xs font-semibold tabular-nums text-accent">
                          {badge > 99 ? '99+' : badge}
                        </span>
                      )}
                      <ChevronRight
                        size={16}
                        aria-hidden
                        className={cn(
                          'shrink-0 transition-transform rtl:-scale-x-100',
                          active ? 'text-accent' : 'text-secondary-text/60 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5',
                        )}
                      />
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
            'flex w-full items-center gap-3 rounded-2xl border border-border-subtle px-3 py-3 text-start text-sm font-medium',
            'text-support-error transition-colors hover:border-support-error/30 hover:bg-support-error/5',
            focusRingClasses,
            loggingOut && 'pointer-events-none opacity-60',
          )}
          onClick={() => void handleLogout()}
          disabled={loggingOut}
          aria-busy={loggingOut}
        >
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-support-error/10">
            <LogOut size={17} strokeWidth={1.7} aria-hidden className="rtl:-scale-x-100" />
          </span>
          {loggingOut ? t('nav.loggingOut') : t('profile.nav.logout')}
        </button>
      </nav>
    </aside>
  )
}

