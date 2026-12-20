import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { HOME_PATH, PARTNERS_PATH } from '../../config/routes'
import { Logo } from '../ui/Logo'
import { LanguageButton } from './LanguageButton'
import { BrandPanel } from './BrandPanel'
import { Ticket, WhatsAppLink } from './ui'

/** Login and password pages: the form on one side, the brand panel with a sample ticket on the other. */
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
    <div className="pp pp-page flex flex-col max-lg:!bg-white lg:flex-row-reverse lg:gap-[22px] lg:p-[22px]">
      <aside className="relative lg:flex lg:flex-[1.05]">
        <BrandPanel
          className="hidden lg:flex lg:flex-1"
          ticket={<Ticket code={code} size="s">{ticket ?? <span>{t('login.ticket')}</span>}</Ticket>}
        />
        <div className="lg:hidden">
          <BrandPanel compact />
        </div>
        <span className="absolute end-[18px] top-[22px] flex rounded-full bg-white/95 px-4 py-2 lg:hidden"><Logo linkTo={HOME_PATH} /></span>
      </aside>
      <main className="relative z-10 -mt-10 flex flex-1 flex-col gap-8 rounded-t-[38px] bg-white px-[22px] pt-9 pb-8 lg:m-0 lg:justify-between lg:rounded-none lg:bg-transparent lg:px-[clamp(20px,5vw,84px)] lg:py-8">
        <div className="hidden lg:block"><Logo linkTo={HOME_PATH} size="header" /></div>
        <div className="pp-gate w-full lg:max-w-[460px]">
          <h1 className="pp-h1">{title}</h1>
          <p className="pp-m mb-6 text-[16.5px] lg:mb-8">{lead}</p>
          {children}
        </div>
        <div className="pp-m pp-s mt-auto flex flex-wrap items-center justify-between gap-3 lg:mt-0">
          <WhatsAppLink>{t('help.whatsapp')}</WhatsAppLink>
          <Link to={PARTNERS_PATH}>{t('program.name')}</Link>
          <LanguageButton />
        </div>
      </main>
    </div>
  )
}
