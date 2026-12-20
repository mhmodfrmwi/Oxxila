// Partner login and passwords. The account is the store account; only the door is different.
import { Clock, Mail, MessageCircle, Search } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { forgotPassword, resetPassword, setFirstPassword } from '../../api/auth'
import { resendPartnerAccess } from '../../api/partnerHub'
import { AuthGate } from '../../components/partners/AuthGate'
import { PhotoSplit, StorePage } from '../../components/partners/StorePage'
import { Field, IconRow, PasswordField, PButton, WhatsAppLink } from '../../components/partners/ui'
import {
  PARTNERS_APP_PATH,
  PARTNERS_APPLY_PATH,
  PARTNERS_FORGOT_PATH,
  PARTNERS_LOGIN_PATH,
  PARTNERS_NEW_PASSWORD_PATH,
  PARTNERS_RESEND_PATH,
  PARTNERS_WELCOME_PATH,
} from '../../config/routes'
import { useAuth } from '../../context/AuthContext'
import { usePartnerProgram } from '../../hooks/usePartnerProgram'
import { ApiError } from '../../lib/api'
import { isValidEmail } from '../../utils/authValidation'
import { discountLabel, hubError } from '../../utils/partnerHub'
import { isAdminRole } from '../../utils/postLoginRedirect'

const strongEnough = (password: string) => password.length >= 8 && /\d/.test(password)

interface LoginState {
  from?: string
  sessionExpired?: boolean
  passwordSaved?: boolean
}

export function PartnerLoginPage() {
  const { t, i18n } = useTranslation('hub')
  const { login, isAuthenticated, user } = useAuth()
  const { program } = usePartnerProgram()
  const [state] = useState(useLocation().state as LoginState | null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string>(state?.sessionExpired ? t('login.sessionExpired') : '')
  const [expired, setExpired] = useState(false)
  const [note, setNote] = useState(state?.passwordSaved ? t('login.passwordSaved') : '')
  const [busy, setBusy] = useState(false)
  const admin = isAuthenticated && isAdminRole(user?.role)

  if (isAuthenticated && !admin) {
    const from = state?.from?.startsWith(PARTNERS_APP_PATH) ? state.from : PARTNERS_APP_PATH
    return <Navigate to={user?.mustChangePassword ? PARTNERS_NEW_PASSWORD_PATH : from} replace />
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setNote('')
    setExpired(false)
    if (!isValidEmail(email.trim()) || !password) return setError(t('login.wrong'))
    setError('')
    setBusy(true)
    try {
      await login({ email: email.trim(), password })
    } catch (err) {
      if (err instanceof ApiError && err.code === 'TEMP_PASSWORD_EXPIRED') setExpired(true)
      else if (err instanceof ApiError && (err.statusCode === 401 || err.statusCode === 400)) setError(t('login.wrong'))
      else setError(hubError(t, err, i18n.language))
    } finally {
      setBusy(false)
    }
  }

  async function sendNew() {
    setBusy(true)
    try {
      await resendPartnerAccess(email.trim())
      setExpired(false)
      setPassword('')
      setNote(t('login.sentNew'))
    } catch (err) {
      setExpired(false)
      setError(hubError(t, err, i18n.language))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthGate
      code={`SARA${program?.discount.value ?? 10}`}
      ticket={<span>{program ? t('band.off', { discount: discountLabel(t, program.discount) }) : t('login.ticket')}</span>}
      title={t('login.title')}
      lead={t('login.lead')}
    >
      <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-4">
        {admin ? <p role="alert" className="pp-alert">{t('login.admin')}</p> : null}
        {expired ? (
          <div role="alert" className="pp-alert">
            <b className="font-semibold">{t('login.expiredTitle')}</b>
            <p>
              {t('login.expiredText')}{' '}
              <button type="button" disabled={busy} onClick={() => void sendNew()}>{t('login.sendNew')}</button>
            </p>
          </div>
        ) : null}
        {error ? <p role="alert" className="pp-alert">{error}</p> : null}
        {note ? <p role="status" className="pp-alert ok">{note}</p> : null}
        <Field icon={Mail} label={t('apply.email')} type="email" name="email" autoComplete="username" ltr value={email} onChange={(e) => setEmail(e.target.value)} />
        <PasswordField label={t('login.password')} name="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <Link to={PARTNERS_FORGOT_PATH} className="self-start font-semibold">{t('login.forgot')}</Link>
        <PButton type="submit" size="lg" full loading={busy}>{t('login.submit')}</PButton>
      </form>
      <div className="pp-s mt-5 flex flex-col items-center gap-1 border-t border-[var(--pp-line)] pt-4 text-center">
        <p>{t('login.notPartner')} <Link to={PARTNERS_APPLY_PATH} className="font-semibold">{t('login.applyHere')}</Link></p>
        <Link to={PARTNERS_RESEND_PATH}>{t('login.noEmail')}</Link>
      </div>
    </AuthGate>
  )
}

/** Two password boxes with the rules under them; used for the first password and for a forgotten one. */
function PasswordPairForm({ submitLabel, onSave }: { submitLabel: string; onSave: (password: string) => Promise<string> }) {
  const { t } = useTranslation('hub')
  const [password, setPassword] = useState('')
  const [again, setAgain] = useState('')
  const [errors, setErrors] = useState<{ password?: string; again?: string; form?: string }>({})
  const [busy, setBusy] = useState(false)
  const rules = [
    { ok: password.length >= 8, text: t('password.ruleLength') },
    { ok: /\d/.test(password), text: t('password.ruleDigit') },
  ]

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!strongEnough(password)) return setErrors({ password: t('password.weak') })
    if (password !== again) return setErrors({ again: t('password.mismatch') })
    setErrors({})
    setBusy(true)
    const problem = await onSave(password)
    setBusy(false)
    if (problem) setErrors({ form: problem })
  }

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-4">
      {errors.form ? <p role="alert" className="pp-alert">{errors.form}</p> : null}
      <PasswordField label={t('password.new')} autoComplete="new-password" value={password} error={errors.password} onChange={(e) => setPassword(e.target.value)} />
      <PasswordField label={t('password.again')} autoComplete="new-password" value={again} error={errors.again} onChange={(e) => setAgain(e.target.value)} />
      <ul className="flex flex-col gap-1.5">
        {rules.map(({ ok, text }) => (
          <li key={text} className={ok ? 'pp-okc flex items-center gap-2' : 'pp-m flex items-center gap-2'}>
            <span aria-hidden className="w-4 text-center font-semibold">{ok ? '✓' : '•'}</span>{text}
          </li>
        ))}
      </ul>
      <PButton type="submit" size="lg" full loading={busy}>{submitLabel}</PButton>
    </form>
  )
}

