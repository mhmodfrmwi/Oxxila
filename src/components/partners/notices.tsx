// One line of the partner's notifications, in the bell and on the notifications page.
import { ArrowDownRight, ArrowUpRight, Ban, Banknote, CalendarClock, CircleCheck, Clapperboard, Film, Gift, Link2, MapPin, Megaphone, MessageCircle, PartyPopper, PencilLine, ScrollText, Truck, TrendingDown, TrendingUp, Trophy, Wallet, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { cn } from '../../lib/cn'
import type { PartnerNotice, PartnerNoticeType } from '../../types/partnerHub'
import { egp } from '../../utils/partnerDash'
import { formatAgo } from '../../utils/partnerHub'
import { noticePath, useNoticeText } from './noticeText'

const ICONS: Record<PartnerNoticeType, LucideIcon> = {
  accepted: PartyPopper,
  levelUp: TrendingUp,
  levelWarn: TrendingDown,
  levelDown: ArrowDownRight,
  suspended: Ban,
  reactivated: CircleCheck,
  withdrawalPaid: Banknote,
  withdrawalRejected: Wallet,
  adjustment: ArrowUpRight,
  message: MessageCircle,
  campaignNew: Megaphone,
  batchOpen: Megaphone,
  campaignInvite: Megaphone,
  batchInvite: Megaphone,
  campaignResult: PartyPopper,
  batchResult: PartyPopper,
  giftSent: Gift,
  addressNeeded: MapPin,
  productShipped: Truck,
  campaignPaid: Banknote,
  challengeWon: Trophy,
  contentFound: Clapperboard,
  contentApproved: CircleCheck,
  contentChanges: PencilLine,
  contentRejected: Ban,
  deliveryReminder: CalendarClock,
  deliveryLate: CalendarClock,
  extensionAdded: CalendarClock,
  problemAnswered: MessageCircle,
  metaDown: Link2,
  originalAsked: Film,
  contestWon: Trophy,
  termsUpdated: ScrollText,
}

export function NoticeRow({ notice, onOpen }: { notice: PartnerNotice; onOpen?: (notice: PartnerNotice) => void }) {
  const { t, i18n } = useTranslation('hub')
  const words = useNoticeText()
  const { title, text } = words(notice)
  const Icon = ICONS[notice.type] ?? MessageCircle
  const label = notice.type === 'adjustment' && (notice.params?.amount ?? 0) < 0 ? t('pNews.adjustment.minusTitle', { amount: egp(t, Math.abs(notice.params?.amount ?? 0)) }) : title
  return (
    <Link to={noticePath(notice)} onClick={() => onOpen?.(notice)} className={cn('pp-plain flex items-start gap-3 px-[18px] py-3 no-underline', !notice.read && 'bg-[var(--pp-tint)]')}>
      <span className="pp-ti"><Icon size={18} strokeWidth={1.8} aria-hidden /></span>
      <span className="min-w-0 flex-1">
        <b className={cn('block', notice.read ? 'font-medium' : 'font-semibold')}>{label}</b>
        {text ? <span className="pp-m pp-s block [overflow-wrap:anywhere]">{text}</span> : null}
      </span>
      <span className="flex flex-none flex-col items-end gap-2">
        <time dateTime={notice.createdAt} className="pp-m text-xs whitespace-nowrap">{formatAgo(notice.createdAt, i18n.language)}</time>
        {notice.read ? null : <span className="pp-dot" role="img" aria-label={t('pNews.new')} />}
      </span>
    </Link>
  )
}
