// src/components/layout/Navbar.tsx
import { AnimatePresence, motion, type Variants } from 'framer-motion'
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  Compass,
  Heart,
  Handshake,
  Home,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  ShoppingBag,
  Sparkles,
  User,
  X,
  type LucideIcon,
  BadgePercent,
} from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { accountNavSections, isAccountNavActive, type AccountNavLink } from '../../config/accountNav'
import {
  ACCOUNT_REWARDS_PATH,
  CART_PATH,
  WISHLIST_PATH,
  CATEGORIES_PATH,
  DOCS_PATH,
  HOME_PATH,
  LOGIN_PATH,
  MY_ACCOUNT_PATH,
  PARTNERS_APP_PATH,
  PARTNERS_PATH,
  SHOP_PATH,
} from '../../config/routes'
import { useAuth } from '../../context/AuthContext'
import { useWishlist } from '../../context/WishlistContext'
import { useCart } from '../../context/CartContext'
import { useToast } from '../../context/ToastContext'
import { usePartnerProgram } from '../../hooks/usePartnerProgram'
import { useLoyaltySummary } from '../../hooks/useLoyaltySummary'
import { useUserAvatar } from '../../hooks/useUserAvatar'
import { afterPaint } from '../../lib/afterPaint'
import { adminReturnPath } from '../../utils/adminReturn'
import { isAdminRole } from '../../utils/postLoginRedirect'
import chevronDownIcon from '../../assets/header/chevron-down.svg'
import basketIcon from '../../assets/header/shopping-basket-01.svg'
import userIcon from '../../assets/header/user.svg'
import { UserAvatar } from '../account/UserAvatar'
import { Logo } from '../ui/Logo'
import { MaskIcon } from '../ui/MaskIcon'
import { typeSmallClasses } from '../ui/typography'
import { AccountDropdown } from './AccountDropdown'
import { WishlistPopover } from './WishlistPopover'

const drawerListVariants: Variants = {
  closed: {},
  open: { transition: { staggerChildren: 0.05, delayChildren: 0.12 } },
}

const drawerItemVariants: Variants = {
  closed: { opacity: 0, y: 10 },
  open: { opacity: 1, y: 0, transition: { duration: 0.25, ease: 'easeOut' } },
}

const NAV_ICONS: Record<string, LucideIcon> = {
  [HOME_PATH]: Home,
  [SHOP_PATH]: Compass,
  [CATEGORIES_PATH]: LayoutGrid,
  [DOCS_PATH]: BookOpen,
  [PARTNERS_PATH]: Handshake,
}

interface DrawerItem {
  id: string
  to: string
  label: string
  icon: LucideIcon
  active: boolean
  badge?: string | null
}

function BurgerIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M4 6H16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M4 12H20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M4 18H12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

