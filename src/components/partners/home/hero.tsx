// The top of the partner home: the money that can be taken out now, and the code as a membership card.
import { ArrowDownToLine, Copy, Gift, QrCode, Share2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { PARTNERS_MONEY_PATH, PARTNERS_POINTS_PATH } from '../../../config/routes'
import { usePartnerShare } from '../../../hooks/usePartnerShare'
import type { HomePayload } from '../../../types/partnerDash'
import { num, tierName } from '../../../utils/partnerDash'
import { discountLabel, firstName } from '../../../utils/partnerHub'
import { TierIcon } from '../dashParts'
import { Hint } from '../help/Hint'
import { PartnersLogo } from '../PartnersLogo'
import { PButton, PLink, Tag } from '../ui'

export function HomeHero({ data }: { data: HomePayload }) {
  const { t } = useTranslation('hub')
  const [hour] = useState(() => new Date().getHours())
  const { balance, month, flags } = data
  const stopped = data.state === 'suspended'
  const s = month.byState
  const orders = s ? s.onway.count + s.holding.count + s.available.count + s.cancelled.count : month.orders
  const line = stopped ? t('pHome.stillYours') : flags.noSales ? t('pHome.heroNew') : orders ? t('pHome.heroOrders', { count: orders }) : t('pHome.heroQuiet')
  return (
    <section className={stopped ? 'pp-lilac ph-hero alone' : 'pp-lilac ph-hero'}>
      <div className="ph-money">
        <h2>{t(hour >= 4 && hour < 12 ? 'pHome.morning' : 'pHome.evening', { name: firstName(data.name) })}</h2>
        <p>{line}</p>
        {data.demo ? <p><Tag tone="wa">{t('sample')}</Tag></p> : null}
        <div data-pt="balance" className="ph-bal">
          <div className="ph-line">{t('pHome.available')}<Hint topic="money" step="available" about={t('pHome.available')} /></div>
          <div className="ph-amount"><b>{balance.available.toLocaleString('en-US', { maximumFractionDigits: 2 })}</b> <span>{t('egp')}</span></div>
        </div>
        <PLink kind={balance.available > 0 ? 'p' : 'w'} to={PARTNERS_MONEY_PATH} icon={ArrowDownToLine} className="ph-take">{t('pHome.takeOut')}</PLink>
        <ul className="ph-chips">
          <li>{t('pHome.onTheWay')} <b>{num(balance.onTheWay)}</b></li>
          {balance.holding ? <li>{t('pHome.holding')} <b>{num(balance.holding)}</b></li> : null}
          {balance.inWithdrawal ? <li>{t('pHome.inWithdrawal')} <b>{num(balance.inWithdrawal)}</b></li> : null}
          <li>{t('pHome.withdrawnTotal')} <b>{num(balance.withdrawn)}</b></li>
          {data.points !== undefined ? <li className="go"><Link to={PARTNERS_POINTS_PATH} className="pp-plain"><Gift size={14} strokeWidth={1.9} aria-hidden />{t('pPoints.chip')} <b>{num(data.points)}</b></Link></li> : null}
        </ul>
      </div>
      {stopped ? null : <CodeCard data={data} />}
    </section>
  )
}

function CodeCard({ data }: { data: HomePayload }) {
  const { t, i18n } = useTranslation('hub')
  const { copy, share, qr } = usePartnerShare()
  const tier = data.level.enabled ? data.level.current : null
  return (
    <div data-pt="code" className="ph-code">
      <div className="flex items-center justify-between gap-3">
        <PartnersLogo size="sm" />
        {tier ? <span className={`ph-tier ${tier.key}`}><TierIcon tierKey={tier.key} plain size={16} />{tierName(tier, i18n.language)}</span> : null}
      </div>
      <div className="ph-line mt-4 text-[13px] text-[var(--pp-mute)]">{t('yourCode')}<Hint topic="commission" step="use" about={t('yourCode')} /></div>
      <div className="ph-code-v"><bdi dir="ltr">{data.code}</bdi></div>
      <p className="pp-m pp-s">{t('pHome.codeDeal', { discount: discountLabel(t, data.discount), rate: data.rate.total })}</p>
      <div className="ph-cut" aria-hidden />
      <div className="flex gap-2">
        <PButton icon={Share2} className="flex-1" onClick={share}>{t('dash.shareIt')}</PButton>
        <PButton kind="l" icon={Copy} className="flex-1" onClick={() => void copy()}>{t('dash.copy')}</PButton>
        <button type="button" className="ph-qr" title={t('share.qrTitle')} aria-label={t('share.qrTitle')} onClick={qr}><QrCode size={20} strokeWidth={1.8} aria-hidden /></button>
      </div>
    </div>
  )
}
