// src/utils/productPricing.ts
interface ProductPricingSource {
  price: number
  priceAfterDiscount: number | null | undefined
  offerEndsAt?: string | null
  /** A bundle's parts bought one by one: the price it is compared with when there is no offer. */
  bundleValue?: number | null
}

function isOfferStillLive(offerEndsAt: string | null | undefined, now = Date.now()): boolean {
  if (offerEndsAt == null) return false
  const endsAt = new Date(offerEndsAt).getTime()
  return Number.isFinite(endsAt) && endsAt > now
}

function livePriceAfterDiscount(source: ProductPricingSource): number | null {
  if (source.priceAfterDiscount == null) return null
  if (!isOfferStillLive(source.offerEndsAt)) return null
  return source.priceAfterDiscount
}

export function resolveProductPricing(source: ProductPricingSource) {
  const discounted = livePriceAfterDiscount(source)
  const hasDiscount = discounted != null && discounted < source.price
  const before = Math.max(source.price, source.bundleValue ?? 0)
  const price = hasDiscount ? discounted! : source.price

  return {
    hasDiscount,
    price,
    originalPrice: before > price ? before : undefined,
  }
}

export function resolveDiscountPercent(source: ProductPricingSource): number | undefined {
  const { price, originalPrice } = resolveProductPricing(source)
  return originalPrice ? Math.round((1 - price / originalPrice) * 100) || undefined : undefined
}
