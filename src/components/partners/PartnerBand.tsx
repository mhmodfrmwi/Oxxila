import { Gift, PackageOpen, Percent, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { PARTNERS_APPLY_PATH, PARTNERS_PATH } from '../../config/routes'
import { usePartnerProgram } from '../../hooks/usePartnerProgram'
import { discountLabel } from '../../utils/partnerHub'
import { PartnersLogo } from './PartnersLogo'
import { PLink, Ticket } from './ui'

const PERKS: { id: 'commission' | 'products' | 'challenges'; icon: LucideIcon; tone: string }[] = [
  { id: 'commission', icon: Percent, tone: 't-ok' },
  { id: 'products', icon: PackageOpen, tone: 't-v' },
  { id: 'challenges', icon: Gift, tone: 't-wa' },
]

/** "Become a partner" on the store home page. Shown only while applications are open. No rate here: it is set per partner. */
export function PartnerBand() {
  const { t } = useTranslation('hub')
  const { program } = usePartnerProgram()
  if (!program?.applicationsOpen) return null

  return (
    <section className="pp px-[var(--page-gutter)] py-10 lg:py-16" aria-label={t('program.name')}>
      <div className="pp-band">
        <div className="flex flex-col items-start justify-center gap-4 px-6 pt-8 pb-2 lg:px-14 lg:py-12">
          <PartnersLogo className="mb-1" />
          <h2 className="text-[32px] leading-[1.25] font-semibold lg:text-[clamp(36px,3.4vw,50px)]">
            {t('band.title1')}
            <br />
            <span className="text-[var(--pp-link)]">{t('band.title2')}</span>
          </h2>
          <p className="max-w-[460px] text-base text-[var(--pp-body)] lg:text-[17.5px]">{t('band.text')}</p>
          <ul className="flex flex-wrap gap-2">
            {PERKS.map(({ id, icon: Icon, tone }) => (
              <li key={id} className={`${tone} flex items-center gap-2 rounded-full bg-[var(--pp-card)] py-1.5 ps-1.5 pe-3.5 text-[14px] font-semibold`}>
                <span className="pp-ti !size-7 !rounded-full"><Icon size={15} strokeWidth={2} aria-hidden /></span>{t(`band.perks.${id}`)}
              </li>
            ))}
          </ul>
          <div className="mt-1.5 flex flex-wrap gap-2.5">
            <PLink to={PARTNERS_APPLY_PATH}>{t('band.apply')}</PLink>
            <PLink to={PARTNERS_PATH} kind="w">{t('band.how')}</PLink>
          </div>
        </div>
        <div className="pp-band-photo">
          <img src="/images/partners/drop.webp" alt="" loading="lazy" />
          <div className="pp-band-ticket">
            <Ticket code={`NADA${program.discount.value}`} size="s">
              <span>{t('band.off', { discount: discountLabel(t, program.discount) })}</span>
              <span className="pp-okc pp-strong">{t('band.cut')}</span>
            </Ticket>
          </div>
        </div>
      </div>
    </section>
  )
}
