// Frame of the partner dashboard: sidebar with the code, top bar with notifications and the account menu.
import { ArrowRight, Ban, Bell, BookOpen, ChevronDown, Clapperboard, Copy, Gift, House, Layers, Megaphone, Mail, MessageCircle, Package, PanelRightClose, PanelRightOpen, Share2, Store, Trophy, UserRound, Wallet, type LucideIcon } from 'lucide-react'
import { Suspense, useEffect, useRef, useState, type FocusEvent, type MouseEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { getPartnerShell } from '../../api/partnerHub'
import {
  HOME_PATH, PARTNERS_ACCOUNT_PATH, PARTNERS_APP_PATH, PARTNERS_CAMPAIGNS_PATH, PARTNERS_CHALLENGES_PATH,
  PARTNERS_DELIVERIES_PATH, PARTNERS_KNOWLEDGE_PATH, PARTNERS_LEVELS_PATH, PARTNERS_MESSAGES_PATH, PARTNERS_MONEY_PATH, PARTNERS_NOTIFICATIONS_PATH, PARTNERS_POINTS_PATH, PARTNERS_PRODUCTS_PATH,
} from '../../config/routes'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { usePartnerNotices } from '../../hooks/usePartnerNotices'
import { usePartnerShare } from '../../hooks/usePartnerShare'
import { cn } from '../../lib/cn'
import { firstLetter } from '../../utils/partnerDash'
import { warmPartnerPages } from '../../routes/partnerPages'
import { AccountMenu } from './AccountMenu'
import { WhatsAppIcon } from './brandIcons'
import { NoticeRow } from './notices'
import { usePartner } from './partnerContext'
import type { HowTopic } from '../../types/partnerKnowledge'
import { PartnersLogo } from './PartnersLogo'
import { isSidebarSlim, saveSidebarSlim } from './sidebarSlim'
import { ThemeButton } from './ThemeButton'
import { SetupCard } from './setup/SetupCard'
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
  const points: NavItem = { to: PARTNERS_POINTS_PATH, icon: Gift, label: 'points' }
  const levels: NavItem[] = tabs.levels && !suspended ? [{ to: PARTNERS_LEVELS_PATH, icon: Layers, label: 'levels' }] : []
  const messages: NavItem = { to: PARTNERS_MESSAGES_PATH, icon: Mail, label: 'messages', badge: shell.unreadMessages }
  const account: NavItem = { to: PARTNERS_ACCOUNT_PATH, icon: UserRound, label: 'account' }
  return { work, side: [messages, money, points, ...levels, account], phone: [home, ...work.filter((x) => x.to !== PARTNERS_KNOWLEDGE_PATH).slice(0, 2), money, account], home }
}

const SHELL_REFRESH_MS = 20_000
const SHELL_POLL_MS = 60_000