/** First login: the temporary password from the email is replaced before anything else opens. */
export function PartnerNewPasswordPage() {
  const { t, i18n } = useTranslation('hub')
  const { isAuthenticated, user, setSession } = useAuth()
  if (!isAuthenticated) return <Navigate to={PARTNERS_LOGIN_PATH} replace />
  if (!user?.mustChangePassword) return <Navigate to={PARTNERS_WELCOME_PATH} replace />
  return (
    <AuthGate title={t('password.newTitle')} lead={t('password.newLead')}>
      <PasswordPairForm
        submitLabel={t('password.save')}
        onSave={async (password) => {
          try {
            const { accessToken, user: next } = (await setFirstPassword(password)).data!
            setSession(accessToken, { ...next, mustChangePassword: undefined })
            return ''
          } catch (error) {
            return hubError(t, error, i18n.language)
          }
        }}
      />
    </AuthGate>
  )
}

export function PartnerResetPasswordPage() {
  const { t, i18n } = useTranslation('hub')
  const { token = '' } = useParams()
  const navigate = useNavigate()
  const [badLink, setBadLink] = useState(false)
  return (
    <AuthGate title={t('password.newTitle')} lead={t('password.newLead')}>
      {badLink ? (
        <p role="alert" className="pp-alert">
          {t('password.badLink')} <Link to={PARTNERS_FORGOT_PATH}>{t('password.askNew')}</Link>
        </p>
      ) : (
        <PasswordPairForm
          submitLabel={t('password.saveReset')}
          onSave={async (password) => {
            try {
              await resetPassword(token, { newPassword: password, confirmPassword: password })
              navigate(PARTNERS_LOGIN_PATH, { replace: true, state: { passwordSaved: true } satisfies LoginState })
              return ''
            } catch (error) {
              if (error instanceof ApiError && error.statusCode === 400) {
                setBadLink(true)
                return ''
              }
              return hubError(t, error, i18n.language)
            }
          }}
        />
      )}
    </AuthGate>
  )
}

