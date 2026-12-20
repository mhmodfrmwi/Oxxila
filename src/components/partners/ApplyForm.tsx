import { AtSign, BadgePercent, CalendarDays, Clapperboard, Link2, Mail, MailCheck, Map, MapPin, MapPinned, MessageCircle, Music2, Palette, SearchCheck, Send, ShoppingBag, Sparkles, Stethoscope, UserRound, Users, Video, type LucideIcon } from 'lucide-react'
import { useId, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { AuthUser } from '../../api/auth'
import { applyToPartners } from '../../api/partnerHub'
import { ApiError } from '../../lib/api'
import { APPLICATION_FOLLOWERS, APPLICATION_INTERESTS, type ApplicationInterest, type PartnerApplicationPayload, type PartnerProgram } from '../../types/partnerHub'
import { isValidEmail } from '../../utils/authValidation'
import { firstName, GOVERNORATES, hubError, isEgyptMobile, mobileDigits } from '../../utils/partnerHub'
import { BrandPanel } from './BrandPanel'
import { TermsDialog } from './TermsDialog'
import { Field, FieldLabel, FieldNote, PButton, Ticket } from './ui'

type Values = Omit<PartnerApplicationPayload, 'locale'>
const INTEREST_LOOK: Record<ApplicationInterest, [LucideIcon, string]> = {
  ugc: [Video, 't-v'],
  affiliate: [BadgePercent, 't-ok'],
  sales: [ShoppingBag, 't-wa'],
  design: [Palette, 't-ro'],
  medical: [Stethoscope, 't-ok'],
  events: [CalendarDays, 't-wa'],
  expansion: [MapPinned, 't-v'],
}
type Errors = Partial<Record<keyof Values, string>>

/** NADA10 from "Nada Fouad"; an Arabic name shows the sample code. */
function sampleCode(name: string, discount: number) {
  const latin = firstName(name).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 10)
  return `${latin.length >= 3 ? latin : 'NADA'}${discount}`
}

