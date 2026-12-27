// The application, inside the store account: a new one, or changes to one that is still waiting.
import { BadgePercent, CalendarDays, Clapperboard, Lightbulb, Link2, Loader2, Mail, Map, MapPin, MapPinned, Palette, Send, ShoppingBag, Sparkles, Stethoscope, TicketPercent, UserRound, Users, Video, type LucideIcon } from 'lucide-react'
import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { AuthUser } from '../../../api/auth'
import { applyToPartners, updatePartnerApplication } from '../../../api/partnerHub'
import { ApiError } from '../../../lib/api'
import { cn } from '../../../lib/cn'
import { APPLICATION_FOLLOWERS, APPLICATION_INTERESTS, type ApplicationInterest, type PartnerApplicationPayload } from '../../../types/partnerHub'
import { cleanEmail, suggestEmail } from '../../../utils/emailAddress'
import { isValidEmail } from '../../../utils/authValidation'
import { GOVERNORATES, hubError, isEgyptMobile, isPlaceholderEmail, mobileDigits } from '../../../utils/partnerHub'
import { TermsDialog } from '../TermsDialog'
import { Box, FacebookIcon, InstagramIcon, Notice, TikTokIcon, WhatsAppIcon } from './parts'

type Values = Omit<PartnerApplicationPayload, 'locale'>
type Errors = Partial<Record<keyof Values, string>>
export type ApplicationAnswers = Omit<Values, 'acceptTerms'>

const INTEREST_ICON: Record<ApplicationInterest, LucideIcon> = {
  ugc: Video,
  affiliate: BadgePercent,
  sales: ShoppingBag,
  design: Palette,
  medical: Stethoscope,
  events: CalendarDays,
  expansion: MapPinned,
}

const inputClass =
  'h-12 w-full rounded-[var(--pp-r2,14px)] border border-transparent bg-input px-4 text-[15px] text-primary-text outline-none transition-colors placeholder:text-placeholder-text focus:border-accent aria-[invalid=true]:border-support-error'

