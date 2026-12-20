// What an applicant sees after applying: waiting, not accepted, accepted, paused, closed.
import { Check, Eye, Mail } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getPartnerShell } from '../../api/partnerHub'
import {
  HOME_PATH,
  LOGIN_PATH,
  PARTNERS_APP_PATH,
  PARTNERS_APPLY_PATH,
  PARTNERS_PATH,
  PARTNERS_ONBOARDING_PATH,
  REGISTER_PATH,
  SHOP_PATH,
} from '../../config/routes'
import { cn } from '../../lib/cn'
import type { PartnerHubState, PartnerShell } from '../../types/partnerHub'
import { discountLabel, firstName, formatDay } from '../../utils/partnerHub'
import { PhotoSplit } from './StorePage'
import { rememberReturnTo } from '../../utils/authReturnTo'
import { PLink, Ticket, WhatsAppLink } from './ui'

export function SentView({ name, sentAt, days }: {
  name?: string
  sentAt?: string
  days: number
}) {
  const { t, i18n } = useTranslation('hub')
  const [when] = useState(() => sentAt ?? new Date().toISOString())
  const steps = [
    {
      icon: Check,
      title: t('sent.done'),
      text: formatDay(when, i18n.language, { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }),
    },
    { icon: Eye, title: t('sent.review'), text: t('sent.reviewText', { days }) },
    { icon: Mail, title: t('sent.answer'), text: t('sent.answerText') },
  ]
  return (
    <div className="pp-wrap pt-4 pb-12 lg:pt-8 lg:pb-20">
      <section className="flex flex-col-reverse overflow-hidden rounded-[34px] bg-[var(--pp-card)] lg:min-h-[600px] lg:flex-row lg:rounded-[44px]">
        <div className="flex flex-col items-start justify-center px-6 py-8 lg:flex-[1.1] lg:p-16">
          <h1 className="pp-h1">{name ? t('sent.title', { name: firstName(name) }) : t('sent.titleNoName')}</h1>
          <ol className="mt-6 flex flex-col lg:mt-8">
            {steps.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className={cn('relative flex gap-[18px]', i < 2 && 'pb-[30px]')}>
                {i < 2 ? <span className="absolute start-[23px] top-12 bottom-0 w-0.5 bg-[var(--pp-soft)]" aria-hidden /> : null}
                <span className={cn('pp-ic', i === 0 && 'on')}><Icon size={22} strokeWidth={1.8} aria-hidden /></span>
                <div>
                  <h2 className="pp-h3">{title}</h2>
                  <p className="pp-m">{text}</p>
                </div>
              </li>
            ))}
          </ol>
          <PLink to={SHOP_PATH} kind="l" className="mt-8">{t('keepShopping')}</PLink>
        </div>
        <div className="flex items-center justify-center bg-[var(--pp-soft)] lg:flex-1">
          <img src="/images/partners/line.png" alt="" className="h-[230px] w-full object-contain lg:h-[480px]" />
        </div>
      </section>
    </div>
  )
}

export function RejectedView({ application }: { application: NonNullable<PartnerHubState['application']> }) {
  const { t, i18n } = useTranslation('hub')
  return (
    <PhotoSplit photo="foam" position="66% 50%">
      <h1 className="pp-h1">{t('rejected.title')}</h1>
      <p className="pp-m mt-1.5 text-[16.5px] whitespace-pre-line">{application.rejectReason}</p>
      {application.rejectTip ? (
        <div className="mt-6 rounded-3xl bg-[var(--pp-input)] px-6 py-5">
          <h2 className="pp-h3">{t('rejected.tipTitle')}</h2>
          <p className="pp-m mt-1 whitespace-pre-line">{application.rejectTip}</p>
        </div>
      ) : null}
      {application.reapplyAt ? (
        <p className="mt-6">{t('rejected.again', { date: formatDay(application.reapplyAt, i18n.language) })}</p>
      ) : null}
      <div className="mt-5 flex flex-wrap gap-2.5 max-sm:flex-col">
        <PLink to={HOME_PATH}>{t('backToStore')}</PLink>
        <PLink to={PARTNERS_PATH} kind="l">{t('rejected.seeProgram')}</PLink>
      </div>
    </PhotoSplit>
  )
}

export function AcceptedView({ isNew, name }: { isNew: boolean; name: string }) {
  const { t } = useTranslation('hub')
  const [shell, setShell] = useState<PartnerShell | null>(null)
  useEffect(() => {
    let active = true
    getPartnerShell()
      .then((r) => active && setShell(r.data ?? null))
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])
  const ticket = shell?.code ? (
    <Ticket code={shell.code} size="l" className="max-w-[360px]">
      <span>{t('accepted.offForBuyer', { discount: discountLabel(t, shell.discount) })}</span>
      <b className="pp-okc pp-strong">{t('accepted.yours', { rate: shell.rate })}</b>
    </Ticket>
  ) : null
  return (
    <PhotoSplit photo="cleanser" position="60% 28%" art={ticket}>
      {ticket ? <div className="mb-6 lg:hidden">{ticket}</div> : null}
      <h1 className="pp-h1">{t('accepted.title', { name: firstName(name) })}</h1>
      <p className="pp-m mt-1.5 mb-6 text-[16.5px]">{t('accepted.text')}</p>
      <PLink to={isNew ? PARTNERS_ONBOARDING_PATH : PARTNERS_APP_PATH} size="lg" className="self-start max-sm:w-full">
        {t('accepted.open')}
      </PLink>
    </PhotoSplit>
  )
}

/** Visitors sign in or register first; both bring them back to the form. */
export function AccountFirstView() {
  const { t } = useTranslation('hub')
  useEffect(() => rememberReturnTo(PARTNERS_APPLY_PATH), [])
  return (
    <PhotoSplit photo="serum" position="50% 40%">
      <h1 className="pp-h1">{t('signIn.title')}</h1>
      <p className="pp-m mt-1.5 mb-6 text-[16.5px]">{t('signIn.text')}</p>
      <div className="flex flex-wrap gap-2.5 max-sm:flex-col">
        <PLink to={REGISTER_PATH} size="lg">{t('signIn.register')}</PLink>
        <PLink to={LOGIN_PATH} state={{ from: PARTNERS_APPLY_PATH }} kind="l" size="lg">{t('signIn.login')}</PLink>
      </div>
    </PhotoSplit>
  )
}

/** Applications closed, or a paused partner account. */
export function NoticeView({ kind }: { kind: 'closed' | 'suspended' | 'adminAccount' }) {
  const { t } = useTranslation('hub')
  return (
    <PhotoSplit photo="drop" position="50% 40%">
      <h1 className="pp-h1">{t(`${kind}.title`)}</h1>
      <p className="pp-m mt-1.5 mb-6 text-[16.5px]">{t(`${kind}.text`)}</p>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <PLink to={HOME_PATH}>{t('backToStore')}</PLink>
        {kind === 'suspended' ? <WhatsAppLink className="pp-strong">{t('help.whatsappShort')}</WhatsAppLink> : null}
      </div>
    </PhotoSplit>
  )
}
