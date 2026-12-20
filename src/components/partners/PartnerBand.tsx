import { useTranslation } from 'react-i18next'
import { PARTNERS_APPLY_PATH, PARTNERS_PATH } from '../../config/routes'
import { usePartnerProgram } from '../../hooks/usePartnerProgram'
import { discountLabel } from '../../utils/partnerHub'
import { PLink, Ticket } from './ui'

/** "Become a partner" on the store home page. Shown only while applications are open. */
export function PartnerBand() {
  const { t } = useTranslation('hub')
  const { program } = usePartnerProgram()
  if (!program?.applicationsOpen) return null
  const rate = program.tiers[0]?.commissionRate ?? 0
  const discount = discountLabel(t, program.discount)

  return (
    <section className="pp px-[var(--page-gutter)] py-10 lg:py-16" aria-label={t('program.name')}>
      <div className="pp-band">
        <div className="flex flex-col items-start justify-center gap-4 px-6 pt-9 pb-2 lg:p-16">
          <h2 className="text-[31px] leading-[1.3] font-medium lg:text-[44px]">
            {t('band.title1')}
            <br />
            {t('band.title2')}
          </h2>
          <p className="max-w-[430px] text-base text-[#4d4778] lg:text-lg">{t('band.text', { discount, rate })}</p>
          <div className="mt-1 flex flex-wrap gap-2.5">
            <PLink to={PARTNERS_APPLY_PATH}>{t('band.apply')}</PLink>
            <PLink to={PARTNERS_PATH} kind="w">{t('band.how')}</PLink>
          </div>
        </div>
        <div className="pp-band-photo">
          <img src="/images/partners/drop.webp" alt="" loading="lazy" />
          <div className="pp-band-ticket">
            <Ticket code={`NADA${program.discount.value}`} size="s">
              <span>{t('band.off', { discount })}</span>
              <span className="pp-okc pp-strong">{t('band.cut', { rate })}</span>
            </Ticket>
          </div>
        </div>
      </div>
    </section>
  )
}
