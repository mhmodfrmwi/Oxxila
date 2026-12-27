// src/utils/partnerBanners.ts — the texts of the public partners banners: the dashboard's, or the built-in ones where it left a field empty.
import type { TFunction } from 'i18next'
import type { PartnerBannerKey, PartnerBanners, PartnerProgram } from '../types/partnerHub'
import { discountLabel } from './partnerHub'

/** Built-in text of each field, in the `hub` translations. */
export const BANNER_DEFAULTS = {
  home: {
    title1: 'band.title1',
    title2: 'band.title2',
    text: 'band.text',
    code: 'codeInName',
    apply: 'band.apply',
    how: 'band.how',
    perkCommission: 'band.perks.commission',
    perkProducts: 'band.perks.products',
    perkChallenges: 'band.perks.challenges',
  },
  page: { title1: 'program.title1', title2: 'program.title2', lead: 'program.lead', code: 'codeInName' },
} as const satisfies { [S in keyof PartnerBannerKey]: Record<PartnerBannerKey[S], string> }

/** `{discount}` and `{rate}` always read the live programme settings, so no number is typed in a banner. */
export function fillBanner(text: string, program: PartnerProgram, t: TFunction<'hub'>) {
  return text
    .replaceAll('{discount}', discountLabel(t, program.discount))
    .replaceAll('{rate}', `${program.tiers[0]?.commissionRate ?? 0}%`)
}

export function bannerText<S extends keyof PartnerBannerKey>(
  program: PartnerProgram, section: S, key: PartnerBannerKey[S], t: TFunction<'hub'>, language: string,
) {
  const saved = (program.banners?.[section] as Record<string, unknown> | undefined)?.[`${key}${language.startsWith('ar') ? 'Ar' : 'En'}`]
  const text = typeof saved === 'string' && saved.trim() ? saved : t((BANNER_DEFAULTS[section] as Record<string, string>)[key] as 'codeInName')
  return fillBanner(text, program, t)
}

/** Why the server would refuse these texts, or null. Same rules as services/partners/banners.js. */
export function bannerProblem(banners: PartnerBanners): 'typedPercent' | 'badPlaceholder' | null {
  for (const section of Object.keys(BANNER_DEFAULTS) as (keyof PartnerBannerKey)[]) {
    const saved = banners[section] as unknown as Record<string, string>
    for (const key of Object.keys(BANNER_DEFAULTS[section])) {
      for (const text of [saved[`${key}Ar`] ?? '', saved[`${key}En`] ?? '']) {
        if (/[\d٠-٩]\s*[%٪]|[%٪]\s*[\d٠-٩]/.test(text)) return 'typedPercent'
        if ([...text.matchAll(/\{([^}]*)\}/g)].some(([, token]) => token !== 'discount' && token !== 'rate')) return 'badPlaceholder'
      }
    }
  }
  return null
}
