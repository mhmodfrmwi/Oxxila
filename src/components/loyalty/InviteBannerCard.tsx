// src/components/loyalty/InviteBannerCard.tsx
import { Gift, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { REGISTER_PATH } from '../../config/routes'
import { cn } from '../../lib/cn'
import type { InviteInfo } from '../../types/loyalty'
import { formatCartPrice } from '../../utils/formatProductPrice'
import { focusRingClasses } from '../ui/interactionStyles'

interface InviteBannerCardProps {
  invite: InviteInfo
  /** Show the "Create account" button (signed-out visitors). */
  showCta: boolean
  onClose: () => void
}

/** "Sara gave you 10% off" card shown to someone who opened an invite link. */
export function InviteBannerCard({ invite, showCta, onClose }: InviteBannerCardProps) {
  const { t, i18n } = useTranslation()
  const discount =
    invite.discountType === 'percentage'
      ? `${invite.discountValue}%`
      : formatCartPrice(invite.discountValue, i18n.language)

  return (
    <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#7b65fb] via-[#9886ff] to-[#c084fc] p-[1px] shadow-2xl">
      <div className="flex items-start gap-3 rounded-[calc(1.5rem-1px)] bg-card/95 p-4 backdrop-blur">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7b65fb] to-[#c084fc] text-white">
          <Gift size={20} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-serif text-base text-primary-text">
            {invite.inviterFirstName
              ? t('loyalty.invite.titleNamed', { name: invite.inviterFirstName, discount })
              : t('loyalty.invite.title', { discount })}
          </p>
          <p className="mt-1 text-xs text-secondary-text">
            {t('loyalty.invite.body', { code: invite.code })}
            {invite.minOrderAmount > 0 &&
              ` ${t('loyalty.invite.minOrder', { amount: formatCartPrice(invite.minOrderAmount, i18n.language) })}`}
          </p>
          {showCta && (
            <Link
              to={REGISTER_PATH}
              onClick={onClose}
              className={cn('mt-3 inline-flex rounded-full bg-button-primary px-4 py-2 text-xs text-on-emphasis hover:bg-button-primary-hover', focusRingClasses)}
            >
              {t('loyalty.invite.cta')}
            </Link>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('loyalty.invite.dismiss')}
          className={cn('flex size-8 shrink-0 items-center justify-center rounded-full text-secondary-text hover:bg-input', focusRingClasses)}
        >
          <X size={16} aria-hidden />
        </button>
      </div>
    </div>
  )
}
