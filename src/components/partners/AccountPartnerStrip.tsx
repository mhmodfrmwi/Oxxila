import { Clock, MessageSquareText, PartyPopper } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router-dom'
import { ACCOUNT_PARTNER_PATH, PARTNERS_APP_PATH } from '../../config/routes'
import { usePartnerHub } from '../../hooks/usePartnerHub'
import { formatDay } from '../../utils/partnerHub'
import { PLink } from './ui'

/** In the store account: where the application stands. Gone once the partner has opened the dashboard. */
export function AccountPartnerStrip() {
  const { t, i18n } = useTranslation('hub')
  const { hub } = usePartnerHub()
  const { pathname } = useLocation()
  // The programme page tells the same story in full.
  if (!hub || hub.suspended || pathname === ACCOUNT_PARTNER_PATH) return null

  const last = hub.application
  const view = hub.isPartner
    ? hub.isNew
      ? { icon: PartyPopper, title: t('strip.newTitle'), text: t('strip.newText'), to: PARTNERS_APP_PATH, action: t('strip.newAction') }
      : null
    : last?.status === 'pending'
      ? { icon: Clock, title: t('strip.pendingTitle'), text: t('strip.pendingText', { date: formatDay(last.createdAt, i18n.language) }), to: ACCOUNT_PARTNER_PATH, action: t('strip.pendingAction') }
      : last?.status === 'rejected' && last.reapplyAt
        ? { icon: MessageSquareText, title: t('strip.rejectedTitle'), text: t('rejected.again', { date: formatDay(last.reapplyAt, i18n.language) }), to: ACCOUNT_PARTNER_PATH, action: t('strip.rejectedAction') }
        : null
  if (!view) return null
  const Icon = view.icon

  return (
    <section role="status" className="pp pp-bn mb-5 !rounded-[var(--pp-r2,14px)] sm:mb-6">
      <span className="pp-ic"><Icon size={21} strokeWidth={1.7} aria-hidden /></span>
      <div className="min-w-0 flex-[1_1_220px]">
        <b className="block font-semibold">{view.title}</b>
        <span className="text-[var(--pp-body)]">{view.text}</span>
      </div>
      {view.to ? <PLink to={view.to} size="sm" kind={hub.isPartner ? 'p' : 'w'}>{view.action}</PLink> : null}
    </section>
  )
}
