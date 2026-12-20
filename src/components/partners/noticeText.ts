// What a notification says and where it leads.
import { useTranslation } from 'react-i18next'
import { PARTNERS_APP_PATH, PARTNERS_CAMPAIGNS_PATH, PARTNERS_CHALLENGES_PATH, PARTNERS_LEVELS_PATH, PARTNERS_MONEY_PATH, PARTNERS_NOTIFICATIONS_PATH, PARTNERS_PRODUCTS_PATH } from '../../config/routes'
import type { PartnerNotice } from '../../types/partnerHub'
import { challengePath, egp, num, rewardText } from '../../utils/partnerDash'
import { formatDay } from '../../utils/partnerHub'

/** Where a line leads when it is opened. */
export function noticePath(notice: PartnerNotice) {
  switch (notice.type) {
    case 'message': return `${PARTNERS_NOTIFICATIONS_PATH}/${notice._id}`
    case 'levelUp': case 'levelWarn': case 'levelDown': return PARTNERS_LEVELS_PATH
    case 'withdrawalPaid': case 'withdrawalRejected': case 'adjustment': return PARTNERS_MONEY_PATH
    case 'campaignNew': case 'batchOpen': return PARTNERS_CAMPAIGNS_PATH
    case 'campaignInvite': return notice.params.campaignId ? `${PARTNERS_CAMPAIGNS_PATH}/c/${notice.params.campaignId}/invite` : PARTNERS_CAMPAIGNS_PATH
    case 'batchInvite': return notice.params.batchId ? `${PARTNERS_CAMPAIGNS_PATH}/b/${notice.params.batchId}/invite` : PARTNERS_CAMPAIGNS_PATH
    case 'campaignResult': case 'addressNeeded': case 'batchResult': {
      const { campaignId, batchId } = notice.params
      if (campaignId) return `${PARTNERS_CAMPAIGNS_PATH}/c/${campaignId}/status`
      return batchId ? `${PARTNERS_CAMPAIGNS_PATH}/b/${batchId}/status` : PARTNERS_CAMPAIGNS_PATH
    }
    case 'campaignPaid': return PARTNERS_MONEY_PATH
    case 'challengeWon': return notice.params.challengeId ? challengePath(notice.params.challengeId) : PARTNERS_CHALLENGES_PATH
    case 'giftSent': return notice.params.giftId ? `${PARTNERS_PRODUCTS_PATH}/gift/${notice.params.giftId}` : PARTNERS_PRODUCTS_PATH
    case 'productShipped': return notice.params.orderId ? `${PARTNERS_PRODUCTS_PATH}/track/${notice.params.orderId}` : PARTNERS_PRODUCTS_PATH
    default: return PARTNERS_APP_PATH
  }
}

export function useNoticeText() {
  const { t, i18n } = useTranslation('hub')
  return (notice: PartnerNotice) => {
    const p = notice.params
    if (notice.type === 'message') return { title: p.title ?? '', text: (p.body ?? '').split('\n')[0] }
    const amount = Math.abs(p.amount ?? 0)
    const key = (notice.type === 'campaignResult' || notice.type === 'batchResult') && p.result ? `${notice.type}_${p.result}` : notice.type === 'productShipped' && !p.trackingNo ? 'productShipped_notrack' : notice.type
    const ar = i18n.language === 'ar'
    const name = ar ? p.titleAr || p.nameAr || p.titleEn || p.nameEn : p.titleEn || p.nameEn || p.titleAr || p.nameAr
    const items = (p.items ?? []).map((i) => (ar ? i.nameAr || i.nameEn : i.nameEn || i.nameAr)).filter(Boolean).join(ar ? '، ' : ', ')
    const reward = p.rewardType && p.value !== undefined ? rewardText(t, p.rewardType, p.value) : ''
    return {
      title: t(`pNews.${key}.title`, { amount: egp(t, amount), rate: p.rate ?? '', name: name ?? '', number: p.number ?? '', items, reward }),
      text: t(`pNews.${key}.text`, {
        name: name ?? '',
        number: p.number ?? '',
        items,
        tracking: p.trackingNo ?? '',
        code: p.code ?? '',
        rate: p.rate ?? '',
        missing: egp(t, p.missing ?? 0),
        until: p.until ?? p.reservedUntil ? formatDay((p.until ?? p.reservedUntil) as string, i18n.language) : '',
        reason: p.reason ?? '',
        reference: p.reference ?? '',
        note: p.note ?? '',
        amount: egp(t, amount),
        count: num(amount),
        context: p.amount !== undefined && p.amount < 0 ? 'minus' : 'plus',
      }),
    }
  }
}

