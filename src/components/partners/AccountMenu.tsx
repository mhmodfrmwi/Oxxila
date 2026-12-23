// The menu behind the avatar: who you are and your level, then your pages, then the device's settings.
import { CircleUserRound, Gift, Languages, LogOut, Mail, Moon, Store, Sun, UserRound, Wallet, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { switchLanguage } from '../../i18n'
import { Link, useNavigate } from 'react-router-dom'
import { HOME_PATH, MY_ACCOUNT_PATH, PARTNERS_ACCOUNT_PATH, PARTNERS_LEVELS_PATH, PARTNERS_MESSAGES_PATH, PARTNERS_MONEY_PATH, PARTNERS_POINTS_PATH } from '../../config/routes'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { firstLetter, tierName } from '../../utils/partnerDash'
import { TierIcon } from './dashParts'
import { usePartner } from './partnerContext'

export function AccountMenu() {
  const { t, i18n } = useTranslation('hub')
  const { logout } = useAuth()
  const navigate = useNavigate()
  const { shell } = usePartner()
  const { theme, toggleTheme } = useTheme()
  const ar = i18n.language.startsWith('ar')
  const dark = theme === 'dark'
  async function leave() {
    // Signed out on this device whatever the API answers.
    await logout().catch(() => {})
    navigate(HOME_PATH, { replace: true })
  }
  const row = (to: string, Icon: LucideIcon, label: string, badge?: number) => (
    <Link to={to} className="pp-row pp-plain">
      <Icon size={18} strokeWidth={1.8} aria-hidden />{label}
      {badge ? <span className="pp-bdg ms-auto" aria-label={String(badge)}>{badge}</span> : null}
    </Link>
  )
  return (
    <section className="pp-pop menu" aria-label={t('dash.account')}>
      <div className="pp-lilac pp-who">
        <div className="flex items-center gap-3">
          <span className="pp-av" aria-hidden>{firstLetter(shell.name)}</span>
          <div className="min-w-0 flex-1 leading-snug">
            <b className="block truncate text-[15.5px] font-semibold">{shell.name}</b>
            <span className="block truncate text-[13px] opacity-80"><bdi dir="ltr">{shell.email}</bdi></span>
          </div>
        </div>
        {shell.suspended ? null : (
          <Link to={shell.tabs.levels ? PARTNERS_LEVELS_PATH : PARTNERS_MONEY_PATH} className="pp-who-l pp-plain">
            {shell.tier ? <TierIcon tierKey={shell.tier.key} size={30} /> : null}
            <span className="flex-1 font-semibold">{shell.tier ? t('dash.partnerOf', { tier: tierName(shell.tier, i18n.language) }) : t('dash.partner')}</span>
            <span className="text-[13px]">{t('dash.rate', { rate: shell.rate })}</span>
          </Link>
        )}
      </div>
      <div className="pp-mgrp">
        {row(PARTNERS_ACCOUNT_PATH, UserRound, t('dash.partnerAccount'))}
        {row(PARTNERS_MONEY_PATH, Wallet, t('dash.money'))}
        {row(PARTNERS_POINTS_PATH, Gift, t('dash.points'))}
        {row(PARTNERS_MESSAGES_PATH, Mail, t('dash.messages'), shell.unreadMessages)}
      </div>
      <div className="pp-mgrp">
        {row(HOME_PATH, Store, t('dash.backToStore'))}
        {row(MY_ACCOUNT_PATH, CircleUserRound, t('dash.storeAccount'))}
      </div>
      <div className="pp-mgrp">
        <div className="pp-mtog">
          <span><Languages size={18} strokeWidth={1.8} aria-hidden />{t('dash.language')}</span>
          <span className="pp-msw" role="group" aria-label={t('dash.language')}>
            <button type="button" lang="ar" aria-pressed={ar} onClick={() => void switchLanguage('ar')}>عربي</button>
            <button type="button" lang="en" aria-pressed={!ar} onClick={() => void switchLanguage('en')}>EN</button>
          </span>
        </div>
        <div className="pp-mtog">
          <span>{dark ? <Moon size={18} strokeWidth={1.8} aria-hidden /> : <Sun size={18} strokeWidth={1.8} aria-hidden />}{t('dash.theme')}</span>
          <span className="pp-msw" role="group" aria-label={t('dash.theme')}>
            <button type="button" aria-pressed={!dark} onClick={() => { if (dark) toggleTheme() }}>{t('dash.themeLight')}</button>
            <button type="button" aria-pressed={dark} onClick={() => { if (!dark) toggleTheme() }}>{t('dash.themeDark')}</button>
          </span>
        </div>
      </div>
      <div className="pp-mgrp">
        <button type="button" className="pp-row out" onClick={() => void leave()}>
          <LogOut size={18} strokeWidth={1.8} aria-hidden className="rtl:-scale-x-100" />{t('dash.logout')}
        </button>
      </div>
    </section>
  )
}
