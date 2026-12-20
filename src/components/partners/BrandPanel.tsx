import { Percent, Tag, TrendingUp, Wallet, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../lib/cn'
import { PartnersLogo } from './PartnersLogo'

const POINTS: { key: 'commission' | 'code' | 'payout'; icon: LucideIcon }[] = [
  { key: 'commission', icon: Percent },
  { key: 'code', icon: Tag },
  { key: 'payout', icon: Wallet },
]

/** Beside the application: a product photo, example cards, and the offer in three lines. */
export function BrandPanel({ title, ticket, photo = 'serum', className }: {
  title?: string
  /** The code ticket, placed where the photo ends. */
  ticket?: ReactNode
  photo?: 'serum' | 'cleanser' | 'drop'
  className?: string
}) {
  const { t } = useTranslation('hub')
  return (
    <div className={cn('pp-show', className)}>
      <div className="pp-show-top">
        <img src={`/images/partners/${photo}.webp`} alt="" className="pp-show-photo" />
        <PartnersLogo white size="lg" className="pp-show-logo" />
      </div>
      <div className="pp-show-cards">
        {ticket ? <div className="pp-float min-w-0 flex-[1.5]">{ticket}</div> : null}
        <div className="pp-float pp-mini t-ok" style={{ animationDelay: '.12s' }}>
          <span className="flex items-center justify-between gap-2"><span className="pp-ti"><TrendingUp size={18} strokeWidth={1.9} aria-hidden /></span><small>{t('brand.example')}</small></span>
          <span className="pp-mini-l">{t('brand.sampleEarn')}</span>
          <b>{t('money', { amount: '1,760' })}</b>
        </div>
      </div>
      <div className="pp-show-body">
        <h2>{title ?? t('brand.title')}</h2>
        <ul>
          {POINTS.map(({ key, icon: Icon }) => (
            <li key={key}>
              <span><Icon size={19} strokeWidth={1.8} aria-hidden /></span>
              <span><b>{t(`brand.points.${key}.title`)}</b><small>{t(`brand.points.${key}.text`)}</small></span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