export function Navbar() {
  const { t, i18n } = useTranslation()
  const drawerOffset = i18n.dir() === 'rtl' ? '100%' : '-100%'
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { isAuthenticated, logout, user } = useAuth()
  const isAdmin = isAuthenticated && isAdminRole(user?.role)
  const { name, src, loading: avatarLoading } = useUserAvatar()
  const loyalty = useLoyaltySummary()
  const hasPartnerPortal = isAuthenticated && Boolean(loyalty.summary?.hasPartnerPortal)
  const applicationsOpen = Boolean(usePartnerProgram().program?.applicationsOpen)
  const { itemCount, openCartDrawer } = useCart()
  const { itemCount: wishlistCount } = useWishlist()
  const toast = useToast()
  const [menuOpen, setMenuOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [authLoading, setAuthLoading] = useState(false)
  const accountMenuRef = useRef<HTMLDivElement>(null)
  const accountMenuId = useId()

  const navLinks = useMemo<Array<{ labelKey: string; to: string; hasChevron?: boolean }>>(
    () => [
      { labelKey: 'nav.home', to: HOME_PATH },
      { labelKey: 'nav.shop', to: SHOP_PATH },
      { labelKey: 'nav.categories', to: CATEGORIES_PATH },
      { labelKey: 'nav.docs', to: DOCS_PATH },
      ...(applicationsOpen ? [{ labelKey: 'hub:nav.join', to: PARTNERS_PATH }] : []),
    ],
    [applicationsOpen],
  )

  const drawerSections = useMemo(() => {
    const isActivePath = (to: string) => pathname === to || pathname.startsWith(`${to}/`)
    const countLabel = (n: number) => (n > 99 ? '99+' : n > 0 ? String(n) : null)
    const navSections = accountNavSections(hasPartnerPortal)
    const shoppingItems = navSections.find((s) => s.id === 'shopping')?.items ?? []
    const accountItems = navSections.find((s) => s.id === 'account')?.items ?? []
    const toItem = (item: AccountNavLink): DrawerItem => ({
      id: item.id,
      to: item.to,
      label: t(item.labelKey),
      icon: item.icon,
      active: isAccountNavActive(item, pathname),
      badge: item.id === 'wishlist' ? countLabel(wishlistCount) : null,
    })
    const browse: DrawerItem[] = navLinks.map((link) => ({
      id: link.to,
      to: link.to,
      label: t(link.labelKey),
      icon: NAV_ICONS[link.to] ?? Home,
      active: isActivePath(link.to),
    }))
    const cart: DrawerItem = {
      id: 'cart',
      to: CART_PATH,
      label: t('nav.cart'),
      icon: ShoppingBag,
      active: isActivePath(CART_PATH),
      badge: countLabel(itemCount),
    }
    const wishlist: DrawerItem = {
      id: 'wishlist',
      to: WISHLIST_PATH,
      label: t('accountNav.wishlist'),
      icon: Heart,
      active: isActivePath(WISHLIST_PATH),
      badge: countLabel(wishlistCount),
    }
    const sections: Array<{ id: string; label: string; items: DrawerItem[] }> = [
      { id: 'browse', label: t('nav.drawerBrowse'), items: browse },
      {
        id: 'shopping',
        label: t('accountNav.sections.shopping'),
        items: isAuthenticated ? [cart, ...shoppingItems.map(toItem)] : [cart, wishlist],
      },
    ]
    if (isAuthenticated && accountItems.length) {
      sections.push({ id: 'account', label: t('accountNav.sections.account'), items: accountItems.map(toItem) })
    }
    return sections
  }, [isAuthenticated, itemCount, hasPartnerPortal, navLinks, pathname, t, wishlistCount])

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [menuOpen])

  function closeAccountMenu() {
    setAccountOpen(false)
  }

  async function handleLogout() {
    if (authLoading) return

    setAuthLoading(true)
    setAccountOpen(false)

    try {
      await logout()
      toast.success(t('nav.logOut'))
      setMenuOpen(false)
      navigate(HOME_PATH, { replace: true })
    } catch {
      toast.error(t('nav.logOut'))
    } finally {
      setAuthLoading(false)
    }
  }

  const authActionClass = [
    'inline-flex min-h-11 items-center gap-2 rounded',
    'text-secondary-text hover:text-primary-text',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
    authLoading ? 'pointer-events-none opacity-60' : '',
  ].join(' ')

  const signInClass = [
    'inline-flex min-h-9 min-w-9 shrink-0 items-center justify-end gap-1 rounded text-start sm:min-h-11 sm:min-w-11 md:min-h-0',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
  ].join(' ')

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    [
      'site-header__text-small relative inline-flex items-center justify-center gap-2.5 transition-colors',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded',
      isActive ? 'text-primary-text' : 'text-secondary-text hover:text-primary-text',
    ].join(' ')

  function NavLinkContent({
    label,
    hasChevron,
    isActive,
  }: {
    label: string
    hasChevron?: boolean
    isActive: boolean
  }) {
    return (
      <>
        {label}
        {hasChevron && <MaskIcon src={chevronDownIcon} width={13.0667} height={7.23333} />}
        {isActive && (
          <span
            className="absolute top-full left-1/2 h-[3px] w-[9px] -translate-x-1/2 rounded-medium bg-primary-text"
            aria-hidden
          />
        )}
      </>
    )
  }

  return (
    <header className="site-header relative z-50 bg-background">
      <nav
        className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center px-[var(--page-gutter)] py-2.5 sm:gap-3 sm:py-3 md:gap-small lg:pt-extra-large lg:pb-medium"
        aria-label={t('nav.mainNavigation')}
      >
        <button
          type="button"
          className={[
            'flex min-h-11 min-w-11 items-center justify-start rounded-lg md:hidden',
            'text-primary-text hover:bg-input',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
          ].join(' ')}
          aria-label={menuOpen ? t('nav.closeMenu') : t('nav.openMenu')}
          aria-expanded={menuOpen}
          onClick={() => {
            setAccountOpen(false)
            // The menu is a lot to draw on a slow phone: the tap is shown first.
            void afterPaint().then(() => setMenuOpen((open) => !open))
          }}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={menuOpen ? 'close' : 'open'}
              className="flex"
              initial={{ opacity: 0, rotate: -90, scale: 0.7 }}
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              exit={{ opacity: 0, rotate: 90, scale: 0.7 }}
              transition={{ duration: 0.18 }}
            >
              {menuOpen ? <X size={22} /> : <BurgerIcon />}
            </motion.span>
          </AnimatePresence>
        </button>

        <ul className="hidden min-w-0 items-center gap-6 md:flex lg:gap-[33px]">
          {navLinks.map((link) => (
            <li key={link.to}>
              <NavLink to={link.to} className={linkClass}>
                {({ isActive }) => (
                  <NavLinkContent
                    label={t(link.labelKey)}
                    hasChevron={link.hasChevron}
                    isActive={isActive}
                  />
                )}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="flex min-w-0 items-center justify-center">
          <Logo size="header" />
        </div>

        <div className="flex min-w-0 items-center justify-end gap-1 sm:gap-3 md:gap-medium">
          {isAdmin ? (
            <Link
              to={adminReturnPath()}
              title={t('nav.backToDashboard')}
              aria-label={t('nav.backToDashboard')}
              className={[
                'inline-flex size-9 shrink-0 items-center justify-center gap-2 rounded-full sm:size-11 lg:size-auto lg:h-10 lg:px-4',
                'bg-button-primary text-sm font-semibold text-on-emphasis transition-[filter] hover:brightness-110',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
              ].join(' ')}
            >
              <LayoutDashboard size={18} aria-hidden />
              <span className="hidden lg:inline">{t('nav.adminDashboard')}</span>
            </Link>
          ) : null}
          {hasPartnerPortal ? (
            <Link
              to={PARTNERS_APP_PATH}
              title={t('nav.partnerDashboard')}
              aria-label={t('nav.partnerDashboard')}
              className={[
                'inline-flex size-9 shrink-0 items-center justify-center gap-2 rounded-full sm:size-11 xl:size-auto xl:h-10 xl:px-4',
                'bg-accent/10 text-sm font-semibold text-accent transition-colors hover:bg-accent/20',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
              ].join(' ')}
            >
              <BadgePercent size={19} aria-hidden />
              <span className="hidden xl:inline">{t('nav.partnerDashboard')}</span>
            </Link>
          ) : null}
          <WishlistPopover />
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false)
              setAccountOpen(false)
              openCartDrawer()
            }}
            aria-haspopup="dialog"
            data-tour="bag"
            className={[
              'relative flex size-9 shrink-0 items-center justify-center rounded-full transition-colors sm:size-11',
              'text-icon-primary hover:bg-input',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
            ].join(' ')}
            aria-label={
              itemCount > 0
                ? t('nav.shoppingBagWithCount', { count: itemCount })
                : t('nav.shoppingBag')
            }
          >
            <MaskIcon src={basketIcon} width={20.5} height={21.5} frame={24} />
            {itemCount > 0 && (
              // key remounts the badge on every count change so the bump replays.
              // The ring matches the header background so the badge reads cleanly over the bag.
              <span
                key={itemCount}
                className="absolute end-0 top-0 flex h-[18px] min-w-[18px] animate-[cart-badge-bump_0.4s_ease-out] items-center justify-center rounded-full bg-button-primary px-1 text-[11px] font-bold leading-none text-on-emphasis ring-2 ring-background motion-reduce:animate-none"
              >
                {itemCount > 99 ? '99+' : itemCount}
              </span>
            )}
          </button>
          {/* Desktop: a hairline separates the shopping icons from the account area. */}
          <span className="mx-1 hidden h-6 w-px shrink-0 bg-border-subtle lg:block" aria-hidden />
          {isAuthenticated ? (
            <>
              <div ref={accountMenuRef} className="relative min-w-0">
                <button
                  type="button"
                  // Phones: a plain 36px avatar target, same size as the cart icon next to it.
                  className={`${authActionClass} max-w-full max-sm:min-h-9 max-sm:min-w-9 max-sm:justify-center sm:gap-3 sm:rounded-xl sm:px-2 sm:transition-colors sm:hover:bg-input`}
                  aria-label={t('nav.openAccountMenu')}
                  data-tour="account-menu"
                  aria-haspopup="menu"
                  aria-expanded={accountOpen}
                  aria-controls={accountMenuId}
                  onClick={() => {
                    setMenuOpen(false)
                    setAccountOpen((open) => !open)
                  }}
                >
                  <UserAvatar
                    name={name}
                    src={src}
                    size="sm"
                    className="max-sm:h-9 max-sm:w-9 max-sm:text-xs"
                    alt={name}
                    loading={avatarLoading}
                  />
                  <span className="hidden min-w-0 flex-col items-start leading-tight sm:flex">
                    <span className="site-header__text-xs text-secondary-text">{t('nav.hello')}</span>
                    <span className="site-header__text-xs max-w-[11rem] truncate font-semibold text-primary-text">
                      {name}
                    </span>
                  </span>
                  <ChevronDown size={14} aria-hidden className="hidden shrink-0 text-secondary-text sm:block" />
                </button>
                <AccountDropdown
                  id={accountMenuId}
                  open={accountOpen}
                  onClose={closeAccountMenu}
                  rootRef={accountMenuRef}
                  name={name}
                  email={user?.email}
                  avatarSrc={src}
                  avatarLoading={avatarLoading}
                  onLogout={() => void handleLogout()}
                  loggingOut={authLoading}
                />
              </div>
            </>
          ) : (
            <NavLink to={LOGIN_PATH} className={signInClass}>
              <MaskIcon
                src={userIcon}
                width={19.5004}
                height={21.5}
                frame={24}
                className="text-icon-primary"
              />
              <span className="site-header__text-xs hidden flex-col items-start sm:inline-flex">
                <span className="text-primary-text">{t('nav.signInRegister')}</span>
                <span className="text-secondary-text">{t('nav.account')}</span>
              </span>
            </NavLink>
          )}
        </div>
      </nav>

      <AnimatePresence>
        {menuOpen && (
          <motion.button
            key="menu-overlay"
            type="button"
            className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-[2px] md:hidden"
            aria-label={t('nav.closeMenuOverlay')}
            onClick={() => setMenuOpen(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          />
        )}
        {menuOpen && (
          <motion.div
            key="menu-drawer"
            role="dialog"
            aria-modal="true"
            aria-label={t('nav.mainNavigation')}
            className="fixed inset-y-0 start-0 z-[70] flex w-[min(340px,88vw)] flex-col border-e border-border-subtle bg-card shadow-2xl md:hidden"
            initial={{ x: drawerOffset }}
            animate={{ x: 0 }}
            exit={{ x: drawerOffset }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
          >
            <div className="flex items-center justify-between px-5 pb-3 pt-5">
              <Logo />
              <button
                type="button"
                className="inline-flex size-10 items-center justify-center rounded-full bg-input text-primary-text transition-transform duration-200 hover:rotate-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none"
                aria-label={t('nav.closeMenu')}
                onClick={() => setMenuOpen(false)}
              >
                <X size={20} />
              </button>
            </div>

            <motion.div
              className="flex-1 overflow-y-auto overscroll-contain px-3 pb-4"
              variants={drawerListVariants}
              initial="closed"
              animate="open"
            >
              {isAdmin ? (
                <motion.div variants={drawerItemVariants} className="mb-2">
                  <Link
                    to={adminReturnPath()}
                    onClick={() => setMenuOpen(false)}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-button-primary px-4 py-3 text-sm font-semibold text-on-emphasis transition-[filter] hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                  >
                    <LayoutDashboard size={18} aria-hidden />
                    {t('nav.backToDashboard')}
                  </Link>
                </motion.div>
              ) : null}
              {isAuthenticated ? (
                <motion.div variants={drawerItemVariants} className="mb-2 overflow-hidden rounded-3xl bg-gradient-to-b from-accent/10 to-accent/[0.03] p-2">
                  <Link
                    to={MY_ACCOUNT_PATH}
                    onClick={() => setMenuOpen(false)}
                    className="group flex items-center gap-3 rounded-2xl p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <span className="shrink-0 rounded-full ring-2 ring-accent/30 ring-offset-2 ring-offset-card">
                      <UserAvatar
                        name={name}
                        src={src}
                        size="sm"
                        className="h-12 w-12 text-base"
                        alt={name}
                        loading={avatarLoading}
                      />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5 text-start leading-tight">
                      <span className="w-full truncate font-display text-base font-semibold text-primary-text">{name}</span>
                      {user?.email ? (
                        <span className="w-full truncate text-start text-xs text-secondary-text">
                          <bdi dir="ltr">{user.email}</bdi>
                        </span>
                      ) : null}
                      <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-accent">
                        {t('loyalty.menu.viewAccount')}
                        <ChevronRight size={12} aria-hidden className="rtl:-scale-x-100" />
                      </span>
                    </span>
                  </Link>
                  <Link
                    to={ACCOUNT_REWARDS_PATH}
                    onClick={() => setMenuOpen(false)}
                    className="mt-1 flex items-center gap-3 rounded-2xl bg-gradient-to-br from-[#7b65fb] via-[#8f7bff] to-[#b78cff] p-3 text-white shadow-[0_8px_20px_-8px_rgba(123,101,251,0.7)] transition-[filter] hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/20">
                      <Sparkles size={19} aria-hidden />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col leading-tight">
                      <span className="text-xs text-white/85">{t('loyalty.menu.yourPoints')}</span>
                      {loyalty.summary ? (
                        <span className="mt-0.5 flex items-baseline gap-1.5">
                          <span dir="ltr" className="text-2xl font-extrabold tabular-nums">
                            {loyalty.summary.balance.toLocaleString('en-US')}
                          </span>
                          <span className="text-xs text-white/85">{t('loyalty.menu.unit')}</span>
                        </span>
                      ) : (
                        <span className="mt-1 h-6 w-14 animate-pulse rounded-md bg-white/25" aria-hidden />
                      )}
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#6b55f0]">
                      {loyalty.summary && loyalty.summary.balance === 0 ? t('loyalty.menu.earn') : t('loyalty.menu.redeem')}
                      <ChevronRight size={13} aria-hidden className="rtl:-scale-x-100" />
                    </span>
                  </Link>
                </motion.div>
              ) : (
                <motion.div variants={drawerItemVariants} className="mb-2 rounded-3xl bg-gradient-to-b from-accent/10 to-accent/[0.03] p-4">
                  <p className="mb-3 text-sm leading-relaxed text-secondary-text">{t('nav.drawerGuestHint')}</p>
                  <Link
                    to={LOGIN_PATH}
                    onClick={() => setMenuOpen(false)}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-button-primary px-4 py-3 text-sm font-semibold text-on-emphasis shadow-[0_8px_20px_-10px_rgba(123,101,251,0.8)] transition-[filter] hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                  >
                    <User size={18} aria-hidden />
                    {t('nav.signInRegister')}
                  </Link>
                </motion.div>
              )}

              {drawerSections.map((section) => (
                <motion.div key={section.id} variants={drawerItemVariants} role="group" aria-label={section.label}>
                  <p className="px-3 pb-1 pt-3 text-[11px] uppercase tracking-[0.08em] text-secondary-text/80">
                    {section.label}
                  </p>
                  <ul className="flex flex-col gap-0.5">
                    {section.items.map((item) => {
                      const Icon = item.icon
                      const active = item.active
                      return (
                        <li key={item.id}>
                          <Link
                            to={item.to}
                            aria-current={active ? 'page' : undefined}
                            onClick={() => setMenuOpen(false)}
                            className={[
                              'flex w-full items-center gap-3 rounded-2xl px-3 py-2 transition-colors',
                              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                              active ? 'bg-accent/10 text-accent' : 'text-primary-text hover:bg-accent/10 hover:text-accent',
                            ].join(' ')}
                          >
                            <span
                              className={[
                                'inline-flex size-9 shrink-0 items-center justify-center rounded-xl',
                                active ? 'bg-button-primary text-on-emphasis' : 'bg-input text-current',
                              ].join(' ')}
                            >
                              <Icon size={17} strokeWidth={1.6} aria-hidden />
                            </span>
                            <span className={`min-w-0 flex-1 truncate text-start ${typeSmallClasses}`}>{item.label}</span>
                            {item.badge ? (
                              <span className="min-w-6 rounded-full bg-button-primary px-2 py-0.5 text-center text-[11px] font-bold leading-4 text-on-emphasis tabular-nums">
                                {item.badge}
                              </span>
                            ) : null}
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                </motion.div>
              ))}
            </motion.div>

            {isAuthenticated ? (
              <div className="border-t border-border-subtle p-3">
                <button
                  type="button"
                  className={[
                    'flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-start text-sm transition-colors',
                    'text-support-error hover:bg-support-error/10',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                    authLoading ? 'pointer-events-none opacity-60' : '',
                  ].join(' ')}
                  onClick={() => void handleLogout()}
                  disabled={authLoading}
                  aria-busy={authLoading}
                >
                  <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-support-error/10">
                    <LogOut size={17} strokeWidth={1.6} aria-hidden className="rtl:-scale-x-100" />
                  </span>
                  {authLoading ? t('nav.loggingOut') : t('nav.logOut')}
                </button>
              </div>
            ) : null}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
