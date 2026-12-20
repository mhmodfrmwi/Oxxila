// The introduction a new partner sees once, from the link in the acceptance email. Skipping counts as done.
import { ArrowLeft, ArrowRight, Banknote, Check, Copy, Plus, Send, ShoppingBag, Truck, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { finishPartnerWelcome } from '../../api/partnerHub'
import { Art, type ArtName } from '../../components/partners/art'
import { LanguageButton } from '../../components/partners/LanguageButton'
import { MethodDialog } from '../../components/partners/MoneyDialogs'
import { usePartner } from '../../components/partners/partnerContext'
import { PartnersLogo } from '../../components/partners/PartnersLogo'
import { ThemeButton } from '../../components/partners/ThemeButton'
import { PButton, Ticket } from '../../components/partners/ui'
import { usePartnerShare } from '../../hooks/usePartnerShare'
import { cn } from '../../lib/cn'
import type { PartnerShell } from '../../types/partnerHub'
import { discountLabel, firstName } from '../../utils/partnerHub'

type StepId = 'code' | 'earn' | 'money' | 'more' | 'ready'

/** Order total used to show what one sale brings. */
const SAMPLE_ORDER = 1000
const number = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 2 })

const EXTRAS: { id: 'challenges' | 'campaigns' | 'levels'; art: ArtName }[] = [
  { id: 'challenges', art: 'week' },
  { id: 'campaigns', art: 'campaign' },
  { id: 'levels', art: 'levels' },
]
/** Only what this partner's dashboard really shows. */
const extrasOf = (shell: PartnerShell) => EXTRAS.filter(({ id }) => shell.tabs[id])

export function PartnerOnboardingPage() {
  const { t } = useTranslation('hub')
  const { shell, update } = usePartner()
  const steps: StepId[] = ['code', 'earn', 'money', ...(extrasOf(shell).length ? (['more'] as const) : []), 'ready']
  const [at, setAt] = useState(0)
  const [busy, setBusy] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const step = steps[at]
  const last = at === steps.length - 1

  // Screen readers and the keyboard follow the step; nothing to move on the first one.
  const moved = useRef(false)
  useEffect(() => {
    if (moved.current) heading.current?.focus()
  }, [at])
  const go = (to: number) => {
    moved.current = true
    setAt(to)
    window.scrollTo({ top: 0 })
  }

  async function finish() {
    setBusy(true)
    // If saving fails they still get in, and see this once more next time.
    await finishPartnerWelcome().catch(() => {})
    update({ isNew: false })
  }

  return (
    <div className="pp pp-page pp-onb">
      <header>
        <PartnersLogo />
        <span className="flex items-center gap-2.5">
          <LanguageButton className="pp-s" />
          <ThemeButton />
        </span>
      </header>
      <main>
        <div className="pp-onb-steps" role="progressbar" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={at + 1} aria-label={t('onb.step', { at: at + 1, of: steps.length })}>
          {steps.map((id, i) => <i key={id} className={cn(i <= at && 'on')} />)}
        </div>
        <section key={step} className="pp-onb-card">
          <div className="pp-onb-art"><StepPicture step={step} shell={shell} /></div>
          <div className="pp-onb-text">
            <h1 ref={heading} tabIndex={-1} className="pp-h1 outline-none">{t(`onb.${step}.title`, { name: firstName(shell.name) })}</h1>
            <p className="pp-m mt-1.5 text-[16.5px]">{t(`onb.${step}.text`)}</p>
            <StepBody step={step} shell={shell} />
          </div>
        </section>
        <nav className="flex items-center gap-2.5" aria-label={t('onb.step', { at: at + 1, of: steps.length })}>
          {at > 0 ? (
            <PButton kind="l" aria-label={t('onb.back')} className="!px-[17px]" onClick={() => go(at - 1)}>
              <ArrowRight size={18} aria-hidden className="ltr:-scale-x-100" />
            </PButton>
          ) : null}
          {last ? (
            <PButton loading={busy} className="max-sm:flex-1" onClick={() => void finish()}>{t('onb.enter')}</PButton>
          ) : (
            <>
              <PButton className="max-sm:flex-1" disabled={busy} onClick={() => go(at + 1)}>
                {t('onb.next')}
                <ArrowLeft size={18} aria-hidden className="ltr:-scale-x-100" />
              </PButton>
              <PButton kind="g" className="ms-auto" disabled={busy} onClick={() => void finish()}>{t('onb.skip')}</PButton>
            </>
          )}
        </nav>
      </main>
    </div>
  )
}

function StepPicture({ step, shell }: { step: StepId; shell: PartnerShell }) {
  const { t } = useTranslation('hub')
  if (step === 'code' || step === 'ready') {
    return (
      <Ticket code={shell.code} size="l" className="w-full max-w-[360px]">
        <span>{t('accepted.offForBuyer', { discount: discountLabel(t, shell.discount) })}</span>
        <b className="pp-okc pp-strong">{t('accepted.yours', { rate: shell.rate })}</b>
      </Ticket>
    )
  }
  if (step === 'earn') return <SampleSale rate={shell.rate} />
  return <Art name={step === 'money' ? 'wallet' : 'range'} size={180} className="text-[var(--pp-link)]" />
}

