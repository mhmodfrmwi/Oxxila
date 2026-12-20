import { Percent, Tag, Wallet, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import mark from '../../assets/oxxila-logo-mark.svg'
import { cn } from '../../lib/cn'

const POINTS: { key: 'commission' | 'code' | 'payout'; icon: LucideIcon }[] = [
  { key: 'commission', icon: Percent },
  { key: 'code', icon: Tag },
  { key: 'payout', icon: Wallet },
]

/** Brand surface for the partner pages: the Oxxila mark large and soft on a purple gradient, the offer in three lines. */
export function BrandPanel({ title, ticket, compact = false, className }: {
  title?: string
  /** A ticket (or anything) placed under the points; desktop only. */
  ticket?: ReactNode
  /** Phone strip: mark, eyebrow and headline only. */
  compact?: boolean
  className?: string
}) {
  const { t } = useTranslation('hub')
  return (
    <div
      className={cn(
        'pp-brand relative isolate flex flex-col overflow-hidden text-white',
        compact ? 'gap-3 px-6 pt-6 pb-14' : 'gap-8 rounded-[44px] p-10 xl:p-12',
        className,
      )}
    >
      <img src={mark} alt="" aria-hidden className="pp-brand-mark" />
      <span aria-hidden className="pp-brand-glow" />
      <div className="relative flex items-center gap-3">
        <span className={cn('size-11 items-center justify-center rounded-2xl bg-white/95 shadow-[0_8px_24px_rgb(35_16_110/0.35)]', compact ? 'hidden' : 'flex')}>
          <img src={mark} alt="" className="size-7" />
        </span>
        <span className="rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-[14px] font-semibold backdrop-blur-sm">{t('brand.eyebrow')}</span>
      </div>
      <h2 className={cn('relative font-medium leading-[1.3] tracking-[-0.01em]', compact ? 'text-[24px]' : 'text-[clamp(30px,2.9vw,42px)]')}>
        {title ?? t('brand.title')}
      </h2>
      {compact ? null : (
        <ul className="relative flex flex-col gap-3.5">
          {POINTS.map(({ key, icon: Icon }) => (
            <li key={key} className="flex items-center gap-4 rounded-[22px] border border-white/15 bg-white/10 px-4 py-3.5 backdrop-blur-sm">
              <span className="flex size-11 flex-none items-center justify-center rounded-2xl bg-white/20"><Icon size={21} strokeWidth={1.8} aria-hidden /></span>
              <span className="min-w-0">
                <b className="block text-[16.5px] font-semibold">{t(`brand.points.${key}.title`)}</b>
                <span className="text-[14.5px] text-white/75">{t(`brand.points.${key}.text`)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      {ticket && !compact ? <div className="relative mt-auto max-w-[340px] pt-2">{ticket}</div> : null}
    </div>
  )
}
