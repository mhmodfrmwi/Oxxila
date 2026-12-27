import { useTranslation } from 'react-i18next'
import type { PartnerProgram } from '../../types/partnerHub'
import { discountLabel } from '../../utils/partnerHub'
import { Ticket } from './ui'

/** The code ticket on public pages. It holds a phrase, never a code: a partner's own code shows only in their account. */
export function ExampleTicket({ program, phrase }: { program: PartnerProgram; phrase: string }) {
  const { t } = useTranslation('hub')
  return (
    <Ticket phrase={phrase} label={t('program.name')} size="s">
      <span>{t('band.off', { discount: discountLabel(t, program.discount) })}</span>
      <span className="pp-okc pp-strong">{t('band.cut')}</span>
    </Ticket>
  )
}