/** Seconds left before the same email can be sent again. */
function useCooldown(seconds: number) {
  const [left, setLeft] = useState(0)
  useEffect(() => {
    if (left <= 0) return
    const timer = window.setTimeout(() => setLeft(left - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [left])
  return [left, () => setLeft(seconds)] as const
}

function useEmailSender(send: (email: string) => Promise<unknown>) {
  const { t, i18n } = useTranslation('hub')
  const { user } = useAuth()
  const [email, setEmail] = useState(user?.email ?? '')
  const [error, setError] = useState('')
  const [sentTo, setSentTo] = useState('')
  const [busy, setBusy] = useState(false)
  const [left, startCooldown] = useCooldown(60)

  async function submit(event?: FormEvent) {
    event?.preventDefault()
    if (busy || left) return
    const to = email.trim()
    if (!isValidEmail(to)) return setError(t('apply.errors.email'))
    setError('')
    setBusy(true)
    try {
      await send(to)
      setSentTo(to)
      startCooldown()
    } catch (err) {
      setError(hubError(t, err, i18n.language))
    } finally {
      setBusy(false)
    }
  }
  return { email, setEmail, error, sentTo, busy, left, submit }
}

export function PartnerForgotPage() {
  const { t } = useTranslation('hub')
  const form = useEmailSender((email) => forgotPassword(email, 'partners'))
  const sent = Boolean(form.sentTo)
  return (
    <AuthGate
      title={t(sent ? 'forgot.sentTitle' : 'forgot.title')}
      lead={sent ? t('forgot.sentLead', { email: form.sentTo }) : t('forgot.lead')}
    >
      <form onSubmit={(event) => void form.submit(event)} noValidate className="flex flex-col gap-4">
        {sent ? (
          form.error ? <p role="alert" className="pp-alert">{form.error}</p> : null
        ) : (
          <Field icon={Mail} label={t('apply.email')} type="email" autoComplete="username" ltr value={form.email} error={form.error} onChange={(e) => form.setEmail(e.target.value)} />
        )}
        <PButton type="submit" size="lg" full kind={sent ? 'l' : 'p'} loading={form.busy} disabled={form.left > 0}>
          {form.left ? t('resend.nextIn', { seconds: form.left }) : t(sent ? 'forgot.again' : 'forgot.send')}
        </PButton>
        <Link to={PARTNERS_LOGIN_PATH} className="self-center font-semibold">{t('forgot.back')}</Link>
      </form>
    </AuthGate>
  )
}

/** "The email didn't arrive." The answer is the same whether or not the email belongs to a partner. */
export function PartnerResendPage() {
  const { t } = useTranslation('hub')
  const form = useEmailSender(resendPartnerAccess)
  return (
    <StorePage>
      <PhotoSplit photo="drop" position="50% 40%">
        <h1 className="pp-h1">{t('resend.title')}</h1>
        <ul className="pp-lines mt-3 mb-5">
          <IconRow icon={Search} title={t('resend.spam')} text={t('resend.spamText')} />
          <IconRow icon={Mail} title={t('resend.check')} text={t('resend.checkText')} />
          <IconRow icon={Clock} title={t('resend.wait')} text={t('resend.waitText')} />
        </ul>
        <form onSubmit={(event) => void form.submit(event)} noValidate className="flex flex-col gap-4">
          <Field icon={Mail} label={t('resend.email')} type="email" autoComplete="email" ltr value={form.email} error={form.error} onChange={(e) => form.setEmail(e.target.value)} />
          {form.sentTo && !form.error ? <p role="status" className="pp-alert ok">{t('resend.sent')}</p> : null}
          <div className="flex flex-wrap gap-2.5 max-sm:flex-col">
            <PButton type="submit" loading={form.busy} disabled={form.left > 0}>
              {form.left ? t('resend.nextIn', { seconds: form.left }) : t('resend.send')}
            </PButton>
            <WhatsAppLink className="pp-b l"><MessageCircle size={18} strokeWidth={1.7} aria-hidden />{t('help.whatsappShort')}</WhatsAppLink>
          </div>
        </form>
      </PhotoSplit>
    </StorePage>
  )
}
