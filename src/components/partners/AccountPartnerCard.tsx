import { ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { PARTNERS_APP_PATH, PARTNERS_APPLY_PATH } from '../../config/routes'
import { usePartnerHub } from '../../hooks/usePartnerHub'
import { usePartnerProgram } from '../../hooks/usePartnerProgram'
import { Art } from './art'
import './ui'

/** Under the points in the store account: join the programme, or open the dashboard. */
export function AccountPartnerCard() {
  const { t } = useTranslation('hub')
  const { hub, loading } = usePartnerHub()
  const { program } = usePartnerProgram()
  if (loading || hub?.suspended) return null
  const partner = Boolean(hub?.isPartner)
  // Already answered or waiting: the strip above the page says where the application stands.
  if (!partner && (!program?.applicationsOpen || hub?.application)) return null
  return (
    <Link to={partner ? PARTNERS_APP_PATH : PARTNERS_APPLY_PATH} className="pp pp-plain pp-join">
      <Art name="campaign" size={52} className="text-[var(--pp-link)]" />
      <span className="min-w-0 flex-1">
        <b>{t(partner ? 'strip.cardPartner' : 'strip.cardTitle')}</b>
        <small>{t(partner ? 'strip.cardPartnerText' : 'strip.cardText')}</small>
        <span className="pp-join-go">{t(partner ? 'strip.cardOpen' : 'strip.cardApply')}<ChevronRight size={13} aria-hidden className="rtl:-scale-x-100" /></span>
      </span>
    </Link>
  )
}
