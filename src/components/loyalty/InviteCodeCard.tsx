// src/components/loyalty/InviteCodeCard.tsx
import { Check, Copy, Link2, Share2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../lib/cn'
import type { LoyaltyRules, MyLoyalty } from '../../types/loyalty'
import { formatCartPrice } from '../../utils/formatProductPrice'
import { focusRingClasses } from '../ui/interactionStyles'

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden>
      <path d="M17.47 14.38c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.06 2.88 1.21 3.08c.15.2 2.09 3.2 5.07 4.48.71.31 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.09 1.75-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.43 9.88-9.88 9.88m8.41-18.29A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.33.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.31-1.65a11.88 11.88 0 0 0 5.68 1.44h.01c6.55 0 11.89-5.33 11.89-11.89 0-3.18-1.24-6.16-3.49-8.41" />
    </svg>
  )
}

interface InviteCodeCardProps {
  referral: NonNullable<MyLoyalty['referral']>
  rules: LoyaltyRules
  className?: string
}

/** Big, prominent invite code with copy / share actions (rewards page + Settings → Invite). */
export function InviteCodeCard({ referral, rules, className }: InviteCodeCardProps) {
  const { t, i18n } = useTranslation()
  const [copied, setCopied] = useState<'code' | 'link' | null>(null)
  const discount =
    referral.discountType === 'percentage'
      ? `${referral.discountValue}%`
      : formatCartPrice(referral.discountValue, i18n.language)
  const shareText = t('loyalty.inviteCard.shareText', { code: referral.code, discount, link: referral.link })
  const maxPoints = Math.max(rules.firstOrderPoints, rules.repeatCustomerPoints)

  async function copy(kind: 'code' | 'link') {
    try {
      await navigator.clipboard.writeText(kind === 'code' ? referral.code : referral.link)
      setCopied(kind)
      window.setTimeout(() => setCopied(null), 1800)
    } catch {
      /* clipboard blocked — the text is visible to copy by hand */
    }
  }

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Oxxila', text: shareText, url: referral.link })
        return
      } catch {
        /* cancelled */
      }
    }
    void copy('link')
  }

  const action = cn(
    'inline-flex min-h-10 items-center justify-center gap-2 rounded-full px-4 text-sm transition-colors',
    focusRingClasses,
  )

  return (
    <section
      data-tour="invite-card"
      aria-labelledby="invite-card-title"
      className={cn(
        'relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#6d55f0] via-[#8b74ff] to-[#c084fc] p-[1px] shadow-lg',
        className,
      )}
    >
      <div className="relative rounded-[calc(1.5rem-1px)] bg-gradient-to-br from-[#2a2147] to-[#1d1836] p-5 text-white sm:p-6">
        <div aria-hidden className="pointer-events-none absolute -end-10 -top-10 size-40 rounded-full bg-[#c084fc]/25 blur-3xl" />
        <p id="invite-card-title" className="text-xs uppercase tracking-[0.12em] text-[#c4b5fd]">
          {t('loyalty.inviteCard.label')}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <p
            dir="ltr"
            className="rounded-2xl border-2 border-dashed border-[#a78bfa]/70 bg-white/5 px-5 py-2.5 font-mono text-3xl font-bold tracking-[0.2em] sm:text-4xl"
          >
            {referral.code}
          </p>
          <button
            type="button"
            onClick={() => void copy('code')}
            className={cn(action, 'bg-white text-[#2a2147] hover:bg-white/90')}
          >
            {copied === 'code' ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
            {copied === 'code' ? t('loyalty.inviteCard.copied') : t('loyalty.inviteCard.copyCode')}
          </button>
        </div>

        <p className="mt-4 text-sm leading-6 text-white/85">
          {t('loyalty.inviteCard.terms', { discount, points: maxPoints })}
          {referral.minOrderAmount > 0 &&
            ` ${t('loyalty.inviteCard.minOrder', { amount: formatCartPrice(referral.minOrderAmount, i18n.language) })}`}
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" onClick={() => void copy('link')} className={cn(action, 'border border-white/25 hover:bg-white/10')}>
            {copied === 'link' ? <Check size={16} aria-hidden /> : <Link2 size={16} aria-hidden />}
            {copied === 'link' ? t('loyalty.inviteCard.copied') : t('loyalty.inviteCard.copyLink')}
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(action, 'bg-[#25d366] text-[#0b2b17] hover:bg-[#2ee173]')}
          >
            <WhatsAppIcon />
            {t('loyalty.inviteCard.whatsapp')}
          </a>
          <button type="button" onClick={() => void share()} className={cn(action, 'border border-white/25 hover:bg-white/10')}>
            <Share2 size={16} aria-hidden />
            {t('loyalty.inviteCard.share')}
          </button>
        </div>
        <p dir="ltr" className="mt-3 truncate text-xs text-white/50">
          {referral.link}
        </p>

        {referral.stats && referral.stats.orders > 0 && (
          <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-white/10 pt-4 text-center">
            <div>
              <dt className="text-[11px] text-white/60">{t('loyalty.inviteCard.stats.uses')}</dt>
              <dd className="font-serif text-xl tabular-nums">{referral.stats.orders}</dd>
            </div>
            <div>
              <dt className="text-[11px] text-white/60">{t('loyalty.inviteCard.stats.friends')}</dt>
              <dd className="font-serif text-xl tabular-nums">{referral.stats.uniqueBuyers}</dd>
            </div>
            <div>
              <dt className="text-[11px] text-white/60">{t('loyalty.inviteCard.stats.points')}</dt>
              <dd className="font-serif text-xl tabular-nums">
                {referral.stats.pointsConfirmed}
                {referral.stats.pointsPending > 0 && (
                  <span className="text-xs text-white/60"> +{referral.stats.pointsPending}</span>
                )}
              </dd>
            </div>
          </dl>
        )}
      </div>
    </section>
  )
}
