// What a group's rules say, in words, and the form's empty state.
import type { TFunction } from 'i18next'
import type { GroupRules } from '../../../../types/partnerAutomation'

export const NO_RULES: GroupRules = { days: 30, tiers: [], activity: 'any', salesMin: null, salesMax: null, content: 'any', joinedDays: null, followUp: false }

export const hasRule = (r: GroupRules) => r.tiers.length > 0 || r.activity !== 'any' || r.salesMin !== null || r.salesMax !== null || r.content !== 'any' || r.joinedDays !== null || r.followUp

/** One short sentence for each rule that is set. */
export function ruleLines(t: TFunction<'partnerAdmin'>, r: GroupRules, tierName: (key: string) => string, money: (n: number) => string): string[] {
  const days = r.days
  return [
    r.tiers.length ? t('groups.say.tiers', { list: r.tiers.map(tierName).join(t('groups.say.or')) }) : '',
    r.activity !== 'any' ? t(`groups.say.${r.activity}`, { days }) : '',
    r.salesMin !== null ? t('groups.say.salesMin', { amount: money(r.salesMin), days }) : '',
    r.salesMax !== null ? t('groups.say.salesMax', { amount: money(r.salesMax), days }) : '',
    r.content !== 'any' ? t(`groups.say.content_${r.content}`, { days }) : '',
    r.joinedDays !== null ? t('groups.say.joined', { days: r.joinedDays }) : '',
    r.followUp ? t('groups.say.followUp') : '',
  ].filter(Boolean)
}
