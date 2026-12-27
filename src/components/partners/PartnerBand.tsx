import { Gift, PackageOpen, Percent, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { PARTNERS_APPLY_PATH, PARTNERS_PATH } from '../../config/routes'
import { usePartnerProgram } from '../../hooks/usePartnerProgram'
import type { PartnerBannerKey, PartnerProgram } from '../../types/partnerHub'
import { bannerText } from '../../utils/partnerBanners'
import { ExampleTicket } from './ExampleTicket'
import { PartnersLogo } from './PartnersLogo'
import { PLink } from './ui'

const PERKS: { id: PartnerBannerKey['home']; icon: LucideIcon }[] = [
  { id: 'perkCommission', icon: Percent },
  { id: 'perkProducts', icon: PackageOpen },
  { id: 'perkChallenges', icon: Gift },
]

/** "Become a partner" on the store home page. Shown while applications are open and the dashboard has it on. */
export function PartnerBand() {
  const { program } = usePartnerProgram()
  if (!program?.applicationsOpen || program.banners?.home.enabled === false) return null
  return <PartnerBandView program={program} />
}

/** The band itself; the dashboard preview draws it with unsaved texts. */
export function PartnerBandView({ program }: { program: PartnerProgram }) {
  const { t, i18n } = useTranslation('hub')
  const text = (key: PartnerBannerKey['home']) => bannerText(program, 'home', key, t, i18n.language)

  return (
    <section className="pp px-[var(--page-gutter)] py-10 lg:py-16" aria-label={t('program.name')}>
      <div className="pp-band">
        <div className="flex flex-col items-start justify-center gap-4 px-6 pt-8 pb-2 lg:px-14 lg:py-12">
          <PartnersLogo size="lg" className="mb-1" />
          <h2 className="text-[32px] leading-[1.25] font-semibold lg:text-[clamp(36px,3.4vw,50px)]">
            {text('title1')}
            <br />
            <span className="text-[var(--pp-link)]">{text('title2')}</span>
          </h2>
          <p className="max-w-[460px] text-base text-[var(--pp-body)] lg:text-[17.5px]">{text('text')}</p>
          <ul className="flex flex-wrap gap-2">
            {PERKS.map(({ id, icon: Icon }) => (
              <li key={id} className={`flex items-center gap-2 rounded-full bg-[var(--pp-card)] py-1.5 ps-1.5 pe-3.5 text-[14px] font-semibold`}>
                <span className="pp-ti !size-7 !rounded-full"><Icon size={15} strokeWidth={2} aria-hidden /></span>{text(id)}
              </li>
            ))}
          </ul>
          <div className="mt-1.5 flex flex-wrap gap-2.5">
            <PLink to={PARTNERS_APPLY_PATH}>{text('apply')}</PLink>
            <PLink to={PARTNERS_PATH} kind="w">{text('how')}</PLink>
          </div>
        </div>
        <div className="pp-band-photo">
          <img src={program.banners?.home.image || '/images/partners/drop.webp'} alt="" loading="lazy" />
          {program.banners?.home.showCode !== false ? (
            <div className="pp-band-ticket"><ExampleTicket program={program} phrase={text('code')} /></div>
          ) : null}
        </div>
      </div>
    </section>
  )
}
