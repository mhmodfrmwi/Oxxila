import { Percent, Tag, TrendingUp, Wallet, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../lib/cn'
import { Art } from './art'
import { PartnersLogo } from './PartnersLogo'

const POINTS: { key: 'commission' | 'code' | 'payout'; icon: LucideIcon }[] = [
  { key: 'commission', icon: Percent },
  { key: 'code', icon: Tag },
  { key: 'payout', icon: Wallet },
]

/** Photo with a product on top, purple under it, and a few example cards between the two. */
export function BrandPanel({ title, ticket, compact = false, points = false, photo = 'serum', className }: {
  title?: string
  /** The code ticket, placed where the photo ends. */
  ticket?: ReactNode
  /** Phone strip: logo and headline over the photo. */
  compact?: boolean
  /** The offer in three lines (the application). */
  points?: boolean
  photo?: 'serum' | 'cleanser' | 'drop'
  className?: string
}) {
  const { t } = useTranslation('hub')
  if (compact) {
    return (
      <div className={cn('pp-show compact', className)}>
        <img src={`/images/partners/${photo}.webp`} alt="" className="pp-show-photo" />
        <PartnersLogo white size="sm" />
        <h2>{title ?? t('brand.title')}</h2>
      </div>
    )
  }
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
        {points ? (
          <ul>
            {POINTS.map(({ key, icon: Icon }) => (
              <li key={key}>
                <span><Icon size={19} strokeWidth={1.8} aria-hidden /></span>
                <span><b>{t(`brand.points.${key}.title`)}</b><small>{t(`brand.points.${key}.text`)}</small></span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="pp-float pp-show-chal t-wa" style={{ animationDelay: '.24s' }}>
            <Art name="week" size={46} />
            <span className="min-w-0 flex-1">
              <span className="flex justify-between gap-2"><b>{t('brand.sampleChallenge')}</b><small>{t('brand.sampleProgress')}</small></span>
              <span className="pp-track mt-2">{Array.from({ length: 10 }, (_, i) => <i key={i}><b style={{ width: i < 7 ? '100%' : 0 }} /></i>)}</span>
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
