// src/components/auth/RegisterForm.tsx
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { register } from '../../api/auth'
import { useToast } from '../../context/ToastContext'
import { ApiError } from '../../lib/api'
import {
  hasFieldErrors,
  validateRegisterFields,
  type RegisterFieldErrors,
} from '../../utils/authValidation'
import { Button } from '../ui/Button'
import { Heading } from '../ui/Heading'
import { InputField } from '../ui/InputField'
import { AuthCard } from './AuthCard'
import { FormMessage } from './FormMessage'
import { PasswordStrength } from './PasswordStrength'
import { SocialLoginButtons } from './SocialLoginButtons'
import { peekReturnTo } from '../../utils/authReturnTo'
import { readInviteRef, saveInviteRef } from '../../lib/invite'
import { getInvite } from '../../api/loyalty'
import { useCart } from '../../context/CartContext'
import { formatCartPrice } from '../../utils/formatProductPrice'
import { SignupPerksCard } from './SignupPerksCard'

const INVITE_CODE_PATTERN = /^[A-Z0-9_-]{3,20}$/

type InviteCheck = { state: 'idle' | 'checking' } | { state: 'valid'; message: string } | { state: 'invalid' }

export function RegisterForm() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const toast = useToast()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({})
  const [loading, setLoading] = useState(false)
  const { rememberCoupon } = useCart()
  const [inviteCode, setInviteCode] = useState(() => readInviteRef() ?? '')
  const [inviteCheck, setInviteCheck] = useState<InviteCheck>({ state: 'idle' })
  const [showInvite, setShowInvite] = useState(() => Boolean(readInviteRef()))

  /** Look the code up so people know right away whether it works and what it gives. */
  async function checkInvite(raw: string): Promise<boolean> {
    const code = raw.trim().toUpperCase()
    if (!code) {
      setInviteCheck({ state: 'idle' })
      return true
    }
    if (!INVITE_CODE_PATTERN.test(code)) {
      setInviteCheck({ state: 'invalid' })
      return false
    }
    setInviteCheck({ state: 'checking' })
    try {
      const response = await getInvite(code)
      const invite = response.data
      if (!invite) throw new Error('missing')
      const discount =
        invite.discountType === 'percentage'
          ? `${invite.discountValue}%`
          : formatCartPrice(invite.discountValue, i18n.language)
      setInviteCheck({
        state: 'valid',
        message: invite.inviterFirstName
          ? t('auth.perks.codeValidNamed', { name: invite.inviterFirstName, discount })
          : t('auth.perks.codeValid', { discount }),
      })
      return true
    } catch {
      setInviteCheck({ state: 'invalid' })
      return false
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    const formData = new FormData(event.currentTarget)
    const name = String(formData.get('name') ?? '').trim()
    const email = String(formData.get('email') ?? '').trim()
    const phone = String(formData.get('phone') ?? '').trim()
    const nextPassword = String(formData.get('password') ?? '')

    const nextFieldErrors = validateRegisterFields(
      { name, email, phone, password: nextPassword },
      t,
    )
    setFieldErrors(nextFieldErrors)
    if (hasFieldErrors(nextFieldErrors)) return

    const code = inviteCode.trim().toUpperCase()
    if (code && inviteCheck.state !== 'valid' && !(await checkInvite(code))) return

    setLoading(true)

    try {
      await register({
        name,
        email,
        phone,
        password: nextPassword,
        ref: code || readInviteRef() || undefined,
        locale: i18n.language.startsWith('en') ? 'en' : 'ar',
      })
      if (code) {
        // Same as arriving through an invite link: the discount waits for the first order.
        saveInviteRef(code)
        rememberCoupon(code)
      }
      const successMessage = t('auth.register.successMessageRewards')
      toast.success(t('auth.register.successTitle'), successMessage)
      // Keep the checkout return path (stored in sessionStorage) for the login step.
      navigate('/login', {
        replace: true,
        state: { message: successMessage, from: peekReturnTo() ?? undefined },
      })
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message === 'Email already in use'
            ? t('auth.validation.emailTaken')
            : err.message === 'This email address does not exist'
              ? t('auth.validation.emailNotReal')
              : err.message
          : t('auth.register.failedFallback')
      setError(message)
      toast.error(t('auth.register.failedTitle'), message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthCard activeTab="signup" imagePosition="left">
      <header className="mb-6 sm:mb-8">
        <Heading variant="page-lg" className="auth-title">{t('auth.register.title')}</Heading>
        <p className="mt-2 font-serif text-base sm:text-xl text-secondary-text">
          {t('auth.register.subtitle')}
        </p>
      </header>

      {error && <div className="mb-4"><FormMessage message={error} /></div>}

      <form className="space-y-4 sm:space-y-5" onSubmit={handleSubmit} noValidate>
        <InputField
          label={t('auth.register.fullName')}
          type="text"
          name="name"
          autoComplete="name"
          placeholder={t('auth.register.namePlaceholder')}
          required
          error={fieldErrors.name}
          onChange={() => setFieldErrors((prev) => ({ ...prev, name: undefined }))}
        />

        <InputField
          label={t('auth.fields.email')}
          type="email"
          name="email"
          autoComplete="email"
          placeholder={t('auth.fields.emailPlaceholder')}
          required
          error={fieldErrors.email}
          onChange={() => setFieldErrors((prev) => ({ ...prev, email: undefined }))}
        />

        <InputField
          label={t('auth.register.phone')}
          type="tel"
          name="phone"
          autoComplete="tel"
          placeholder={t('auth.register.phonePlaceholder')}
          inputMode="tel"
          required
          error={fieldErrors.phone}
          onChange={() => setFieldErrors((prev) => ({ ...prev, phone: undefined }))}
        />

        <div className="space-y-2">
          <InputField
            label={t('auth.register.createPassword')}
            type="password"
            name="password"
            autoComplete="new-password"
            placeholder={t('auth.fields.passwordPlaceholder')}
            showPasswordToggle
            required
            minLength={8}
            value={password}
            error={fieldErrors.password}
            onChange={(e) => {
              setPassword(e.target.value)
              setFieldErrors((prev) => ({ ...prev, password: undefined }))
            }}
          />
          <PasswordStrength password={password} />
        </div>

        {showInvite ? (
          <div className="space-y-1.5">
            <InputField
              label={t('auth.perks.codeLabel')}
              type="text"
              name="inviteCode"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              dir="ltr"
              placeholder={t('auth.perks.codePlaceholder')}
              maxLength={20}
              value={inviteCode}
              error={inviteCheck.state === 'invalid' ? t('auth.perks.codeInvalid') : undefined}
              onChange={(e) => {
                setInviteCode(e.target.value.toUpperCase())
                setInviteCheck({ state: 'idle' })
              }}
              onBlur={(e) => void checkInvite(e.target.value)}
            />
            {inviteCheck.state === 'valid' ? (
              <p className="text-xs font-medium text-support-success" role="status">
                {inviteCheck.message}
              </p>
            ) : inviteCheck.state === 'checking' ? (
              <p className="text-xs text-secondary-text" role="status">
                {t('auth.perks.codeChecking')}
              </p>
            ) : null}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowInvite(true)}
            className="text-sm font-medium text-link hover:text-link-hover"
          >
            {t('auth.perks.haveCode')}
          </button>
        )}

        <Button type="submit" fullWidth pill className="h-14 sm:h-[65px]" disabled={loading}>
          {loading ? t('auth.register.submitting') : t('auth.register.submit')}
        </Button>

        <SocialLoginButtons disabled={loading} />
      </form>

      <SignupPerksCard className="mt-6" />

      <p className="mt-4 text-center text-sm text-secondary-text">
        {t('auth.register.hasAccount')}{' '}
        <Link to="/login" className="font-medium text-link hover:text-link-hover">
          {t('auth.register.loginHere')}
        </Link>
      </p>
    </AuthCard>
  )
}
