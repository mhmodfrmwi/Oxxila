// Frame of the partner dashboard: sidebar with the code, top bar with notifications and the account menu.
import { ArrowRight, Ban, Bell, BookOpen, ChevronDown, CircleUserRound, Clapperboard, Copy, House, Languages, Layers, LogOut, Megaphone, Mail, MessageCircle, Moon, Package, Share2, Store, Sun, Trophy, UserRound, Wallet, type LucideIcon } from 'lucide-react'
import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import mark from '../../assets/oxxila-logo-mark.svg'
import { getPartnerShell } from '../../api/partnerHub'
import {
  HOME_PATH, MY_ACCOUNT_PATH, PARTNERS_ACCOUNT_PATH, PARTNERS_APP_PATH, PARTNERS_CAMPAIGNS_PATH, PARTNERS_CHALLENGES_PATH,
  PARTNERS_DELIVERIES_PATH, PARTNERS_KNOWLEDGE_PATH, PARTNERS_LEVELS_PATH, PARTNERS_MESSAGES_PATH, PARTNERS_MONEY_PATH, PARTNERS_NOTIFICATIONS_PATH, PARTNERS_PRODUCTS_PATH,
} from '../../config/routes'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { usePartnerNotices } from '../../hooks/usePartnerNotices'
import { usePartnerShare } from '../../hooks/usePartnerShare'
import { cn } from '../../lib/cn'
import { warmPartnerPages } from '../../routes/partnerPages'
import { TierIcon } from './dashParts'
import { NoticeRow } from './notices'
import { usePartner } from './partnerContext'
import type { HowTopic } from '../../types/partnerKnowledge'
import { firstName } from '../../utils/partnerHub'
import { PartnersLogo } from './PartnersLogo'
import { ThemeButton } from './ThemeButton'
import { PageHint } from './help/Hint'
import { PartnerTour } from './tour/PartnerTour'
import { PButton, Skeleton, WhatsAppLink } from './ui'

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
    { to: PARTNERS_KNOWLEDGE_PATH, icon: BookOpen, label: 'knowledge' },
  ].filter((x): x is NavItem => Boolean(x))
  const home: NavItem = { to: PARTNERS_APP_PATH, icon: House, label: 'home' }
  const money: NavItem = { to: PARTNERS_MONEY_PATH, icon: Wallet, label: 'money' }
  const levels: NavItem[] = tabs.levels && !suspended ? [{ to: PARTNERS_LEVELS_PATH, icon: Layers, label: 'levels' }] : []
  const messages: NavItem = { to: PARTNERS_MESSAGES_PATH, icon: Mail, label: 'messages', badge: shell.unreadMessages }
  const account: NavItem = { to: PARTNERS_ACCOUNT_PATH, icon: UserRound, label: 'account' }
  return { work, side: [messages, money, ...levels, account], phone: [home, ...work.filter((x) => x.to !== PARTNERS_KNOWLEDGE_PATH).slice(0, 2), money, account], home }
}

const SHELL_REFRESH_MS = 20_000

