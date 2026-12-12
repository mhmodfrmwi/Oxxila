// src/utils/skinConcernImages.ts
import concernAcne from '../assets/landing/concerns/acne.jpg'
import concernPigmentation from '../assets/landing/concerns/pigmentation.jpg'
import concernSensitive from '../assets/landing/concerns/sensitive.jpg'
import concernDrought from '../assets/landing/concerns/drought.jpg'
import concernWrinkles from '../assets/landing/concerns/wrinkles.jpg'
import concernWidePores from '../assets/landing/concerns/wide-pores.jpg'

/** Final static assets for the shared Skin Concerns section. */
export const SKIN_CONCERN_IMAGES: Record<string, string> = {
  acne: concernAcne,
  pigmentation: concernPigmentation,
  'sensitive-skin': concernSensitive,
  sensitive: concernSensitive,
  drought: concernDrought,
  wrinkles: concernWrinkles,
  'wide-pores': concernWidePores,
}