export function ApplicationForm({ user, initial, editing = false, onDone, onCancel }: {
  user: AuthUser
  /** The answers of the last application: changed while it waits, or a start for the next one. */
  initial?: Partial<ApplicationAnswers>
  editing?: boolean
  onDone: () => void
  onCancel?: () => void
}) {
  const { t, i18n } = useTranslation('hub')
  const arabic = i18n.language.startsWith('ar')
  // We answer on the account's own address. Accounts without a usable one are asked for it.
  const accountEmail = isPlaceholderEmail(user.email) || !isValidEmail(cleanEmail(user.email)) || suggestEmail(user.email) ? '' : user.email
  const [values, setValues] = useState<Values>(() => ({
    name: user.name ?? '',
    whatsapp: user.phone ?? '',
    governorate: '',
    instagram: '',
    facebook: '',
    bestContent: '',
    interests: [],
    area: '',
    tiktok: '',
    followers: '',
    contentType: '',
    ideas: '',
    ...initial,
    email: accountEmail || initial?.email || '',
    acceptTerms: editing,
  }))
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState('')
  const [sending, setSending] = useState(false)
  const [termsOpen, setTermsOpen] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)

  function set<K extends keyof Values>(key: K, value: Values[K]) {
    setValues((v) => ({ ...v, [key]: value }))
    const cleared: Errors = key === 'facebook' ? { instagram: undefined } : { [key]: undefined }
    setErrors((e) => ({ ...e, ...cleared }))
    setFormError('')
  }
  const text = (key: 'name' | 'email' | 'whatsapp' | 'instagram' | 'facebook' | 'tiktok' | 'bestContent' | 'area' | 'contentType') => ({
    value: values[key],
    'aria-invalid': errors[key] ? true : undefined,
    onChange: (event: { target: { value: string } }) => set(key, event.target.value),
  })

  function check(): Errors {
    const found: Errors = {}
    if (values.name.trim().length < 2) found.name = t('apply.errors.name')
    const better = suggestEmail(values.email)
    if (!isValidEmail(cleanEmail(values.email))) found.email = t('apply.errors.email')
    else if (better) found.email = t('apply.errors.emailTypo', { email: better })
    if (!isEgyptMobile(values.whatsapp)) found.whatsapp = t('apply.errors.whatsapp')
    if (!values.governorate) found.governorate = t('apply.errors.governorate')
    if (!values.instagram.trim() && !values.facebook.trim()) found.instagram = t('apply.errors.social')
    if (values.bestContent.trim().length < 4) found.bestContent = t('apply.errors.best')
    if (!values.acceptTerms) found.acceptTerms = t('apply.errors.terms')
    return found
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (sending) return
    const found = check()
    setErrors(found)
    if (Object.keys(found).length) {
      setFormError(t('apply.check'))
      window.requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }
    setFormError('')
    setSending(true)
    try {
      const payload: PartnerApplicationPayload = { ...values, whatsapp: mobileDigits(values.whatsapp), locale: arabic ? 'ar' : 'en' }
      await (editing ? updatePartnerApplication(payload) : applyToPartners(payload))
      onDone()
    } catch (error) {
      // 400 without a code: the API refused a field this form let through.
      const fieldRefused = error instanceof ApiError && error.statusCode === 400 && !error.code
      setFormError(fieldRefused ? t('apply.check') : hubError(t, error, i18n.language))
    } finally {
      setSending(false)
    }
  }

  const choose = (interest: ApplicationInterest) =>
    set('interests', values.interests.includes(interest) ? values.interests.filter((x) => x !== interest) : [...values.interests, interest])

  return (
    <form ref={formRef} onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-4">
      <Box title={`1. ${t('track.sections.interests')}`} hint={t('track.sections.interestsHint')}>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3" role="group" aria-label={t('track.sections.interests')}>
          {APPLICATION_INTERESTS.map((id) => {
            const Icon = INTEREST_ICON[id]
            const on = values.interests.includes(id)
            return (
              <button
                key={id}
                type="button"
                aria-pressed={on}
                onClick={() => choose(id)}
                className={cn(
                  'flex min-h-12 items-center justify-center gap-2 rounded-[var(--pp-r3,20px)] border px-3 py-2.5 text-center text-[13.5px] font-medium leading-snug transition-colors',
                  on ? 'border-accent bg-accent/12 font-semibold text-accent' : 'border-transparent bg-input text-primary-text hover:border-accent/40',
                )}
              >
                <Icon size={17} strokeWidth={1.9} aria-hidden className={cn('shrink-0', on ? 'text-accent' : 'text-accent/80')} />
                {t(`apply.interests.${id}`)}
              </button>
            )
          })}
        </div>
      </Box>

      <Box title={`2. ${t('track.sections.contact')}`}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field icon={<UserRound size={15} aria-hidden />} label={t('apply.name')} error={errors.name}>
            {(id) => <input id={id} className={inputClass} autoComplete="name" maxLength={60} placeholder={t('apply.namePlaceholder')} {...text('name')} />}
          </Field>
          <Field icon={<WhatsAppIcon size={15} className="text-[#25d366]" />} label={t('apply.whatsapp')} error={errors.whatsapp}>
            {(id) => <input id={id} className={inputClass} type="tel" dir="ltr" autoComplete="tel" placeholder="01X XXXX XXXX" {...text('whatsapp')} />}
          </Field>
          {accountEmail ? null : (
            <Field icon={<Mail size={15} aria-hidden />} label={t('apply.email')} error={errors.email} wide>
              {(id) => <input id={id} className={inputClass} type="email" dir="ltr" autoComplete="email" placeholder="name@example.com" {...text('email')} />}
            </Field>
          )}
          <Field icon={<MapPin size={15} aria-hidden />} label={t('apply.governorate')} error={errors.governorate}>
            {(id) => (
              <select id={id} className={inputClass} value={values.governorate} aria-invalid={errors.governorate ? true : undefined} onChange={(event) => set('governorate', event.target.value)}>
                <option value="" disabled>{t('apply.choose')}</option>
                {GOVERNORATES.map(([ar, en]) => <option key={ar} value={ar}>{arabic ? ar : en}</option>)}
              </select>
            )}
          </Field>
          <Field icon={<Map size={15} aria-hidden />} label={t('apply.area')} optional>
            {(id) => <input id={id} className={inputClass} maxLength={80} placeholder={t('apply.areaPlaceholder')} {...text('area')} />}
          </Field>
        </div>
      </Box>

      <Box title={`3. ${t('track.sections.social')}`} hint={t('track.sections.socialHint')}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field icon={<InstagramIcon size={14} className="text-[#e1306c]" />} label={t('apply.instagram')} error={errors.instagram}>
            {(id) => <input id={id} className={inputClass} dir="ltr" maxLength={200} placeholder="https://instagram.com/username" {...text('instagram')} />}
          </Field>
          <Field icon={<FacebookIcon size={14} className="text-[#1877f2]" />} label={t('apply.facebook')}>
            {(id) => <input id={id} className={inputClass} dir="ltr" maxLength={300} placeholder="https://facebook.com/username" {...text('facebook')} />}
          </Field>
          <Field icon={<TikTokIcon size={14} className="text-primary-text" />} label={t('apply.tiktok')} optional>
            {(id) => <input id={id} className={inputClass} dir="ltr" maxLength={200} placeholder="https://tiktok.com/@username" {...text('tiktok')} />}
          </Field>
          <Field icon={<Link2 size={15} aria-hidden />} label={t('apply.best')} error={errors.bestContent}>
            {(id) => <input id={id} className={inputClass} maxLength={500} placeholder={t('apply.bestPlaceholder')} {...text('bestContent')} />}
          </Field>
          <Field icon={<Users size={15} aria-hidden />} label={t('apply.followers')} optional>
            {(id) => (
              <select id={id} className={inputClass} value={values.followers} onChange={(event) => set('followers', event.target.value as Values['followers'])}>
                <option value="">{t('apply.choose')}</option>
                {APPLICATION_FOLLOWERS.map((key) => <option key={key} value={key}>{t(`apply.followersOptions.${key}`)}</option>)}
              </select>
            )}
          </Field>
          <Field icon={<Clapperboard size={15} aria-hidden />} label={t('apply.contentType')} optional>
            {(id) => <input id={id} className={inputClass} maxLength={200} placeholder={t('apply.contentTypePlaceholder')} {...text('contentType')} />}
          </Field>
          <Field icon={<Lightbulb size={15} aria-hidden />} label={t('apply.ideas')} optional wide>
            {(id) => (
              <textarea
                id={id}
                rows={3}
                maxLength={1000}
                className={cn(inputClass, 'h-auto min-h-24 resize-y py-3')}
                placeholder={t('apply.ideasPlaceholder')}
                value={values.ideas}
                onChange={(event) => set('ideas', event.target.value)}
              />
            )}
          </Field>
        </div>
      </Box>

      {accountEmail ? (
        <p className="flex items-center gap-2 rounded-[var(--pp-r3,20px)] bg-accent/10 px-4 py-3 text-xs text-primary-text">
          <TicketPercent size={16} className="shrink-0 text-accent" aria-hidden />
          {t('track.note')}
        </p>
      ) : null}

      {editing ? null : (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <label className="flex items-center gap-2.5 text-sm text-primary-text">
            <input
              type="checkbox"
              className="size-[18px] accent-[var(--color-accent)]"
              checked={values.acceptTerms}
              aria-invalid={errors.acceptTerms ? true : undefined}
              onChange={(event) => set('acceptTerms', event.target.checked)}
            />
            {t('apply.terms')}
          </label>
          <button type="button" className="text-sm font-semibold text-link underline-offset-4 hover:underline" onClick={() => setTermsOpen(true)}>
            {t('apply.readTerms')}
          </button>
          {errors.acceptTerms ? <p role="alert" className="w-full text-xs text-support-error">{errors.acceptTerms}</p> : null}
        </div>
      )}

      {formError ? <Notice tone="bad">{formError}</Notice> : null}

      <div className="flex flex-wrap gap-2.5">
        <button
          type="submit"
          disabled={sending}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[var(--pp-r2,14px)] bg-button-primary px-7 text-sm font-semibold text-on-emphasis transition-colors hover:bg-button-primary-hover disabled:opacity-60 max-sm:w-full"
        >
          {sending ? <Loader2 size={17} className="animate-spin" aria-hidden /> : editing ? <Sparkles size={17} aria-hidden /> : <Send size={17} aria-hidden className="rtl:-scale-x-100" />}
          {editing ? t('track.save') : t('apply.send')}
        </button>
        {onCancel ? (
          <button type="button" onClick={onCancel} className="inline-flex min-h-12 items-center justify-center rounded-[var(--pp-r2,14px)] border border-border-subtle bg-card px-6 text-sm font-semibold text-primary-text hover:border-accent/50 max-sm:w-full">
            {t('track.cancel')}
          </button>
        ) : null}
      </div>
      {termsOpen ? <span className="pp"><TermsDialog onClose={() => setTermsOpen(false)} /></span> : null}
    </form>
  )
}

function Field({ icon, label, optional, error, wide, children }: {
  icon: ReactNode
  label: string
  optional?: boolean
  error?: string
  wide?: boolean
  children: (id: string) => ReactNode
}) {
  const { t } = useTranslation('hub')
  const id = useId()
  return (
    <div className={cn('flex flex-col gap-1.5', wide && 'sm:col-span-2')}>
      <label htmlFor={id} className="flex items-center gap-1.5 text-[13px] font-semibold text-primary-text">
        <span className="flex text-secondary-text">{icon}</span>
        {label}
        {optional ? <span className="font-normal text-secondary-text">({t('apply.optional')})</span> : null}
      </label>
      {children(id)}
      {error ? <p role="alert" className="text-xs text-support-error">{error}</p> : null}
    </div>
  )
}
