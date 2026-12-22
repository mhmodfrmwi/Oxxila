// src/utils/tierStyle.ts — each level's metal colour and medal, shared by the partner and the admin pages.

/** Each level's metal: bronze, silver, gold, diamond. Unknown keys take the colour of their place. */
const TIER_COLORS: Record<string, string> = { basic: '#b07a4a', bronze: '#b07a4a', silver: '#8c8c9a', gold: '#d4a017', diamond: '#38bdf8' }
const BY_PLACE = ['#b07a4a', '#8c8c9a', '#d4a017', '#38bdf8']

export function tierColor(key: string | undefined | null, index = 0) {
  return (key && TIER_COLORS[key]) || BY_PLACE[Math.min(Math.max(index, 0), BY_PLACE.length - 1)]
}

/** A gem for diamond (or the fourth place and up), a medal for the rest. */
export const tierIsGem = (key: string | undefined | null, index = 0) => key === 'diamond' || (!key && index >= 3)
