import { ArrowUpLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { PARTNERS_APP_PATH, PARTNERS_APPLY_PATH } from '../../config/routes'
import type { PartnerBannerKey, PartnerProgram } from '../../types/partnerHub'
import { bannerText } from '../../utils/partnerBanners'
import { ExampleTicket } from './ExampleTicket'
import { Photo, PLink } from './ui'

/** The top of /partners. Until the programme has loaded it holds its place, so no other text flashes first. */
export function ProgramHero({ program, failed = false, isPartner = false }: { program: PartnerProgram | null; failed?: boolean; isPartner?: boolean }) {
  const { t, i18n } = useTranslation('hub')
  const text = (key: Exclude<PartnerBannerKey['page'], 'code'>) =>
    program ? bannerText(program, 'page', key, t, i18n.language) : t(`program.${key}`)
  const closed = program ? !program.applicationsOpen : false
  const canApply = !closed && !isPartner
  const waiting = !program && !failed

  return (
    <section className="pp-wrap flex flex-col gap-7 pt-3 pb-10 lg:flex-row lg:items-center lg:gap-[72px] lg:pt-8 lg:pb-[90px]">
      <div className="flex flex-col items-start gap-5 lg:flex-1">
        <h1 className={`text-[37px] leading-[1.25] font-medium lg:text-[clamp(40px,3.5vw,56px)] ${waiting ? 'opacity-0' : ''}`}>
          {text('title1')}
          <br />
          {text('title2')}
        </h1>
        <p className={`pp-m max-w-[470px] text-[16.5px] lg:text-[19px] ${waiting ? 'opacity-0' : ''}`}>{text('lead')}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-3">
          {isPartner ? (
            <PLink to={PARTNERS_APP_PATH} size="lg">{t('program.openDashboard')}</PLink>
          ) : (
            <>
              {canApply ? (
                <PLink to={PARTNERS_APPLY_PATH} size="lg">{t('band.apply')}</PLink>
              ) : (
                <p className="pp-strong basis-full">{t('program.closed')}</p>
              )}
              <Link to={PARTNERS_APP_PATH} className="pp-strong">{t('program.haveAccount')}</Link>
            </>
          )}
        </div>
      </div>
      <div className="relative h-[380px] lg:h-[560px] lg:flex-1">
        <Photo name="serum" src={program?.banners?.page.image} alt={t('program.photoAlt')} className="!absolute inset-0 !rounded-[var(--pp-r3,20px)] lg:!rounded-[var(--pp-r3,20px)]">
          {canApply ? (
            <span className="pp-notch">
              <Link to={PARTNERS_APPLY_PATH} className="pp-fab pp-plain" aria-label={t('band.apply')}>
                <ArrowUpLeft size={24} aria-hidden />
              </Link>
            </span>
          ) : null}
        </Photo>
        {program && program.banners?.page.showCode !== false ? (
          <div className="absolute start-3.5 bottom-[22px] w-[230px] lg:-start-10 lg:bottom-[54px] lg:w-[290px]">
            <ExampleTicket program={program} phrase={bannerText(program, 'page', 'code', t, i18n.language)} />
          </div>
        ) : null}
      </div>
    </section>
  )
}
