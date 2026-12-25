// Covers that come with the site (public/images/covers), made from Oxxila's own product pictures.
import type { CampaignType } from './campaignTypes'

export const READY_COVERS = ['sunscreen', 'routine', 'serum', 'cleanser', 'cream', 'acne', 'night', 'woman-cleanser', 'woman-serum'].map((key) => ({ key, url: `/images/covers/${key}.webp` }))

/** What a new campaign starts with, until the team picks another. */
export const COVER_FOR: Record<CampaignType, string> = {
  content: '/images/covers/woman-serum.webp',
  sales: '/images/covers/serum.webp',
  boost: '/images/covers/cleanser.webp',
  pitch: '/images/covers/routine.webp',
}

/** Where pictures sent from the cover window are kept. */
export const COVERS_FOLDER = 'كفرز الحملات'