/** One order, and what it brings at this partner's own rate. */
function SampleSale({ rate }: { rate: number }) {
  const { t } = useTranslation('hub')
  return (
    <dl className="pp-card flex w-full max-w-[340px] flex-col gap-3 !p-6">
      <dt className="pp-m pp-s">{t('onb.earn.sample')}</dt>
      <dd className="flex items-center justify-between gap-3"><span>{t('onb.earn.order')}</span><b className="pp-n">{t('money', { amount: number(SAMPLE_ORDER) })}</b></dd>
      <dd className="flex items-center justify-between gap-3"><span>{t('onb.earn.rate')}</span><b className="pp-n">{rate}%</b></dd>
      <dd className="flex items-center justify-between gap-3 border-t border-[var(--pp-line)] pt-3 text-[19px]"><span className="font-semibold">{t('onb.earn.yours')}</span><b className="pp-okc">{t('money', { amount: number((SAMPLE_ORDER * rate) / 100) })}</b></dd>
    </dl>
  )
}

function StepBody({ step, shell }: { step: StepId; shell: PartnerShell }) {
  const { t } = useTranslation('hub')
  const { copy, share } = usePartnerShare(shell.code, shell.discount)
  if (step === 'code') return <PButton kind="l" icon={Copy} className="mt-6 self-start" onClick={() => void copy()}>{t('onb.copy')}</PButton>
  if (step === 'earn') {
    return (
      <div className="mt-6 grid grid-cols-2 gap-3">
        <Figure tone="t-ok" value={`${shell.rate}%`} label={t('onb.earn.you')} />
        <Figure tone="t-v" value={discountLabel(t, shell.discount)} label={t('onb.earn.buyer')} />
      </div>
    )
  }
  if (step === 'money') return <MoneyStep shell={shell} />
  if (step === 'more') {
    return (
      <ul className="mt-5 flex flex-col gap-4">
        {extrasOf(shell).map(({ id, art }) => (
          <li key={id} className="flex items-center gap-4">
            <Art name={art} size={54} className="text-[var(--pp-link)]" />
            <span><b className="pp-h3 block">{t(`onb.more.${id}`)}</b><span className="pp-m">{t(`onb.more.${id}Text`)}</span></span>
          </li>
        ))}
      </ul>
    )
  }
  return (
    <div className="mt-6 flex flex-wrap gap-2.5">
      <PButton kind="l" icon={Send} onClick={() => void share()}>{t('onb.share')}</PButton>
      <PButton kind="l" icon={Copy} onClick={() => void copy()}>{t('onb.copy')}</PButton>
    </div>
  )
}

function Figure({ tone, value, label }: { tone: string; value: string; label: string }) {
  return (
    <div className={cn(tone, 'rounded-[22px] bg-[var(--t-bg)] px-5 py-4')}>
      <b className="block text-[32px] leading-tight font-semibold text-[var(--t)]"><bdi>{value}</bdi></b>
      <span>{label}</span>
    </div>
  )
}

function MoneyStep({ shell }: { shell: PartnerShell }) {
  const { t } = useTranslation('hub')
  const [adding, setAdding] = useState(false)
  const [added, setAdded] = useState(false)
  const way: [LucideIcon, string, ReactNode][] = [
    [ShoppingBag, 't-wa', t('onb.money.ordered')],
    [Truck, 't-v', t('onb.money.delivered')],
    [Banknote, 't-ok', t('onb.money.paid', { min: number(shell.minWithdrawal), days: shell.payoutDays })],
  ]
  return (
    <>
      <ol className="mt-5 flex flex-col">
        {way.map(([Icon, tone, text], i) => (
          <li key={tone} className={cn(tone, 'relative flex items-center gap-3.5', i < 2 && 'pb-4')}>
            {i < 2 ? <span aria-hidden className="absolute start-[18px] top-[38px] bottom-0 w-0.5 bg-[var(--pp-edge)]" /> : null}
            <span className="pp-ti"><Icon size={18} strokeWidth={1.8} aria-hidden /></span><span>{text}</span>
          </li>
        ))}
      </ol>
      {added ? (
        <p role="status" className="pp-okc pp-strong mt-5 flex items-center gap-2"><Check size={18} strokeWidth={2.4} aria-hidden />{t('onb.money.added')}</p>
      ) : (
        <PButton kind="l" icon={Plus} className="mt-5 self-start" onClick={() => setAdding(true)}>{t('onb.money.add')}</PButton>
      )}
      {adding ? <MethodDialog onClose={() => setAdding(false)} onAdded={() => { setAdding(false); setAdded(true) }} /> : null}
    </>
  )
}
