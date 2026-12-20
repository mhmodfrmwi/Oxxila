import { MailCheck, Send, SearchCheck } from 'lucide-react'
import { useId, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { AuthUser } from '../../api/auth'
import { applyToPartners } from '../../api/partnerHub'
import { ApiError } from '../../lib/api'
import type { PartnerApplicationPayload, PartnerProgram } from '../../types/partnerHub'
import { isValidEmail } from '../../utils/authValidation'
import { firstName, GOVERNORATES, hubError, isEgyptMobile, mobileDigits } from '../../utils/partnerHub'
import { BrandPanel } from './BrandPanel'
import { TermsDialog } from './TermsDialog'
import { Field, FieldNote, PButton, Ticket } from './ui'

type Values = Omit<PartnerApplicationPayload, 'locale'>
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
    acceptTerms: false,
  })
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState('')
  const [sending, setSending] = useState(false)
  const [termsOpen, setTermsOpen] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const govId = useId()

  function set<K extends keyof Values>(key: K, value: Values[K]) {
    setValues((v) => ({ ...v, [key]: value }))
    const cleared: Errors = key === 'facebook' ? { instagram: undefined } : { [key]: undefined }
    setErrors((e) => ({ ...e, ...cleared }))
    setFormError('')
  }
  const text = (key: Exclude<keyof Values, 'acceptTerms' | 'governorate'>) => ({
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

  return (
    <div className="pp-wrap flex flex-col gap-5 pt-4 pb-12 lg:flex-row lg:items-start lg:gap-7 lg:pt-8 lg:pb-20">
      <div className="flex min-w-0 flex-col gap-5 lg:flex-[1.35]">
        <header className="px-1 pb-1 lg:pb-3">
          <h1 className="pp-h1">{t('apply.title')}</h1>
          <p className="pp-m mt-1.5 text-[17px]">{t(accountEmail ? 'apply.leadSignedIn' : 'apply.lead')}</p>
        </header>
        <form ref={formRef} onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-5">
          <section className="pp-sec">
            <SectionHead n={1} title={t('apply.contact')} hint={t('apply.sectionContactHint')} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('apply.name')} placeholder={t('apply.namePlaceholder')} autoComplete="name" maxLength={60} {...text('name')} />
              <Field label={t('apply.email')} placeholder="name@example.com" type="email" autoComplete="email" ltr readOnly={Boolean(accountEmail)} {...text('email')} />
              <Field label={t('apply.whatsapp')} placeholder="01X XXXX XXXX" type="tel" autoComplete="tel" ltr {...text('whatsapp')} />
              <label className="pp-f" htmlFor={govId}>
                {t('apply.governorate')}
                <select
                  id={govId}
                  className="pp-in"
                  value={values.governorate}
                  aria-invalid={errors.governorate ? true : undefined}
                  aria-describedby={errors.governorate ? `${govId}-d` : undefined}
                  onChange={(event) => set('governorate', event.target.value)}
                >
                  <option value="" disabled>{t('apply.choose')}</option>
                  {GOVERNORATES.map(([ar, en]) => <option key={ar} value={ar}>{arabic ? ar : en}</option>)}
                </select>
                <FieldNote id={`${govId}-d`} error={errors.governorate} />
              </label>
            </div>
          </section>
          <section className="pp-sec">
            <SectionHead n={2} title={t('apply.where')} hint={t('apply.sectionWhereHint')} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('apply.instagram')} placeholder="@username" ltr maxLength={200} {...text('instagram')} />
              <Field label={t('apply.facebook')} placeholder="facebook.com/…" ltr maxLength={300} {...text('facebook')} />
              <Field label={t('apply.best')} placeholder={t('apply.bestPlaceholder')} maxLength={500} wrapClassName="sm:col-span-2" {...text('bestContent')} />
            </div>
          </section>
          <section className="pp-sec">
            <SectionHead n={3} title={t('apply.sectionTerms')} hint={t('apply.sectionTermsHint')} />
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[20px] bg-[var(--pp-input)] px-4 py-3.5">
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
            {formError ? <p role="alert" className="pp-alert mt-5">{formError}</p> : null}
            <div className="mt-6 border-t border-[var(--pp-line)] pt-5">
              <p className="pp-m pp-s mb-3 font-semibold">{t('apply.nextTitle')}</p>
              <ol className="grid gap-3 sm:grid-cols-3">
                {steps.map(({ icon: Icon, title, text: stepText }, index) => (
                  <li key={title} className="flex items-center gap-3 sm:flex-col sm:items-start sm:gap-2">
                    <span className="pp-ic relative"><Icon size={20} strokeWidth={1.7} aria-hidden /><span aria-hidden className="pp-n absolute -end-1 -top-1 flex size-[18px] items-center justify-center rounded-full bg-[var(--pp-brand)] text-[11px] font-semibold text-white">{index + 1}</span></span>
                    <span className="leading-snug"><b className="block text-[14.5px] font-semibold">{title}</b><span className="pp-m pp-s">{stepText}</span></span>
                  </li>
                ))}
              </ol>
            </div>
            <PButton type="submit" size="lg" full loading={sending} className="mt-6">{t('apply.send')}</PButton>
          </section>
        </form>
      </div>
      <aside className="lg:sticky lg:top-28 lg:flex-1">
        <BrandPanel
          className="max-lg:rounded-[32px] max-lg:gap-5 max-lg:p-6"
          title={t('brand.applyTitle')}
          ticket={
            <Ticket code={sampleCode(values.name, program.discount.value)} label={t('apply.codeCouldBe')} size="s">
              <span>{t('program.name')}</span>
              <b className="pp-strong">{firstName(values.name) || t('apply.samplePartner')}</b>
            </Ticket>
          }
        />
      </aside>
      {termsOpen ? <TermsDialog onClose={() => setTermsOpen(false)} /> : null}
    </div>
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
