// Frame of the partner dashboard: sidebar with the code, top bar with notifications and the account menu.
import { ArrowRight, Ban, Bell, Clapperboard, Copy, House, Languages, Layers, LogOut, Megaphone, MessageCircle, Package, Share2, Store, Trophy, UserRound, Wallet, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import mark from '../../assets/oxxila-logo-mark.svg'
import { getPartnerShell } from '../../api/partnerHub'
import {
  HOME_PATH, MY_ACCOUNT_PATH, PARTNERS_ACCOUNT_PATH, PARTNERS_APP_PATH, PARTNERS_CAMPAIGNS_PATH, PARTNERS_CHALLENGES_PATH,
  PARTNERS_DELIVERIES_PATH, PARTNERS_LEVELS_PATH, PARTNERS_MONEY_PATH, PARTNERS_NOTIFICATIONS_PATH, PARTNERS_PRODUCTS_PATH,
} from '../../config/routes'
import { useAuth } from '../../context/AuthContext'
import { usePartnerNotices } from '../../hooks/usePartnerNotices'
import { usePartnerShare } from '../../hooks/usePartnerShare'
import { cn } from '../../lib/cn'
import { initials } from '../../utils/partnerHub'
import { NoticeRow } from './notices'
import { usePartner } from './partnerContext'
import { PartnersLogo } from './PartnersLogo'
import { ThemeButton } from './ThemeButton'
import { PButton, WhatsAppLink } from './ui'

interface NavItem {
  to: string
  icon: LucideIcon
  label: string
  /** The number on the menu item (open invitations, gifts waiting). */
  badge?: number
}

/** The menu follows what the team opened for this partner: home, money and account are always there. */
function useNav() {
  const { shell } = usePartner()
  const { tabs, suspended, counts } = shell
  const work: NavItem[] = suspended ? [] : [
    (tabs.campaigns || tabs.pr) && { to: PARTNERS_CAMPAIGNS_PATH, icon: Megaphone, label: 'campaigns', badge: counts?.campaigns },
    tabs.challenges && { to: PARTNERS_CHALLENGES_PATH, icon: Trophy, label: 'challenges' },
    (tabs.deliveries || (counts?.deliveries ?? 0) > 0) && { to: PARTNERS_DELIVERIES_PATH, icon: Clapperboard, label: 'deliveries', badge: counts?.deliveries },
    (tabs.pr || tabs.campaigns || (counts?.products ?? 0) > 0) && { to: PARTNERS_PRODUCTS_PATH, icon: Package, label: 'products', badge: counts?.products },
  ].filter((x): x is NavItem => Boolean(x))
  const home: NavItem = { to: PARTNERS_APP_PATH, icon: House, label: 'home' }
  const money: NavItem = { to: PARTNERS_MONEY_PATH, icon: Wallet, label: 'money' }
  const levels: NavItem[] = tabs.levels && !suspended ? [{ to: PARTNERS_LEVELS_PATH, icon: Layers, label: 'levels' }] : []
  const account: NavItem = { to: PARTNERS_ACCOUNT_PATH, icon: UserRound, label: 'account' }
  return { work, side: [money, ...levels, account], phone: [home, ...work.slice(0, 2), money, account], home }
}

const SHELL_REFRESH_MS = 20_000

export function DashShell() {
  const { t } = useTranslation('hub')
  const { update, shell: { suspended } } = usePartner()
  const { pathname } = useLocation()
  // The home page has the code on a ticket of its own.
  const onHome = pathname.replace(/\/$/, '') === PARTNERS_APP_PATH
  const nav = useNav()

  // The bell and the menu badges (campaigns to answer, gifts waiting) follow what the partner just did. They are read
  // again when the partner moves to another page, at most every SHELL_REFRESH_MS, and a moment after the move so the
  // new page's own request goes first. The first page needs nothing: the guard has just read the same numbers.
  const seenPath = useRef(pathname)
  const readAt = useRef<number | null>(null)
  useEffect(() => {
    if (seenPath.current === pathname) return
    seenPath.current = pathname
    // The guard read it when the dashboard opened; count from the first move.
    readAt.current ??= Date.now()
    if (Date.now() - readAt.current < SHELL_REFRESH_MS) return
    let active = true
    const timer = window.setTimeout(() => {
      readAt.current = Date.now()
      getPartnerShell()
        .then((response) => {
          if (!active || !response.data) return
          update({ unread: response.data.unread ?? 0, ...(response.data.counts ? { counts: response.data.counts } : {}) })
        })
        .catch(() => {})
    }, 1500)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [pathname, update])

  const link = ({ to, icon: Icon, label, badge }: NavItem) => (
    <NavLink key={to} to={to} end={to === PARTNERS_APP_PATH} className="pp-nv"><span className="pp-nv-i"><Icon size={17} strokeWidth={1.8} aria-hidden /></span>{t(`dash.${label}`)}{badge ? <span className="pp-bdg ms-auto" aria-label={String(badge)}>{badge}</span> : null}</NavLink>
  )
  return (
    <div className="pp pp-ds">
      <aside className="pp-sb">
        <div className="pp-sbi">
          <div className="px-2 pb-5"><PartnersLogo to={HOME_PATH} /></div>
          <nav aria-label={t('dash.aria')} className="flex flex-col gap-0.5">
            {link(nav.home)}
            {nav.work.length ? <div className="pp-nvh">{t('dash.workHeading')}</div> : null}
            {nav.work.map(link)}
            <div className="pp-nvh">{t('dash.accountHeading')}</div>
            {nav.side.map(link)}
          </nav>
          {onHome && !suspended ? null : <CodeCard />}
        </div>
      </aside>
      <div className="pp-mn">
        {onHome ? <div className="px-4 pt-3.5 lg:hidden"><PartnersLogo to={HOME_PATH} size="sm" /></div> : null}
        <Outlet />
        <nav className="pp-btm" aria-label={t('dash.aria')}>
          {nav.phone.map(({ to, icon: Icon, label, badge }) => (
            <NavLink key={to} to={to} end={to === PARTNERS_APP_PATH}>
              <span className="relative"><Icon size={20} strokeWidth={1.7} aria-hidden />{badge ? <span className="pp-bdg dot" aria-label={String(badge)}>{badge}</span> : null}</span>
              {t(`dash.${label}`)}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  )
}

function CodeCard() {
  const { t } = useTranslation('hub')
  const { shell } = usePartner()
  const { copy, share } = usePartnerShare(shell.code, shell.discount)
  return (
    <div className={cn('pp-mtk mt-auto', shell.suspended && 'grayscale')}>
      <div>
        <div>
          <div className="pp-m text-xs">{t(shell.suspended ? 'dash.codeOff' : 'yourCode')}</div>
          <bdi dir="ltr" className="block text-[19px] leading-tight font-semibold tracking-[.04em] text-[var(--pp-plum)]">{shell.code}</bdi>
        </div>
        <img src={mark} alt="" className="size-7 object-contain" />
      </div>
      <div>
        {shell.suspended ? (
          <span className="pp-m py-2 text-xs">{t('dash.codeOffText')}</span>
        ) : (
          <>
            <PButton kind="w" size="sm" icon={Copy} onClick={() => void copy()}>{t('dash.copy')}</PButton>
            <PButton kind="w" size="sm" icon={Share2} onClick={() => void share()}>{t('dash.shareIt')}</PButton>
          </>
        )}
      </div>
    </div>
  )
}

/** One dashboard page: its title, the shared top bar, then the content. */
export function DashPage({ title, sub, back, act, children }: { title: string; sub?: string; back?: string; act?: ReactNode; children: ReactNode }) {
  const { t, i18n } = useTranslation('hub')
  const { shell } = usePartner()
  const { pathname } = useLocation()
  const [open, setOpen] = useState<'' | 'bell' | 'menu'>('')
  const [openedOn, setOpenedOn] = useState(pathname)
  const barRef = useRef<HTMLElement>(null)
  if (openedOn !== pathname) {
    setOpenedOn(pathname)
    setOpen('')
  }

  useEffect(() => {
    if (!open) return
    const onDown = (event: PointerEvent) => {
      if (!barRef.current?.contains(event.target as Node)) setOpen('')
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen('')
      barRef.current?.querySelector<HTMLElement>('[aria-expanded="true"]')?.focus()
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const tierName = shell.tier ? (i18n.language.startsWith('ar') ? shell.tier.nameAr : shell.tier.nameEn) : ''
  return (
    <>
      <header ref={barRef} className="pp-tp">
        <div className="flex min-w-0 items-center gap-3">
          {back ? <Link to={back} className="pp-ib" aria-label={t('dash.back')}><ArrowRight size={18} strokeWidth={1.7} aria-hidden className="ltr:-scale-x-100" /></Link> : null}
          <div className="min-w-0">
            <h1>{title}</h1>
            {sub ? <p className="pp-m pp-s">{sub}</p> : null}
          </div>
        </div>
        <div className="flex flex-none items-center gap-2.5">
          {act ? <div className="hidden lg:block">{act}</div> : null}
          <ThemeButton className="max-lg:hidden" />
          <Link to={HOME_PATH} className="pp-ib" title={t('dash.store')} aria-label={t('dash.store')}><Store size={18} strokeWidth={1.7} aria-hidden /></Link>
          <button
            type="button"
            className="pp-ib"
            aria-expanded={open === 'bell'}
            aria-label={shell.unread ? `${t('dash.notifications')} (${shell.unread})` : t('dash.notifications')}
            onClick={() => setOpen(open === 'bell' ? '' : 'bell')}
          >
            <Bell size={18} strokeWidth={1.7} aria-hidden />
            {shell.unread ? <span className="pp-dot" /> : null}
          </button>
          <button
            type="button"
            className="flex items-center gap-2 text-start"
            aria-expanded={open === 'menu'}
            aria-label={t('dash.account')}
            onClick={() => setOpen(open === 'menu' ? '' : 'menu')}
          >
            <span className="pp-av" aria-hidden>{initials(shell.name)}</span>
            <span className="hidden leading-snug lg:block">
              <span className="block font-semibold">{shell.name}</span>
              <span className="pp-m text-xs">
                {shell.suspended ? t('dash.suspendedTitle') : [tierName, t('dash.rate', { rate: shell.rate })].filter(Boolean).join(' · ')}
              </span>
            </span>
          </button>
        </div>
        {open === 'bell' ? <BellPanel /> : null}
        {open === 'menu' ? <AccountMenu /> : null}
      </header>
      <main className="pp-bd">
        {shell.suspended ? (
          <section role="status" className="pp-bn no">
            <Ban size={22} strokeWidth={1.7} aria-hidden className="pp-bn-i" />
            <div className="min-w-0 flex-[1_1_220px]">
              <div className="text-[15px] font-semibold">{t('dash.codeStopped')}</div>
              <div className="text-[var(--pp-body)]">
                {shell.suspension?.reason ? t('dash.suspendedReason', { reason: shell.suspension.reason }) : t('dash.suspendedText')}
              </div>
            </div>
            <WhatsAppLink className="pp-b w"><MessageCircle size={18} strokeWidth={1.7} aria-hidden />{t('help.whatsappShort')}</WhatsAppLink>
          </section>
        ) : null}
        {act ? <div className="lg:hidden">{act}</div> : null}
        {children}
      </main>
    </>
  )
}

function BellPanel() {
  const { t } = useTranslation('hub')
  const { shell } = usePartner()
  const { notices, failed, markOne, markAll } = usePartnerNotices()
  return (
    <section className="pp-pop" aria-label={t('dash.notifications')}>
      <div className="flex items-center justify-between gap-3 border-b border-[var(--pp-line)] px-[18px] py-3">
        <h2 className="pp-h2">{t('dash.notifications')}</h2>
        {shell.unread ? <PButton kind="g" size="sm" onClick={() => void markAll().catch(() => {})}>{t('dash.markAll')}</PButton> : null}
      </div>
      {failed ? <p className="pp-m px-5 py-7 text-center">{t('loadFailed')}</p> : null}
      {notices?.length === 0 ? <p className="pp-m px-5 py-7 text-center">{t('dash.noNotifications')}</p> : null}
      {!notices && !failed ? <div className="pp-sk m-4 h-12" role="status" aria-label={t('loading')} /> : null}
      <div className="pp-lines max-h-[60dvh] overflow-y-auto">
        {notices?.slice(0, 5).map((notice) => <NoticeRow key={notice._id} notice={notice} onOpen={(n) => markOne(n._id)} />)}
      </div>
      <Link to={PARTNERS_NOTIFICATIONS_PATH} className="block border-t border-[var(--pp-line)] py-3 text-center font-semibold">{t('dash.allNotifications')}</Link>
    </section>
  )
}

function AccountMenu() {
  const { t, i18n } = useTranslation('hub')
  const { logout } = useAuth()
  const navigate = useNavigate()
  const { shell } = usePartner()
  const other = i18n.language.startsWith('ar') ? 'en' : 'ar'
  async function leave() {
    // Signed out on this device whatever the API answers.
    await logout().catch(() => {})
    navigate(HOME_PATH, { replace: true })
  }
  return (
    <section className="pp-pop menu py-1.5" aria-label={t('dash.account')}>
      <div className="border-b border-[var(--pp-line)] px-[18px] pt-1.5 pb-2.5">
        <b className="block font-semibold">{shell.name}</b>
        <span className="pp-m pp-s block [overflow-wrap:anywhere]"><bdi dir="ltr">{shell.email}</bdi></span>
      </div>
      <Link to={PARTNERS_ACCOUNT_PATH} className="pp-row pp-plain"><UserRound size={18} strokeWidth={1.7} aria-hidden />{t('dash.partnerAccount')}</Link>
      <Link to={MY_ACCOUNT_PATH} className="pp-row pp-plain"><Store size={18} strokeWidth={1.7} aria-hidden />{t('dash.storeAccount')}</Link>
      <button type="button" lang={other} className="pp-row" onClick={() => void i18n.changeLanguage(other)}>
        <Languages size={18} strokeWidth={1.7} aria-hidden />{other === 'ar' ? 'العربية' : 'English'}
      </button>
      <ThemeButton row />
      <button type="button" className="pp-row" onClick={() => void leave()}><LogOut size={18} strokeWidth={1.7} aria-hidden className="rtl:-scale-x-100" />{t('dash.logout')}</button>
    </section>
  )
}
