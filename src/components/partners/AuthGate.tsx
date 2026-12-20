import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { HOME_PATH, PARTNERS_PATH } from '../../config/routes'
import { BrandPanel } from './BrandPanel'
import { LanguageButton } from './LanguageButton'
import { PartnersLogo } from './PartnersLogo'
import { ThemeButton } from './ThemeButton'
import { Ticket, WhatsAppLink } from './ui'

/** Login and password pages: the form in a card on one side, the product photo with example cards on the other. */
export function AuthGate({ code = 'SARA10', ticket, title, lead, children }: {
  /** Code on the sample ticket (desktop). */
  code?: string
  ticket?: ReactNode
  title: string
  lead: ReactNode
  children: ReactNode
}) {
  const { t } = useTranslation('hub')
  return (
    <div className="pp pp-page pp-auth">
      <aside>
        <BrandPanel className="hidden lg:flex" ticket={<Ticket code={code} size="s">{ticket ?? <span>{t('login.ticket')}</span>}</Ticket>} />
        <BrandPanel compact className="lg:hidden" />
      </aside>
      <main>
        <div className="pp-auth-bar">
          <span className="max-lg:hidden"><PartnersLogo to={HOME_PATH} /></span>
          <span className="flex items-center gap-2.5 max-lg:w-full max-lg:justify-between"><LanguageButton className="pp-s" /><ThemeButton /></span>
        </div>
        <div className="pp-gate">
          <h1>{title}</h1>
          <p className="pp-m mb-5">{lead}</p>
          {children}
        </div>
        <div className="pp-m pp-s flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
          <WhatsAppLink>{t('help.whatsapp')}</WhatsAppLink>
          <Link to={PARTNERS_PATH}>{t('program.name')}</Link>
        </div>
      </main>
    </div>
  )
}