export function DashShell() {
  const { t } = useTranslation('hub')
  const { update } = usePartner()
  const { pathname } = useLocation()
  // The home page has the code on a ticket of its own.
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
          update({ unread: response.data.unread ?? 0, unreadMessages: response.data.unreadMessages ?? 0, importantMessage: response.data.importantMessage ?? null, ...(response.data.counts ? { counts: response.data.counts } : {}) })
        })
        .catch(() => {})
    }, 1500)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [pathname, update])

  // The other pages' files come while the partner reads this one, so moving to them is immediate.
  useEffect(() => warmPartnerPages(), [])

  const link = ({ to, icon: Icon, label, badge }: NavItem) => (
    <NavLink key={to} to={to} end={to === PARTNERS_APP_PATH} data-pt={`nav-${label}`} className="pp-nv"><span className="pp-nv-i"><Icon size={19} strokeWidth={1.8} aria-hidden /></span>{t(`dash.${label}`)}{badge ? <span className="pp-bdg" aria-label={String(badge)}>{badge}</span> : null}</NavLink>
  )
  return (
    <div className="pp pp-ds">
      <aside className="pp-sb">
        <div className="pp-sbi">
          <div className="px-2 pb-6"><PartnersLogo to={HOME_PATH} /></div>
          <nav aria-label={t('dash.aria')} className="flex flex-col gap-0.5">
            {link(nav.home)}
            {nav.work.length ? <div className="pp-nvh">{t('dash.workHeading')}</div> : null}
            {nav.work.map(link)}
            <div className="pp-nvh">{t('dash.accountHeading')}</div>
            {nav.side.map(link)}
          </nav>
          <div className="mt-auto flex flex-col gap-2.5 pt-4">
            <CodeCard />
            <HelpCard />
          </div>
        </div>
      </aside>
      <div className="pp-mn">
        {/* A page whose file is still coming keeps the menu and the top bar on screen. */}
        <Suspense fallback={<PageOnItsWay />}><Outlet /></Suspense>
        <nav className="pp-btm" aria-label={t('dash.aria')}>
          {nav.phone.map(({ to, icon: Icon, label, badge }) => (
            <NavLink key={to} to={to} end={to === PARTNERS_APP_PATH} data-pt={`nav-${label}`}>
              <span className="relative"><Icon size={20} strokeWidth={1.7} aria-hidden />{badge ? <span className="pp-bdg dot" aria-label={String(badge)}>{badge}</span> : null}</span>
              {t(`dash.${label}`)}
            </NavLink>
          ))}
        </nav>
      </div>
      <PartnerTour />
    </div>
  )
}

/** The code at the bottom of the sidebar, as a small dark pass. */
function CodeCard() {
  const { t } = useTranslation('hub')
  const { shell } = usePartner()
  const { copy, share } = usePartnerShare(shell.code, shell.discount)
  const off = shell.suspended
  return (
    <div data-pt="code" className={cn('pp-pass', off && 'off')}>
      <img src={mark} alt="" className="brightness-0 invert" />
      <div className="lb"><span>{t(off ? 'dash.codeOff' : 'yourCode')}</span></div>
      <div className="code"><bdi dir="ltr">{shell.code}</bdi></div>
      <div className="ds">{off ? t('dash.codeOffText') : t('dash.passText')}</div>
      {off ? null : (
        <>
          <div className="cut" aria-hidden><i /></div>
          <div className="acts">
            <button type="button" className="a1" onClick={() => void share()}><Share2 size={15} strokeWidth={1.9} aria-hidden />{t('dash.shareIt')}</button>
            <button type="button" className="a2" onClick={() => void copy()}><Copy size={15} strokeWidth={1.9} aria-hidden />{t('dash.copy')}</button>
          </div>
        </>
      )}
    </div>
  )
}

/** Bottom of the sidebar: one tap to the team. */
function HelpCard() {
  const { t } = useTranslation('hub')
  return (
    <div className="flex items-center gap-2.5 rounded-[var(--pp-r2)] p-2.5">
      <span className="pp-ib"><MessageCircle size={17} strokeWidth={1.8} aria-hidden /></span>
      <div className="min-w-0 flex-1 leading-tight">
        <b className="block text-[13px] font-semibold">{t('dash.needHelp')}</b>
        <WhatsAppLink className="text-xs font-semibold">{t('help.whatsappShort')}</WhatsAppLink>
      </div>
    </div>
  )
}

/** The first letter of the name, for the round avatar. */
function firstLetter(name: string) {
  return (name.trim()[0] ?? '').toUpperCase()
}

/** Where a back link goes, in words: the section it returns to. */
const SECTIONS: [string, string][] = [
  [PARTNERS_NOTIFICATIONS_PATH, 'dash.notifications'],
  [PARTNERS_MESSAGES_PATH, 'dash.messages'],
  [PARTNERS_CAMPAIGNS_PATH, 'dash.campaigns'],
  [PARTNERS_CHALLENGES_PATH, 'dash.challenges'],
  [PARTNERS_DELIVERIES_PATH, 'dash.deliveries'],
  [PARTNERS_PRODUCTS_PATH, 'dash.products'],
  [PARTNERS_MONEY_PATH, 'dash.money'],
  [PARTNERS_LEVELS_PATH, 'dash.levels'],
  [PARTNERS_KNOWLEDGE_PATH, 'dash.knowledge'],
  [PARTNERS_ACCOUNT_PATH, 'dash.account'],
]

