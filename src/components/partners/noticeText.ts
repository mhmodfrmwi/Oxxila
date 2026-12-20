// What a notification says and where it leads.
import { useTranslation } from 'react-i18next'
import { PARTNERS_APP_PATH, PARTNERS_LEVELS_PATH, PARTNERS_MONEY_PATH, PARTNERS_NOTIFICATIONS_PATH } from '../../config/routes'
import type { PartnerNotice } from '../../types/partnerHub'
import { egp, num } from '../../utils/partnerDash'
import { formatDay } from '../../utils/partnerHub'

/** Where a line leads when it is opened. */
export function noticePath(notice: PartnerNotice) {
  switch (notice.type) {
    case 'message': return `${PARTNERS_NOTIFICATIONS_PATH}/${notice._id}`
    case 'levelUp': case 'levelWarn': case 'levelDown': return PARTNERS_LEVELS_PATH
    case 'withdrawalPaid': case 'withdrawalRejected': case 'adjustment': return PARTNERS_MONEY_PATH
    default: return PARTNERS_APP_PATH
  }
}

export function useNoticeText() {
  const { t, i18n } = useTranslation('hub')
  return (notice: PartnerNotice) => {
    const p = notice.params
    if (notice.type === 'message') return { title: p.title ?? '', text: (p.body ?? '').split('\n')[0] }
    const amount = Math.abs(p.amount ?? 0)
    return {
      title: t(`pNews.${notice.type}.title`, { amount: egp(t, amount), rate: p.rate ?? '' }),
      text: t(`pNews.${notice.type}.text`, {
        code: p.code ?? '',
        rate: p.rate ?? '',
        missing: egp(t, p.missing ?? 0),
        until: p.until ? formatDay(p.until, i18n.language) : '',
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

