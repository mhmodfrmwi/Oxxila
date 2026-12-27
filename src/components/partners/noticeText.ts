// What a notification says and where it leads.
import { useTranslation } from 'react-i18next'
import { LEGAL_TERMS_PATH, PARTNERS_APP_PATH, PARTNERS_CAMPAIGNS_PATH, PARTNERS_CHALLENGES_PATH, PARTNERS_DELIVERIES_PATH, PARTNERS_KNOWLEDGE_PATH, PARTNERS_LEVELS_PATH, PARTNERS_MONEY_PATH, PARTNERS_NOTIFICATIONS_PATH, PARTNERS_PRODUCTS_PATH, partnerHowPath } from '../../config/routes'
import type { PartnerNotice } from '../../types/partnerHub'
import { challengePath, challengeUnit, egp, monthLabel, num, rewardText } from '../../utils/partnerDash'
import { formatDay } from '../../utils/partnerHub'

/** Where a line leads when it is opened. */
export function noticePath(notice: PartnerNotice) {
  const params = notice.params ?? {}
  switch (notice.type) {
    case 'message': return `${PARTNERS_NOTIFICATIONS_PATH}/${notice._id}`
    case 'levelUp': case 'levelWarn': case 'levelDown': return PARTNERS_LEVELS_PATH
    case 'withdrawalRequested': case 'withdrawalApproved': case 'newSale': case 'withdrawalPaid': case 'withdrawalRejected': case 'adjustment': return PARTNERS_MONEY_PATH
    case 'campaignNew': case 'batchOpen': return PARTNERS_CAMPAIGNS_PATH
    case 'campaignInvite': return params.campaignId ? `${PARTNERS_CAMPAIGNS_PATH}/c/${params.campaignId}/invite` : PARTNERS_CAMPAIGNS_PATH
    case 'batchInvite': return params.batchId ? `${PARTNERS_CAMPAIGNS_PATH}/b/${params.batchId}/invite` : PARTNERS_CAMPAIGNS_PATH
    case 'campaignResult': case 'addressNeeded': case 'batchResult': {
      const { campaignId, batchId } = params
      if (campaignId) return `${PARTNERS_CAMPAIGNS_PATH}/c/${campaignId}/status`
      return batchId ? `${PARTNERS_CAMPAIGNS_PATH}/b/${batchId}/status` : PARTNERS_CAMPAIGNS_PATH
    }
    case 'campaignPaid': return PARTNERS_MONEY_PATH
    case 'contentFound': case 'contentApproved': case 'contentChanges': case 'contentRejected': case 'deliveryReminder': case 'deliveryLate': case 'extensionAdded': case 'problemAnswered': case 'metaDown': case 'originalAsked': return PARTNERS_DELIVERIES_PATH
    case 'welcomeEarn': return partnerHowPath('commission')
    case 'idle': return params.step === 2 ? PARTNERS_KNOWLEDGE_PATH : PARTNERS_APP_PATH
    case 'firstSale': case 'commissionReady': case 'contestWon': return PARTNERS_MONEY_PATH
    case 'termsUpdated': return LEGAL_TERMS_PATH
    case 'challengeWon': case 'challengeClose': return params.challengeId ? challengePath(params.challengeId) : PARTNERS_CHALLENGES_PATH
    case 'giftSent': return params.giftId ? `${PARTNERS_PRODUCTS_PATH}/gift/${params.giftId}` : PARTNERS_PRODUCTS_PATH
    case 'productShipped': return params.orderId ? `${PARTNERS_PRODUCTS_PATH}/track/${params.orderId}` : PARTNERS_PRODUCTS_PATH
    default: return PARTNERS_APP_PATH
  }
}

export function useNoticeText() {
  const { t, i18n } = useTranslation('hub')
  return (notice: PartnerNotice) => {
    const p = notice.params ?? {}
    if (notice.type === 'message') return { title: p.title ?? '', text: (p.body ?? '').split('\n')[0] }
    const amount = Math.abs(p.amount ?? 0)
    const key = (notice.type === 'campaignResult' || notice.type === 'batchResult') && p.result ? `${notice.type}_${p.result}` : notice.type === 'productShipped' && !p.trackingNo ? 'productShipped_notrack' : notice.type === 'idle' ? `idle${p.step ?? 1}` : notice.type
    const ar = i18n.language === 'ar'
    const name = ar ? p.titleAr || p.nameAr || p.titleEn || p.nameEn : p.titleEn || p.nameEn || p.titleAr || p.nameAr
    const items = (p.items ?? []).map((i) => (ar ? i.nameAr || i.nameEn : i.nameEn || i.nameAr)).filter(Boolean).join(ar ? '، ' : ', ')
    const reward = p.rewardType && p.value !== undefined ? rewardText(t, p.rewardType, p.value) : ''
    const what = p.format ? t(`pNews.kind.${p.format}`) : t('pNews.kind.any')
    const label = p.label || t('pNews.kind.task')
    return {
      title: t(`pNews.${key}.title`, { what, label, amount: egp(t, amount), rate: p.rate ?? '', name: name ?? '', number: p.number ?? '', items, reward }),
      text: t(`pNews.${key}.text`, {
        what,
        label,
        deliverBy: p.deliverBy ? formatDay(p.deliverBy, i18n.language) : '',
        count: p.days ?? p.daysLeft ?? num(amount),
        name: name ?? '',
        number: p.number ?? '',
        items,
        tracking: p.trackingNo ?? '',
        code: p.code ?? '',
        rate: p.rate ?? '',
        missing: p.metric ? challengeUnit(t, p.metric, p.missing ?? 0) : egp(t, p.missing ?? 0),
        reward,
        until: p.until ?? p.reservedUntil ? formatDay((p.until ?? p.reservedUntil) as string, i18n.language) : '',
        reason: p.reason ?? '',
        reference: p.reference ?? '',
        note: p.note ?? '',
        month: p.month ? monthLabel(p.month, i18n.language) : '',
        prize: egp(t, p.prize ?? 0),
        amount: egp(t, amount),
        context: p.amount !== undefined && p.amount < 0 ? 'minus' : 'plus',
      }),
    }
  }
}