export function ApplyForm({ program, user, onSent }: {
  program: PartnerProgram
  user: AuthUser | null
  onSent: (name: string) => void
}) {
  const { t, i18n } = useTranslation('hub')
  const arabic = i18n.language.startsWith('ar')
  // Signed in: the application belongs to the account, so its email is fixed.
  const accountEmail = user?.email ?? ''
  const [values, setValues] = useState<Values>({
    name: user?.name ?? '',
    email: accountEmail,
    whatsapp: user?.phone ?? '',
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
    acceptTerms: false,
  })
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
  const text = (key: Exclude<keyof Values, 'acceptTerms' | 'governorate' | 'interests' | 'followers' | 'ideas'>) => ({
    name: key,
    value: values[key],
    error: errors[key],
    onChange: (event: { target: { value: string } }) => set(key, event.target.value),
  })

  function check(): Errors {
    const found: Errors = {}
    if (values.name.trim().length < 2) found.name = t('apply.errors.name')
    if (!isValidEmail(values.email.trim())) found.email = t('apply.errors.email')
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
      await applyToPartners({ ...values, whatsapp: mobileDigits(values.whatsapp), locale: arabic ? 'ar' : 'en' })
      onSent(values.name)
    } catch (error) {
      // 400 without a code: the API refused a field this form let through.
      const fieldRefused = error instanceof ApiError && error.statusCode === 400 && !error.code
      setFormError(fieldRefused ? t('apply.check') : hubError(t, error, i18n.language))
    } finally {
      setSending(false)
    }
  }

  const steps = [
    { icon: Send, title: t('apply.next.send'), text: t('apply.next.sendText') },
    { icon: SearchCheck, title: t('apply.next.review'), text: t('apply.next.reviewText', { days: program.reviewDays }) },
    { icon: MailCheck, title: t('apply.next.email'), text: t('apply.next.emailText') },
  ]

  const choose = (interest: ApplicationInterest) =>
    set('interests', values.interests.includes(interest) ? values.interests.filter((x) => x !== interest) : [...values.interests, interest])

  return (
    <div className="pp-wrap pt-4 pb-12 lg:pt-7 lg:pb-20">
      <form ref={formRef} onSubmit={(event) => void submit(event)} noValidate className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        {/* First the two opening sections with the photo beside them; the rest of the form runs full width below. */}
        <div className="flex min-w-0 flex-col gap-5">
          <header className="px-1">
            <h1 className="pp-h1">{t('apply.title')}</h1>
            <p className="pp-m mt-1 text-[16.5px]">{t(accountEmail ? 'apply.leadSignedIn' : 'apply.lead')}</p>
          </header>
          <section className="pp-sec">
            <SectionHead n={1} title={t('apply.interestsTitle')} hint={t('apply.interestsHint')} />
            <div className="pp-pick" role="group" aria-label={t('apply.interestsTitle')}>
              {APPLICATION_INTERESTS.map((id) => {
                const [Icon, tone] = INTEREST_LOOK[id]
                return (
                  <button key={id} type="button" aria-pressed={values.interests.includes(id)} className={tone} onClick={() => choose(id)}>
                    <span className="pp-ti"><Icon size={19} strokeWidth={1.8} aria-hidden /></span>{t(`apply.interests.${id}`)}
                  </button>
                )
              })}
            </div>
          </section>
          <section className="pp-sec flex-1">
            <SectionHead n={2} title={t('apply.contact')} hint={t('apply.sectionContactHint')} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field icon={UserRound} label={t('apply.name')} placeholder={t('apply.namePlaceholder')} autoComplete="name" maxLength={60} {...text('name')} />
              <Field icon={Mail} label={t('apply.email')} placeholder="name@example.com" type="email" autoComplete="email" ltr readOnly={Boolean(accountEmail)} {...text('email')} />
              <Field icon={MessageCircle} label={t('apply.whatsapp')} placeholder="01X XXXX XXXX" type="tel" autoComplete="tel" ltr wrapClassName="sm:col-span-2" {...text('whatsapp')} />
              <Choice
                icon={MapPin}
                label={t('apply.governorate')}
                value={values.governorate}
                error={errors.governorate}
                onChange={(v) => set('governorate', v)}
                options={GOVERNORATES.map(([ar, en]) => [ar, arabic ? ar : en])}
              />
              <Field icon={Map} optional label={t('apply.area')} placeholder={t('apply.areaPlaceholder')} maxLength={80} {...text('area')} />
            </div>
          </section>
        </div>
        <aside className="max-lg:order-last">
          <BrandPanel
            points
            className="h-full max-lg:hidden"
            title={t('brand.applyTitle')}
            ticket={
              <Ticket code={sampleCode(values.name, program.discount.value)} label={t(/[\u0600-\u06FF]/.test(firstName(values.name)) ? 'apply.codeExample' : 'apply.codeCouldBe')} size="s">
                <span>{firstName(values.name) || t('apply.samplePartner')}</span>
              </Ticket>
            }
          />
        </aside>

        <section className="pp-sec lg:col-span-2">
          <SectionHead n={3} title={t('apply.where')} hint={t('apply.sectionWhereHint')} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field icon={AtSign} label={t('apply.instagram')} placeholder="@username" ltr maxLength={200} {...text('instagram')} />
            <Field icon={Link2} label={t('apply.facebook')} placeholder="facebook.com/…" ltr maxLength={300} {...text('facebook')} />
            <Field icon={Music2} optional label={t('apply.tiktok')} placeholder="@username" ltr maxLength={200} {...text('tiktok')} />
            <Field icon={Clapperboard} label={t('apply.best')} placeholder={t('apply.bestPlaceholder')} maxLength={500} wrapClassName="sm:col-span-2 lg:col-span-1" {...text('bestContent')} />
            <Choice
              optional
              icon={Users}
              label={t('apply.followers')}
              value={values.followers}
              onChange={(v) => set('followers', v as Values['followers'])}
              options={APPLICATION_FOLLOWERS.map((id) => [id, t(`apply.followersOptions.${id}`)])}
            />
            <Field icon={Sparkles} optional label={t('apply.contentType')} placeholder={t('apply.contentTypePlaceholder')} maxLength={200} {...text('contentType')} />
            <label className="pp-f sm:col-span-2 lg:col-span-3">
              <FieldLabel optional>{t('apply.ideas')}</FieldLabel>
              <textarea className="pp-in pp-ta" rows={3} maxLength={1000} placeholder={t('apply.ideasPlaceholder')} value={values.ideas} onChange={(event) => set('ideas', event.target.value)} />
            </label>
          </div>
        </section>

        <section className="pp-sec grid gap-6 lg:col-span-2 lg:grid-cols-[1fr_1.1fr] lg:gap-12">
          <div>
            <SectionHead n={4} title={t('apply.sectionTerms')} hint={t('apply.sectionTermsHint')} />
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[18px] bg-[var(--pp-input)] px-4 py-3.5">
              <label className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  className="pp-check"
                  checked={values.acceptTerms}
                  aria-invalid={errors.acceptTerms ? true : undefined}
                  onChange={(event) => set('acceptTerms', event.target.checked)}
                />
                {t('apply.terms')}
              </label>
              <button type="button" className="pp-linkbtn pp-s" onClick={() => setTermsOpen(true)}>{t('apply.readTerms')}</button>
            </div>
            {errors.acceptTerms ? <p role="alert" className="pp-err mt-2">{errors.acceptTerms}</p> : null}
            {formError ? <p role="alert" className="pp-alert mt-4">{formError}</p> : null}
            <PButton type="submit" size="lg" full icon={Send} loading={sending} className="mt-5">{t('apply.send')}</PButton>
          </div>
          <div className="max-lg:border-t max-lg:border-[var(--pp-line)] max-lg:pt-5">
            <p className="pp-h3 mb-4">{t('apply.nextTitle')}</p>
            <ol className="flex flex-col">
              {steps.map(({ icon: Icon, title, text: stepText }, i) => (
                <li key={title} className={`relative flex gap-3.5 ${i < 2 ? 'pb-4' : ''}`}>
                  {i < 2 ? <span aria-hidden className="absolute start-[19px] top-10 bottom-0 w-0.5 bg-[var(--pp-edge)]" /> : null}
                  <span className="pp-ti t-v !size-10 !rounded-full"><Icon size={18} strokeWidth={1.8} aria-hidden /></span>
                  <span className="leading-snug"><b className="block text-[15px] font-semibold">{title}</b><span className="pp-m pp-s">{stepText}</span></span>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </form>
      {termsOpen ? <TermsDialog onClose={() => setTermsOpen(false)} /> : null}
    </div>
  )
}

function Choice({ icon: Icon, label, value, options, error, optional, onChange }: {
  icon: LucideIcon
  label: string
  value: string
  options: readonly (readonly [string, string])[]
  error?: string
  optional?: boolean
  onChange: (value: string) => void
}) {
  const { t } = useTranslation('hub')
  const id = useId()
  return (
    <label className="pp-f" htmlFor={id}>
      <FieldLabel optional={optional}>{label}</FieldLabel>
      <span className="pp-in-w">
        <Icon size={19} strokeWidth={1.7} aria-hidden />
        <select id={id} className="pp-in" value={value} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-d` : undefined} onChange={(event) => onChange(event.target.value)}>
          <option value="" disabled={!optional}>{t('apply.choose')}</option>
          {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
        </select>
      </span>
      <FieldNote id={`${id}-d`} error={error} />
    </label>
  )
}

function SectionHead({ n, title, hint }: { n: number; title: string; hint: string }) {
  return (
    <div className="mb-5">
      <span className="flex items-center gap-3.5">
        <span className="pp-sec-n pp-n" aria-hidden>{n}</span>
        <span>
          <span className="pp-h3 block">{title}</span>
          <span className="pp-m pp-s block font-normal">{hint}</span>
        </span>
      </span>
    </div>
  )
}