export function DashShell() {
  const { t } = useTranslation('hub')
  const { update } = usePartner()
  const { pathname } = useLocation()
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
          update({ unread: response.data.unread ?? 0, unreadMessages: response.data.unreadMessages ?? 0, importantMessage: response.data.importantMessage ?? null, ...(response.data.counts ? { counts: response.data.counts } : {}), social: response.data.social, hasPayout: response.data.hasPayout })
        })
        .catch(() => {})
    }, 1500)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [pathname, update])

  // A page left open still hears about a new message or sale: once a minute while it is on screen, and on coming back to it.
  useEffect(() => {
    let active = true
    let last = Date.now()
    const read = () => {
      if (document.hidden || Date.now() - last < SHELL_REFRESH_MS) return
      last = Date.now()
      getPartnerShell()
        .then((response) => {
          if (active && response.data) update({ unread: response.data.unread ?? 0, unreadMessages: response.data.unreadMessages ?? 0, importantMessage: response.data.importantMessage ?? null })
        })
        .catch(() => {})
    }
    const timer = window.setInterval(read, SHELL_POLL_MS)
    document.addEventListener('visibilitychange', read)
    return () => {
      active = false
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', read)
    }
  }, [update])

  // The other pages' files come while the partner reads this one, so moving to them is immediate.
  useEffect(() => warmPartnerPages(), [])

  const [slim, setSlim] = useState(isSidebarSlim)
  const [tip, setTip] = useState<{ text: string; top: number } | null>(null)
  function toggle() {
    setTip(null)
    setSlim(!slim)
    saveSidebarSlim(!slim)
  }
  /** Icons only: the name of the one under the pointer (or the keyboard) shows beside it. */
  function point(event: MouseEvent | FocusEvent) {
    const item = slim ? (event.target as Element).closest<HTMLElement>('[data-tip]') : null
    const box = item?.getBoundingClientRect()
    setTip(item && box ? { text: item.dataset.tip ?? '', top: box.top + box.height / 2 } : null)
  }

  const link = ({ to, icon: Icon, label, badge }: NavItem) => (
    <NavLink key={to} to={to} end={to === PARTNERS_APP_PATH} data-pt={`nav-${label}`} data-tip={t(`dash.${label}`)} className="pp-nv"><span className="pp-nv-i"><Icon size={20} strokeWidth={1.8} aria-hidden /></span><span className="pp-nv-l">{t(`dash.${label}`)}</span>{badge ? <span className="pp-bdg" aria-label={String(badge)}>{badge}</span> : null}</NavLink>
  )
  return (
    <div className="pp pp-ds">
      <aside className={cn('pp-sb', slim && 'slim')} onMouseOver={point} onMouseLeave={() => setTip(null)} onFocus={point} onBlur={() => setTip(null)}>
        <div className="pp-sbi" onScroll={() => setTip(null)}>
          <div className="pp-sb-top">
            {slim ? null : <PartnersLogo to={HOME_PATH} />}
            <button type="button" className="pp-sb-t" aria-expanded={!slim} aria-label={t(slim ? 'dash.openMenu' : 'dash.closeMenu')} data-tip={t('dash.openMenu')} onClick={toggle}>
              {slim ? <PanelRightOpen size={19} strokeWidth={1.8} aria-hidden className="ltr:-scale-x-100" /> : <PanelRightClose size={19} strokeWidth={1.8} aria-hidden className="ltr:-scale-x-100" />}
            </button>
          </div>
          <nav aria-label={t('dash.aria')} className="flex flex-col gap-1">
            {link(nav.home)}
            {nav.work.length ? <div className="pp-nvh"><span>{t('dash.workHeading')}</span></div> : null}
            {nav.work.map(link)}
            <div className="pp-nvh"><span>{t('dash.accountHeading')}</span></div>
            {nav.side.map(link)}
          </nav>
          <div className="mt-auto flex flex-col gap-2 pt-4">
            <CodeTicket slim={slim} />
            <WhatsAppLink className="pp-sb-wa" tip={t('help.whatsappShort')}>
              <span className="ic"><WhatsAppIcon size={18} /></span>
              <span className="tx"><small>{t('dash.needHelp')}</small><b>{t('help.whatsappShort')}</b></span>
            </WhatsAppLink>
          </div>
        </div>
        {slim && tip ? <span role="tooltip" className="pp-tip" style={{ top: tip.top }}>{tip.text}</span> : null}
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

/** The code in the sidebar as a small paper ticket; when the menu is folded, one icon that copies it. */
function CodeTicket({ slim }: { slim: boolean }) {
  const { t } = useTranslation('hub')
  const { shell } = usePartner()
  const { copy, share } = usePartnerShare()
  if (shell.suspended) return null
  if (!slim) return (
    <div className="pp-tkt">
      <div className="top">
        <span className="lb">{t('yourCode')}</span>
        <b dir="ltr">{shell.code}</b>
      </div>
      <div className="acts">
        <button type="button" onClick={() => void copy()}><Copy size={15} strokeWidth={1.9} aria-hidden />{t('dash.copy')}</button>
        <button type="button" onClick={share}><Share2 size={15} strokeWidth={1.9} aria-hidden />{t('dash.shareIt')}</button>
      </div>
    </div>
  )
  return (
    <button type="button" className="pp-sb-b code" data-tip={t('dash.copyCode', { code: shell.code })} aria-label={t('dash.copyCode', { code: shell.code })} onClick={() => void copy()}>
      <Copy size={18} strokeWidth={1.8} aria-hidden /><span dir="ltr">{shell.code}</span>
    </button>
  )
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
  [PARTNERS_POINTS_PATH, 'dash.points'],
  [PARTNERS_LEVELS_PATH, 'dash.levels'],
  [PARTNERS_KNOWLEDGE_PATH, 'dash.knowledge'],
  [PARTNERS_ACCOUNT_PATH, 'dash.account'],
]

function PageOnItsWay() {
  const { t } = useTranslation('hub')
  const { pathname } = useLocation()
  const section = SECTIONS.find(([path]) => pathname === path)?.[1]
  const title = pathname === PARTNERS_APP_PATH ? t('dash.home') : section ? t(section) : ''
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

/**
 * One dashboard page: the top bar (back, logo on phones, tools), the page title with one line about it, and its content.
 * On a wide screen a main page has its title in the bar itself; a page inside another one keeps the way back there.
 */
export function DashPage({ title, sub, meta, back, crumb, act, how, gated, children }: { title: string; sub?: string; meta?: ReactNode; back?: string; crumb?: string; act?: ReactNode; /** The guide its «؟» opens. */ how?: HowTopic; /** The page itself asks for the accounts, so the card on top does not. */ gated?: boolean; children: ReactNode }) {
  const { t } = useTranslation('hub')
  const section = back ? SECTIONS.find(([path]) => back.split('?')[0].startsWith(path))?.[1] : undefined
  const backLabel = crumb ?? (section ? t(section) : t('dash.back'))
  const { shell } = usePartner()
  const { pathname } = useLocation()
  const [open, setOpen] = useState<'' | 'bell' | 'menu'>('')
  const [openedOn, setOpenedOn] = useState(pathname)
  const barRef = useRef<HTMLElement>(null)
  const wide = useMediaQuery('(min-width: 1024px)')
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

  const head = (
    <div className="pp-head">
      <div className="pp-head-t">
        {title ? <div className="ph-line"><h1>{title}</h1><PageHint topic={how} title={title} /></div> : <span className="pp-skl" style={{ width: 220, height: 26 }} />}
        {meta ? <div className="pp-meta">{meta}</div> : sub ? <p className="pp-head-s">{sub}</p> : null}
      </div>
      {act ? <div className="pp-head-a">{act}</div> : null}
    </div>
  )
  const inBar = wide && !back
  return (
    <>
      <header ref={barRef} className="pp-tp">
        <div className="pp-tp-s">
          {inBar ? head : null}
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
          <Link to={HOME_PATH} className="pp-ib pp-plain max-lg:hidden" title={t('dash.store')} aria-label={t('dash.store')}><Store size={18} strokeWidth={1.7} aria-hidden /></Link>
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
        {inBar ? null : head}
        {gated ? null : <SetupCard />}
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
