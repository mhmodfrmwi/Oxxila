// src/components/auth/SignupPerksCard.tsx
import { Gift, Sparkles, Ticket } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useSignupPerks } from '../../hooks/useSignupPerks'
import { cn } from '../../lib/cn'
import { focusRingClasses } from '../ui/interactionStyles'

/**
 * "What you get for signing up" on the register page: the welcome points and, when invites
 * are on, the first-order discount an invite code gives. Hidden while loading or when the
 * loyalty program is switched off.
 */
export function SignupPerksCard({ className }: { className?: string }) {
  const { t } = useTranslation()
  const { points, inviteDiscount } = useSignupPerks()
  if (points <= 0 && !inviteDiscount) return null

  return (
    <section
      aria-label={t('auth.perks.aria')}
      className={cn(
        'overflow-hidden rounded-3xl border border-accent/20 bg-gradient-to-br from-accent/10 via-accent/5 to-transparent',
        className,
      )}
    >
      {points > 0 ? (
        <div className="flex items-center gap-3 p-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7b65fb] to-[#b78cff] text-white shadow-[0_8px_18px_-8px_rgba(123,101,251,0.8)]">
            <Gift size={20} aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-display text-base font-semibold text-primary-text">
              {t('auth.perks.pointsTitle', { count: points })}
            </span>
            <span className="mt-0.5 block text-xs leading-relaxed text-secondary-text">
              {t('auth.perks.pointsBody')}
            </span>
          </span>
        </div>
      ) : null}
      {inviteDiscount ? (
        <div
          className={cn(
            'flex items-center gap-3 px-4 py-3',
            points > 0 && 'border-t border-dashed border-accent/25',
          )}
        >
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-support-success/15 text-support-success">
            <Ticket size={19} aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-primary-text">
              {t('auth.perks.inviteTitle', { discount: inviteDiscount })}
            </span>
            <span className="mt-0.5 block text-xs leading-relaxed text-secondary-text">
              {t('auth.perks.inviteBody')}
            </span>
          </span>
        </div>
      ) : null}
    </section>
  )
}

/** One line under the login form: "No account? Sign up and get 50 points". */
export function SignupPerksHint({ className }: { className?: string }) {
  const { t } = useTranslation()
  const { points } = useSignupPerks()
  if (points <= 0) return null
  return (
    <Link
      to="/register"
      className={cn(
        'group flex items-center gap-3 rounded-2xl border border-accent/20 bg-accent/5 px-4 py-3 text-start transition-colors hover:bg-accent/10',
        focusRingClasses,
        className,
      )}
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#7b65fb] to-[#b78cff] text-white">
        <Sparkles size={17} aria-hidden />
      </span>
      <span className="min-w-0 flex-1 text-sm">
        <span className="block font-semibold text-primary-text">{t('auth.perks.loginTitle', { count: points })}</span>
        <span className="block text-xs text-secondary-text">{t('auth.perks.loginBody')}</span>
      </span>
    </Link>
  )
}
