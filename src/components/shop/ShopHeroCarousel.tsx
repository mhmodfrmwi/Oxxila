// src/components/shop/ShopHeroCarousel.tsx
import { useTranslation } from 'react-i18next'
import { PromoCarousel } from '../carousel/PromoCarousel'
import { useShopBanners } from '../../hooks/useShopBanners'
import { ProductPromoCard } from './ProductPromoCard'

const TRACK_HEIGHT = 'h-[min(46.5vw,396px)] min-[1536px]:h-[430px]'

function BannerSkeleton() {
  return (
    // As tall as the carousel with its dots, so what is below stays where it is.
    <div className="overflow-hidden pb-11 sm:pb-12" aria-hidden>
      <div className={`${TRACK_HEIGHT} mx-auto w-full max-w-[828px] animate-pulse rounded-card bg-surface-muted min-[1536px]:max-w-[900px]`} />
    </div>
  )
}

export function ShopHeroCarousel() {
  const { t } = useTranslation()
  const { slides, loading, error } = useShopBanners()

  const displayError = error ? t('shop.banner.loadError') : null

  return (
    <section className="relative overflow-visible bg-background pb-3 pt-4 sm:pb-4 sm:pt-5 lg:pb-5 lg:pt-6">
      <div className="container-content">
        {loading ? (
          <BannerSkeleton />
        ) : displayError ? (
          <p className="py-8 text-center text-sm text-support-error" role="alert">
            {displayError}
          </p>
        ) : slides.length === 0 ? (
          <p className="py-8 text-center text-sm text-secondary-text" role="status">
            {t('shop.banner.empty')}
          </p>
        ) : (
          <PromoCarousel
            items={slides}
            getItemKey={(slide) => slide.id}
            ariaLabel={t('shop.banner.ariaLabel')}
            trackHeightClassName={TRACK_HEIGHT}
            renderSlide={(slide, { isActive }) => (
              <ProductPromoCard slide={slide} isActive={isActive} />
            )}
          />
        )}
      </div>
    </section>
  )
}
