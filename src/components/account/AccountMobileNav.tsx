// src/components/account/AccountMobileNav.tsx
//
// Phones only. The desktop sidebar pushed every account page below the fold, so phones get what most
// shops do: a short profile card that scrolls away, and the account pages as tabs that stay on top.
import { BadgeCheck, ChevronRight, Sparkles } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import { accountNavSections, isAccountNavActive } from '../../config/accountNav'
import { ACCOUNT_REWARDS_PATH, PARTNERS_APP_PATH } from '../../config/routes'
import { useWishlist } from '../../context/WishlistContext'
import { useLoyaltySummary } from '../../hooks/useLoyaltySummary'
import { usePartnerHub } from '../../hooks/usePartnerHub'
import { cn } from '../../lib/cn'
import { focusRingClasses } from '../ui/interactionStyles'
import { UserAvatar } from './UserAvatar'

export function AccountMobileProfile({ name, email, avatar, avatarLoading }: {
  name: string
  email: string
  avatar?: string
  avatarLoading: boolean
}) {
  const { t } = useTranslation()
  const { summary } = useLoyaltySummary()
  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#2e2b55] via-[#5b47d6] to-[#8f7bff] p-4 text-white shadow-[0_12px_28px_-14px_rgba(91,71,214,0.8)] lg:hidden">
      <span aria-hidden className="pointer-events-none absolute -top-10 -end-8 size-32 rounded-full bg-white/10" />
      <span aria-hidden className="pointer-events-none absolute -bottom-12 end-16 size-24 rounded-full bg-white/[0.06]" />
      <div className="relative flex items-center gap-3">
        <span className="shrink-0 rounded-full bg-white ring-2 ring-white/40">
          <UserAvatar name={name} src={avatar} size="md" alt={name} loading={avatarLoading} />
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate font-display text-lg font-semibold">{name}</p>
          {email ? <p className="mt-0.5 truncate text-xs text-white/75"><bdi dir="ltr">{email}</bdi></p> : null}
          {summary?.isPartner ? (
            <Link to={PARTNERS_APP_PATH} className={cn('mt-1.5 inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-semibold', focusRingClasses)}>
              <BadgeCheck size={12} aria-hidden />
              {t('accountNav.partnerBadge')}
            </Link>
          ) : null}
        </div>
      </div>
      <Link
        to={ACCOUNT_REWARDS_PATH}
        className={cn('relative mt-4 flex items-center gap-3 rounded-2xl bg-white/12 px-3 py-2.5 backdrop-blur-sm transition-colors hover:bg-white/18', focusRingClasses)}
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/20">
          <Sparkles size={17} aria-hidden />
        </span>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block text-[11px] text-white/75">{t('loyalty.menu.yourPoints')}</span>
          {summary ? (
            <span className="flex items-baseline gap-1">
              <span dir="ltr" className="text-xl font-extrabold tabular-nums">{summary.balance.toLocaleString('en-US')}</span>
              <span className="text-[11px] text-white/80">{t('loyalty.menu.unit')}</span>
            </span>
          ) : (
            <span className="mt-1 block h-5 w-12 animate-pulse rounded bg-white/25" aria-hidden />
          )}
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#5b47d6]">
          {summary && summary.balance === 0 ? t('loyalty.menu.earn') : t('loyalty.menu.redeem')}
          <ChevronRight size={13} aria-hidden className="rtl:-scale-x-100" />
        </span>
      </Link>
    </section>
  )
}

export function AccountMobileTabs() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const { summary } = useLoyaltySummary()
  const { itemCount: wishlistCount } = useWishlist()
  const { hub } = usePartnerHub()
  const newProgramme = Boolean(hub && !hub.isPartner && !hub.suspended && !hub.application && hub.applicationsOpen)
  const activeRef = useRef<HTMLAnchorElement>(null)
  // The current tab is always in view, even when it is the last one.
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [pathname])
  const items = accountNavSections(Boolean(summary?.hasPartnerPortal)).flatMap((section) => section.items)

  return (
    <nav
      aria-label={t('profile.navAria')}
      className="sticky top-0 z-30 -mx-[var(--page-gutter)] border-b border-border-subtle bg-background/85 px-[var(--page-gutter)] py-2.5 backdrop-blur-md lg:hidden"
    >
      {/* Faded edges say there is more to swipe. */}
      <div className="overflow-x-auto [mask-image:linear-gradient(to_right,transparent,#000_14px,#000_calc(100%-14px),transparent)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <ul className="flex w-max gap-2 px-1">
          {items.map((item) => {
            const Icon = item.icon
            const active = isAccountNavActive(item, pathname)
            const count = item.id === 'wishlist' && wishlistCount > 0 ? wishlistCount : null
            return (
              <li key={item.id}>
                <Link
                  ref={active ? activeRef : undefined}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold whitespace-nowrap transition-colors',
                    focusRingClasses,
                    active
                      ? 'bg-button-primary text-on-emphasis shadow-[0_6px_14px_-8px_rgba(91,71,214,0.9)]'
                      : 'bg-card text-primary-text ring-1 ring-border-subtle hover:text-accent',
                  )}
                >
                  <Icon size={16} strokeWidth={1.9} aria-hidden className={active ? undefined : 'text-accent'} />
                  {t(item.labelKey)}
                  {count !== null ? (
                    <span className={cn('rounded-full px-1.5 text-[11px] tabular-nums', active ? 'bg-white/20' : 'bg-accent/12 text-accent')}>{count > 99 ? '99+' : count}</span>
                  ) : null}
                  {item.id === 'partner' && newProgramme ? (
                    <span className={cn('rounded-full px-1.5 text-[10px]', active ? 'bg-white/20' : 'bg-accent text-on-emphasis')}>{t('accountNav.newBadge')}</span>
                  ) : null}
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </nav>
  )
}