function PageOnItsWay() {
  const { t } = useTranslation('hub')
  const { pathname } = useLocation()
  const { shell } = usePartner()
  const section = SECTIONS.find(([path]) => pathname === path)?.[1]
  const title = pathname === PARTNERS_APP_PATH ? t('dash.hello', { name: firstName(shell.name) }) : section ? t(section) : ''
  return (
    <DashPage title={title}>
      <Skeleton className="h-36" />
      <Skeleton className="h-64" />
    </DashPage>
  )
}

/** A small detail under a page title: an icon or a product picture, then a short text (cut with … when long). */
export function MetaChip({ icon: Icon, img, children }: { icon?: LucideIcon; img?: string | null; children: ReactNode }) {
  return (
    <span className="pp-chip">
      {img ? <img src={img} alt="" /> : Icon ? <Icon size={14} strokeWidth={1.9} aria-hidden /> : null}
      <span dir="auto">{children}</span>
    </span>
  )
}

/** One dashboard page: the slim top bar (back, logo on phones, tools), then the page title and its content. */
export function DashPage({ title, sub, meta, back, crumb, act, how, children }: { title: string; sub?: string; meta?: ReactNode; back?: string; crumb?: string; act?: ReactNode; /** The guide its «؟» opens. */ how?: HowTopic; children: ReactNode }) {
  const { t } = useTranslation('hub')
  const section = back ? SECTIONS.find(([path]) => back.split('?')[0].startsWith(path))?.[1] : undefined
  const backLabel = crumb ?? (section ? t(section) : t('dash.back'))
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

  return (
    <>
      <header ref={barRef} className="pp-tp">
        <div className="pp-tp-s">
          {back ? (
            <Link to={back} className="pp-crumb" aria-label={`${t('dash.back')}: ${backLabel}`}>
              <span className="pp-crumb-i"><ArrowRight size={17} strokeWidth={1.9} aria-hidden className="ltr:-scale-x-100" /></span>
              <span className="pp-crumb-t max-lg:hidden">{backLabel}</span>
            </Link>
          ) : null}
          {back ? <span className="pp-crumb-now max-lg:hidden" aria-hidden><span className="sep">/</span><span className="cur">{title}</span></span> : null}
        </div>
        <div className="pp-tp-logo lg:hidden"><PartnersLogo to={HOME_PATH} size="sm" /></div>
        <div className="pp-tbar">
          <div className="pp-tools">
          <ThemeButton className="max-lg:hidden" />
          <Link to={HOME_PATH} className="pp-ib max-lg:hidden" title={t('dash.store')} aria-label={t('dash.store')}><Store size={18} strokeWidth={1.7} aria-hidden /></Link>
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
          <span className="pp-tsep max-lg:hidden" aria-hidden />
          </div>
          <button
            type="button"
            className="pp-me"
            aria-expanded={open === 'menu'}
            aria-label={t('dash.account')}
            onClick={() => setOpen(open === 'menu' ? '' : 'menu')}
          >
            <span className="pp-av" aria-hidden>{firstLetter(shell.name)}</span>
            <ChevronDown size={15} strokeWidth={2} aria-hidden className="hidden lg:block" />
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
        <div className="pp-head">
          <div className="pp-head-t">
            {title ? <div className="ph-line"><h1>{title}</h1><PageHint topic={how} title={title} /></div> : <span className="pp-skl" style={{ width: 220, height: 26 }} />}
            {meta ? <div className="pp-meta">{meta}</div> : sub ? <p className="pp-head-s">{sub}</p> : null}
          </div>
          {act ? <div className="pp-head-a">{act}</div> : null}
        </div>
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
  const { theme, toggleTheme } = useTheme()
  const ar = i18n.language.startsWith('ar')
  const tierName = shell.tier ? (ar ? shell.tier.nameAr : shell.tier.nameEn) : ''
  async function leave() {
    // Signed out on this device whatever the API answers.
    await logout().catch(() => {})
    navigate(HOME_PATH, { replace: true })
  }
  const go = (to: string, Icon: LucideIcon, label: string) => (
    <Link to={to} className="pp-row pp-plain"><Icon size={17} strokeWidth={1.8} aria-hidden className="pp-m" />{label}</Link>
  )
  return (
    <section className="pp-pop menu" aria-label={t('dash.account')}>
      <div className="flex items-center gap-3 px-4 pt-4 pb-3.5">
        <span className="pp-av !size-11 !text-base" aria-hidden>{firstLetter(shell.name)}</span>
        <div className="min-w-0 flex-1 leading-snug">
          <b className="block truncate font-semibold">{shell.name}</b>
          <span className="pp-m block truncate text-[13px]"><bdi dir="ltr">{shell.email}</bdi></span>
        </div>
      </div>
      {shell.suspended ? null : (
        <Link to={PARTNERS_LEVELS_PATH} className="pp-plain mx-2 mb-2 flex items-center gap-2.5 rounded-[var(--pp-r2)] bg-[var(--pp-tint)] px-3 py-2.5 no-underline hover:bg-[var(--pp-soft)]">
          {shell.tier ? <TierIcon tierKey={shell.tier.key} size={32} /> : null}
          <span className="min-w-0 flex-1 leading-snug">
            <b className="block text-[14px] font-semibold">{tierName || t('dash.levels')}</b>
            <span className="pp-m text-[13px]">{t('dash.rate', { rate: shell.rate })}</span>
          </span>
          <span className="text-[13px] font-semibold text-[var(--pp-link)]">{t('dash.seeLevels')}</span>
        </Link>
      )}
      <div className="pp-mgrp">
        <Link to={PARTNERS_MESSAGES_PATH} className="pp-row pp-plain"><Mail size={17} strokeWidth={1.8} aria-hidden className="pp-m" />{t('dash.messages')}{shell.unreadMessages ? <span className="pp-bdg ms-auto" aria-label={String(shell.unreadMessages)}>{shell.unreadMessages}</span> : null}</Link>
        {go(PARTNERS_ACCOUNT_PATH, UserRound, t('dash.partnerAccount'))}
        {go(PARTNERS_MONEY_PATH, Wallet, t('dash.money'))}
        {go(MY_ACCOUNT_PATH, CircleUserRound, t('dash.storeAccount'))}
        {go(HOME_PATH, Store, t('dash.backToStore'))}
      </div>
      <div className="pp-mgrp">
        <div className="pp-mtog">
          <span><Languages size={17} strokeWidth={1.8} aria-hidden className="pp-m" />{t('dash.language')}</span>
          <span className="pp-msw" role="group" aria-label={t('dash.language')}>
            <button type="button" lang="ar" aria-pressed={ar} onClick={() => void i18n.changeLanguage('ar')}>عربي</button>
            <button type="button" lang="en" aria-pressed={!ar} onClick={() => void i18n.changeLanguage('en')}>EN</button>
          </span>
        </div>
        <div className="pp-mtog">
          <span>{theme === 'dark' ? <Moon size={17} strokeWidth={1.8} aria-hidden className="pp-m" /> : <Sun size={17} strokeWidth={1.8} aria-hidden className="pp-m" />}{t('dash.theme')}</span>
          <span className="pp-msw" role="group" aria-label={t('dash.theme')}>
            <button type="button" aria-pressed={theme !== 'dark'} aria-label={t('dash.themeLight')} title={t('dash.themeLight')} onClick={() => { if (theme === 'dark') toggleTheme() }}><Sun size={15} strokeWidth={1.9} aria-hidden /></button>
            <button type="button" aria-pressed={theme === 'dark'} aria-label={t('dash.themeDark')} title={t('dash.themeDark')} onClick={() => { if (theme !== 'dark') toggleTheme() }}><Moon size={15} strokeWidth={1.9} aria-hidden /></button>
          </span>
        </div>
      </div>
      <div className="pp-mgrp">
        <button type="button" className="pp-row !text-[var(--pp-no)]" onClick={() => void leave()}>
          <LogOut size={17} strokeWidth={1.8} aria-hidden className="rtl:-scale-x-100" />{t('dash.logout')}
        </button>
      </div>
    </section>
  )
}
