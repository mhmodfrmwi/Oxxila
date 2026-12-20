// The first visit to the partner dashboard.
import { AtSign, Send, Ticket as TicketIcon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { finishPartnerWelcome } from '../../api/partnerHub'
import { usePartner } from '../../components/partners/partnerContext'
import { IconRow, PButton, Ticked, Ticket } from '../../components/partners/ui'
import { Logo } from '../../components/ui/Logo'
import { HOME_PATH } from '../../config/routes'
import { usePartnerShare } from '../../hooks/usePartnerShare'
import { discountLabel, firstName } from '../../utils/partnerHub'

/** Shown once, the first time a partner opens the dashboard. */
export function PartnerWelcomePage() {
  const { t } = useTranslation('hub')
  const { shell, update } = usePartner()
  const { share } = usePartnerShare(shell.code, shell.discount)
  const [busy, setBusy] = useState(false)
  const social = [shell.social.instagram, shell.social.facebook].filter(Boolean)

  async function enter() {
    setBusy(true)
    // If saving fails they still get in, and see this page once more next time.
    await finishPartnerWelcome().catch(() => {})
    update({ isNew: false })
  }

  return (
    <main className="pp pp-page px-3.5 pt-6 pb-8 lg:px-10 lg:pt-9 lg:pb-12">
      <div className="mx-auto max-w-[1060px]">
        <Logo linkTo={HOME_PATH} size="header" />
        <div className="mx-1.5 mt-6 mb-5 lg:mx-0 lg:mt-11 lg:mb-7">
          <h1 className="pp-h1">{t('welcome.title', { name: firstName(shell.name) })}</h1>
          <p className="pp-m text-[16.5px]">{t('welcome.lead')}</p>
        </div>
        <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
          <section className="pp-card !px-[18px] !py-2 lg:!px-8 lg:!py-4">
            <ul className="pp-lines">
              <IconRow icon={TicketIcon} title={t('welcome.code')} text={t('welcome.codeText')}>
                <span className="pp-tag ok">{t('welcome.ok')}</span>
              </IconRow>
              <IconRow
                icon={AtSign}
                title={t('welcome.social')}
                text={social.length ? <bdi dir="ltr" className="[overflow-wrap:anywhere]">{social.join(' · ')}</bdi> : t('welcome.socialNone')}
              />
              <IconRow icon={Send} title={t('welcome.first')} text={t('welcome.firstText')}>
                <PButton kind="l" size="sm" onClick={() => void share()}>{t('welcome.share')}</PButton>
              </IconRow>
            </ul>
          </section>
          <section className="flex items-center rounded-[32px] bg-[linear-gradient(250deg,#e4dcff,#cdbdf8)] px-5 py-6 lg:p-[30px]">
            <Ticket code={shell.code} className="w-full">
              <span>{t('accepted.offForBuyer', { discount: discountLabel(t, shell.discount) })}</span>
            </Ticket>
          </section>
        </div>
        <section className="pp-card mt-5">
          <h2 className="pp-h3 mb-3">{t('welcome.howTitle')}</h2>
          <div className="flex flex-wrap gap-x-10 gap-y-3">
            <Ticked>{t('welcome.how1', { rate: shell.rate })}</Ticked>
            <Ticked>{t('welcome.how2')}</Ticked>
            <Ticked>{t('welcome.how3', { min: shell.minWithdrawal.toLocaleString('en-US') })}</Ticked>
          </div>
        </section>
        <PButton size="lg" className="mt-6 max-sm:w-full" loading={busy} onClick={() => void enter()}>{t('welcome.enter')}</PButton>
      </div>
    </main>
  )
}
