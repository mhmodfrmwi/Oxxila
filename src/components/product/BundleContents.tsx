import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import type { ProductBundlePart } from '../../types/productDetail'
import { focusRingClasses } from '../ui/interactionStyles'
import { cn } from '../../lib/cn'

/** What a bundle holds, inside the purchase card. */
export function BundleContents({ parts }: { parts: readonly ProductBundlePart[] }) {
  const { t } = useTranslation()
  if (!parts.length) return null
  return (
    <section className="product-detail-media-section" aria-label={t('productDetail.bundle.title')}>
      <p className="product-detail-section-label">{t('productDetail.bundle.title')}</p>
      <ul className="flex flex-col gap-2">
        {parts.map((part) => (
          <li key={part.id}>
            <Link to={part.href} className={cn('flex items-center gap-3 rounded-xl border border-border-subtle p-2 hover:border-accent/50', focusRingClasses)}>
              <img src={part.image} alt="" loading="lazy" className="size-12 shrink-0 rounded-lg bg-white object-contain" />
              <span className="min-w-0 flex-1 text-sm font-medium leading-5 text-primary-text">{part.name}</span>
              <span dir="ltr" className="shrink-0 pe-1 text-sm tabular-nums text-secondary-text">×{part.quantity}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
