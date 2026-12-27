// Account: contact details, language, emails, how to get paid, password.
import { BookOpen, Check, Clapperboard, Compass, Copy, FileText, Gift, Globe, Layers, Lock, LogOut, Mail, MessageCircle, Package, Phone, Trash2, Wallet } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { switchLanguage } from '../../i18n'
import { Link, useNavigate } from 'react-router-dom'
import { changePassword, getPartnerAccount, removePayoutMethod, savePartnerAccount } from '../../api/partnerDash'
import { resetPartnerTours } from '../../api/partnerHub'
import { FacebookIcon, InstagramIcon, TikTokIcon } from '../../components/partners/account/parts'
import { AccountsDialog } from '../../components/partners/setup/Accounts'
import { MethodDialog } from '../../components/partners/MoneyDialogs'
import { Panel } from '../../components/partners/dashParts'
import { DashPage } from '../../components/partners/DashShell'
import { TermsDialog } from '../../components/partners/TermsDialog'
import { Hint } from '../../components/partners/help/Hint'
import { usePartner } from '../../components/partners/partnerContext'
import { Field, PasswordField, PButton, PDialog, Skeleton, SoftIcon, Switch, WhatsAppLink } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { PARTNERS_APP_PATH, PARTNERS_DELIVERIES_PATH, PARTNERS_KNOWLEDGE_PATH, PARTNERS_LEVELS_PATH, HOME_PATH, PARTNERS_POINTS_PATH, PARTNERS_PRODUCTS_PATH } from '../../config/routes'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { cn } from '../../lib/cn'
import type { AccountPayload } from '../../types/partnerDash'
import { useNow } from '../../hooks/useNow'
import { usePartnerShare } from '../../hooks/usePartnerShare'
import { dashError, dayLabel, isWaiting, last4, methodLabel, tierName } from '../../utils/partnerDash'
import { suggestEmail } from '../../utils/emailAddress'
import { initials, isEgyptMobile, mobileDigits } from '../../utils/partnerHub'

function Line({ icon, title, text, children }: { icon: Parameters<typeof SoftIcon>[0]['icon']; title: ReactNode; text?: ReactNode; children?: ReactNode }) {
  return (
    <li className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
      <SoftIcon icon={icon} />
      <span className="min-w-0 flex-1"><b className="block font-semibold [overflow-wrap:anywhere]">{title}</b>{text ? <span className="pp-m pp-s">{text}</span> : null}</span>
      {children}
    </li>
  )
}

export function PartnerAccountPage() {
  const { t, i18n } = useTranslation('hub')
  const { shell, update } = usePartner()
  const toast = useToast()
  const { data, failed, reload, setData } = useLoad(getPartnerAccount, [], 'account')

  async function save(patch: Parameters<typeof savePartnerAccount>[0], done?: string) {
    try {
      const next = (await savePartnerAccount(patch)).data!
      setData(next)
      update({ social: { instagram: next.instagram, facebook: next.facebook, tiktok: next.tiktok, missing: next.missing }, hasPayout: next.payoutMethods.length > 0 })
      if (done) toast.success(done)
      return ''
    } catch (error) {
      const text = dashError(t, error, i18n.language)
      toast.error(text)
      return text
    }
  }

  return (
    <DashPage title={t('dash.account')} how="start" sub={data ? t('pAcc.since', { date: dayLabel(data.since, i18n.language) }) : undefined}>
      {failed && !data ? <div role="alert" className="pp-alert flex flex-wrap items-center justify-between gap-3">{t('loadFailed')}<PButton kind="w" size="sm" onClick={reload}>{t('retry')}</PButton></div> : null}
      {!data && !failed ? <><Skeleton className="h-52" /><Skeleton className="h-52" /></> : null}
      {data ? <Summary /> : null}
      {data ? (
        <div className="grid items-start gap-3 lg:grid-cols-2 lg:gap-4">
          <div className="flex min-w-0 flex-col gap-3 lg:gap-4">
            <Details data={data} onSave={save} onPassword={reload} />
            <Language data={data} onSave={save} />
          </div>
          <div className="flex min-w-0 flex-col gap-3 lg:gap-4">
            <Payout data={data} onChanged={reload} suspended={shell.suspended} />
            <Emails data={data} onSave={save} />
            <Help />
          </div>
        </div>
      ) : null}
      {data && !shell.suspended ? (
        <section data-pt="account-more" className="pp-card lg:hidden">
          <ul className="pp-lines">
            <ShortcutLine to={PARTNERS_KNOWLEDGE_PATH} icon={BookOpen} title={t('dash.knowledge')} />
            {shell.tabs.deliveries || shell.counts?.deliveries ? <ShortcutLine to={PARTNERS_DELIVERIES_PATH} icon={Clapperboard} title={t('dash.deliveries')} /> : null}
            {shell.tabs.pr || shell.tabs.campaigns || shell.counts?.products ? <ShortcutLine to={PARTNERS_PRODUCTS_PATH} icon={Package} title={t('dash.products')} /> : null}
            <ShortcutLine to={PARTNERS_POINTS_PATH} icon={Gift} title={t('dash.points')} />
            {shell.tabs.levels ? <ShortcutLine to={PARTNERS_LEVELS_PATH} icon={Layers} title={t('dash.levels')} /> : null}
          </ul>
        </section>
      ) : null}
    </DashPage>
  )
}

/** Who this is, in one strip: name, level, rate and code. */
function Summary() {
  const { t, i18n } = useTranslation('hub')
  const { shell } = usePartner()
  const { copy } = usePartnerShare()
  return (
    <section className="pp-hd flex flex-wrap items-center gap-x-4 gap-y-3 !py-4">
      <span className="pp-av !size-14 !text-lg" aria-hidden>{initials(shell.name)}</span>
      <div className="min-w-0 flex-[1_1_180px]">
        <b className="block truncate text-[17px] font-semibold">{shell.name}</b>
        <span className="text-[var(--pp-body)]">{shell.suspended ? t('dash.suspendedTitle') : [shell.tier ? tierName(shell.tier, i18n.language) : '', t('dash.rate', { rate: shell.rate })].filter(Boolean).join(' · ')}</span>
      </div>
      {shell.suspended ? null : (
        <button type="button" className="flex items-center gap-3 rounded-[var(--pp-r3,20px)] border border-dashed border-[var(--pp-dash)] bg-[var(--pp-card)] px-4 py-2 text-start" onClick={() => void copy()}>
          <span><span className="pp-m block text-xs">{t('yourCode')}</span><bdi dir="ltr" className="text-[18px] leading-tight font-semibold tracking-[.04em] text-[var(--pp-plum)]">{shell.code}</bdi></span>
          <Copy size={17} strokeWidth={1.8} role="img" aria-label={t('dash.copy')} className="text-[var(--pp-link)]" />
        </button>
      )}
    </section>
  )
}

function ShortcutLine({ to, icon, title }: { to: string; icon: Parameters<typeof SoftIcon>[0]['icon']; title: string }) {
  return <li><Link to={to} className="pp-plain flex items-center gap-3 py-3 no-underline"><SoftIcon icon={icon} /><b className="flex-1 font-semibold">{title}</b></Link></li>
}

type Save = (patch: Parameters<typeof savePartnerAccount>[0], done?: string) => Promise<string>

function Details({ data, onSave, onPassword }: { data: AccountPayload; onSave: Save; onPassword: () => void }) {
  const { t, i18n } = useTranslation('hub')
  const [phone, setPhone] = useState(data.phone)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [pass, setPass] = useState(false)
  const [edit, setEdit] = useState(false)
  const [accounts, setAccounts] = useState(false)
  const [mail, setMail] = useState(false)
  const open = () => {
    setPhone(data.phone)
    setError('')
    setEdit(true)
  }
  const editButton = (label: string, onClick: () => void) => <PButton kind="g" size="sm" aria-label={`${t('pAcc.edit')}: ${label}`} onClick={onClick}>{t('pAcc.edit')}</PButton>
  const dirty = phone !== data.phone

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (phone.trim() && !isEgyptMobile(phone)) return setError(t('pAcc.phoneBad'))
    setError('')
    setBusy(true)
    const failed = await onSave({ phone: mobileDigits(phone) }, t('pAcc.saved'))
    setBusy(false)
    if (failed) setError(failed)
    else setEdit(false)
  }

  return (
    <>
      <Panel tour="account-details" title={t('pAcc.details')}>
        <ul className="pp-lines">
          <Line icon={Phone} title={data.phone ? <bdi dir="ltr">{data.phone}</bdi> : t('pAcc.notAdded')} text={t('pAcc.phone')}>{editButton(t('pAcc.phone'), open)}</Line>
          <Line icon={Mail} title={data.email ? <bdi dir="ltr">{data.email}</bdi> : t('pAcc.notAdded')} text={t('pAcc.email')} />
          <Line icon={Mail} title={data.contactEmail ? <bdi dir="ltr">{data.contactEmail}</bdi> : t('pAcc.notAdded')} text={data.contactProblem ? <span role="alert" className="text-[var(--pp-no,#b3261e)]">{t('pAcc.contactBad')}</span> : t('pAcc.contact')}>{editButton(t('pAcc.contact'), () => setMail(true))}</Line>
          {data.hasPassword ? (
            <Line icon={Lock} title={t('pAcc.password')} text={data.passwordChangedAt ? t('pAcc.passwordChanged', { date: dayLabel(data.passwordChangedAt, i18n.language) }) : undefined}>{editButton(t('pAcc.password'), () => setPass(true))}</Line>
          ) : null}
        </ul>
      </Panel>
      <Panel title={t('pAcc.socials')}>
        <p className="pp-m pp-s -mt-2 mb-3">{t('pAcc.socialHint')}</p>
        <ul className="pp-lines">
          {([['instagram', <InstagramIcon size={18} />], ['facebook', <FacebookIcon size={18} />], ['tiktok', <TikTokIcon size={17} />]] as const).map(([key, icon]) => (
            <li key={key} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
              <span className="pp-soft" style={{ width: 36, height: 36 }}>{icon}</span>
              <span className="min-w-0 flex-1"><b className="block font-semibold [overflow-wrap:anywhere]">{data[key] ? <bdi dir="ltr">{data[key]}</bdi> : t('pAcc.notAdded')}</b><span className="pp-m pp-s">{t(`pAcc.${key}`)}</span></span>
              {editButton(t(`pAcc.${key}`), () => setAccounts(true))}
            </li>
          ))}
        </ul>
      </Panel>
      {edit ? <PDialog title={t('pAcc.editTitle')} onClose={() => setEdit(false)}>
      <form onSubmit={(e) => void submit(e)} noValidate className="flex flex-col gap-3.5">
        <Field label={t('pAcc.phone')} value={phone} onChange={(e) => { setPhone(e.target.value); setError('') }} error={error} ltr inputMode="tel" autoComplete="tel" />
        <div className="flex gap-2">
          <PButton type="submit" className="flex-1" loading={busy} disabled={!dirty}>{t('pAcc.save')}</PButton>
          <PButton kind="l" onClick={() => setEdit(false)}>{t('pMoney.cancel')}</PButton>
        </div>
      </form>
      </PDialog> : null}
      {accounts ? <AccountsDialog onClose={() => setAccounts(false)} onDone={() => { setAccounts(false); onPassword() }} /> : null}
      {mail ? <ContactEmailDialog value={data.contactProblem ? '' : data.contactEmail} onSave={onSave} onClose={() => setMail(false)} /> : null}
      {pass ? <PasswordDialog onClose={() => setPass(false)} onDone={onPassword} /> : null}
    </>
  )
}

function ContactEmailDialog({ value, onSave, onClose }: { value: string; onSave: Save; onClose: () => void }) {
  const { t } = useTranslation('hub')
  const [email, setEmail] = useState(value)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event: FormEvent) {
    event.preventDefault()
    const better = suggestEmail(email)
    if (better) return setError(t('pErr.EMAIL_TYPO', { email: better }))
    setBusy(true)
    const failed = await onSave({ contactEmail: email }, t('pAcc.saved'))
    setBusy(false)
    if (failed) setError(failed)
    else onClose()
  }
  return (
    <PDialog title={t('pAcc.contact')} onClose={onClose}>
      <form onSubmit={(e) => void submit(e)} noValidate className="flex flex-col gap-3.5">
        <Field label={t('pAcc.contact')} type="email" value={email} onChange={(e) => { setEmail(e.target.value); setError('') }} error={error} ltr autoComplete="email" />
        <div className="flex gap-2">
          <PButton type="submit" className="flex-1" loading={busy} disabled={!email.trim()}>{t('pAcc.save')}</PButton>
          <PButton kind="l" onClick={onClose}>{t('pMoney.cancel')}</PButton>
        </div>
      </form>
    </PDialog>
  )
}

function PasswordDialog({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const { t, i18n } = useTranslation('hub')
  const { setSession } = useAuth()
  const toast = useToast()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const [errors, setErrors] = useState<{ current?: string; next?: string; again?: string; general?: string }>({})
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    const e: typeof errors = {}
    if (!current) e.current = t('pAcc.pw.required')
    if (next.length < 8 || !/\d/.test(next)) e.next = t('password.weak')
    else if (next === current) e.next = t('pErr.SAME_PASSWORD')
    if (again !== next) e.again = t('password.mismatch')
    setErrors(e)
    if (Object.keys(e).length) return
    setBusy(true)
    try {
      const { accessToken, user } = (await changePassword(current, next)).data!
      // This device gets the new session; the old token no longer works.
      setSession(accessToken, user)
      toast.success(t('pAcc.pw.done'))
      onDone()
      onClose()
    } catch (error) {
      const code = (error as { code?: string }).code
      const text = dashError(t, error, i18n.language)
      setErrors(code === 'WRONG_PASSWORD' ? { current: text } : code === 'SAME_PASSWORD' ? { next: text } : { general: text })
      setBusy(false)
    }
  }

  return (
    <PDialog title={t('pAcc.pw.title')} onClose={onClose}>
      <form onSubmit={(ev) => void submit(ev)} noValidate className="flex flex-col gap-3.5">
        <PasswordField label={t('pAcc.pw.current')} value={current} onChange={(ev) => setCurrent(ev.target.value)} error={errors.current} autoComplete="current-password" />
        <PasswordField label={t('pAcc.pw.new')} value={next} onChange={(ev) => setNext(ev.target.value)} error={errors.next} autoComplete="new-password" />
        <PasswordField label={t('password.again')} value={again} onChange={(ev) => setAgain(ev.target.value)} error={errors.again} autoComplete="new-password" />
        <p className="pp-m pp-s">{t('pAcc.pw.rule')}</p>
        {errors.general ? <p role="alert" className="pp-alert">{errors.general}</p> : null}
        <div className="flex gap-2"><PButton type="submit" className="flex-1" loading={busy}>{t('pAcc.save')}</PButton><PButton kind="l" onClick={onClose}>{t('pMoney.cancel')}</PButton></div>
      </form>
    </PDialog>
  )
}

function Language({ data, onSave }: { data: AccountPayload; onSave: Save }) {
  const { t, i18n } = useTranslation('hub')
  const current = i18n.language.startsWith('ar') ? 'ar' : 'en'
  async function pick(locale: 'ar' | 'en') {
    if (locale === current && locale === data.locale) return
    await onSave({ locale })
    await switchLanguage(locale)
  }
  return (
    <Panel title={t('pAcc.language')}>
      <div className="flex gap-2" role="group" aria-label={t('pAcc.language')}>
        {(['ar', 'en'] as const).map((l) => (
          <button key={l} type="button" lang={l} className="pp-opt" aria-pressed={current === l} onClick={() => void pick(l)}>
            <Globe size={18} strokeWidth={1.7} aria-hidden /><span className="flex-1">{l === 'ar' ? 'العربية' : 'English'}</span>
            {current === l ? <Check size={18} strokeWidth={2.4} aria-hidden className="text-[var(--pp-brand)]" /> : null}
          </button>
        ))}
      </div>
    </Panel>
  )
}

function Emails({ data, onSave }: { data: AccountPayload; onSave: Save }) {
  const { t } = useTranslation('hub')
  const rows = [['campaigns', 'pAcc.mailCampaigns'], ['challenges', 'pAcc.mailChallenges'], ['tips', 'pAcc.mailTips']] as const
  return (
    <Panel tour="account-emails" title={t('pAcc.emails')}>
      <p className="pp-m pp-s -mt-2 mb-3">{t('pAcc.emailsHint')}</p>
      <ul className="pp-lines">
        {rows.map(([key, label]) => (
          <li key={key} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
            <span><b className="block font-semibold">{t(label)}</b><span className="pp-m pp-s">{t(`${label}Text`)}</span></span>
            <Switch label={t(label)} checked={data.emailPrefs[key]} onChange={(value) => void onSave({ emailPrefs: { [key]: value } }, t('pAcc.saved'))} />
          </li>
        ))}
      </ul>
    </Panel>
  )
}

function Payout({ data, onChanged, suspended }: { data: AccountPayload; onChanged: () => void; suspended: boolean }) {
  const { t, i18n } = useTranslation('hub')
  const toast = useToast()
  const [adding, setAdding] = useState(false)
  const [removing, setRemoving] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const now = useNow()
  const target = data.payoutMethods.find((m) => m._id === removing)

  async function remove() {
    if (!removing) return
    setBusy(true)
    try {
      await removePayoutMethod(removing)
      toast.success(t('pAcc.removed'))
      setRemoving(null)
      onChanged()
    } catch (error) {
      toast.error(dashError(t, error, i18n.language))
    }
    setBusy(false)
  }

  return (
    <Panel tour="account-payout" hint={<Hint topic="money" step="method" about={t('pAcc.payout')} />} title={t('pAcc.payout')} side={suspended ? undefined : <PButton kind="l" size="sm" onClick={() => setAdding(true)}>{t('pAcc.addMethod')}</PButton>}>
      {data.payoutMethods.length === 0 ? <p className="pp-m">{t('pAcc.noMethod')}</p> : (
        <ul className="pp-lines">
          {data.payoutMethods.map((m) => {
            const wait = isWaiting(m, now)
            return (
              <Line key={m._id} icon={Wallet} title={<>{methodLabel(t, m)} <bdi dir="ltr">•••• {last4(m.account)}</bdi></>} text={wait ? t('pMoney.worksFrom', { date: dayLabel(m.usableAt, i18n.language) }) : m.holderName || undefined}>
                {suspended ? null : <button type="button" className={cn('pp-ib')} aria-label={t('pAcc.remove')} onClick={() => setRemoving(m._id)}><Trash2 size={16} strokeWidth={1.7} aria-hidden /></button>}
              </Line>
            )
          })}
        </ul>
      )}
      {adding ? <MethodDialog onClose={() => setAdding(false)} onAdded={() => { setAdding(false); onChanged() }} /> : null}
      {target ? (
        <PDialog
          title={t('pAcc.removeTitle')}
          lead={`${methodLabel(t, target)} •••• ${last4(target.account)}`}
          onClose={() => setRemoving(null)}
          footer={<><PButton className="flex-1" loading={busy} onClick={() => void remove()}>{t('pAcc.remove')}</PButton><PButton kind="l" onClick={() => setRemoving(null)}>{t('pMoney.cancel')}</PButton></>}
        >
          <p className="pp-m">{t('pAcc.removeText')}</p>
        </PDialog>
      ) : null}
    </Panel>
  )
}

function Help() {
  const { t } = useTranslation('hub')
  const { logout } = useAuth()
  const { shell, update } = usePartner()
  const [terms, setTerms] = useState(false)
  const navigate = useNavigate()
  async function leave() {
    await logout().catch(() => {})
    navigate(HOME_PATH, { replace: true })
  }
  /** The main tour again; the short ones of the pages stay seen. */
  function replay() {
    void resetPartnerTours().catch(() => {})
    update({ tours: (shell.tours ?? []).filter((id) => id !== 'main') })
    navigate(PARTNERS_APP_PATH)
  }
  return (
    <Panel title={t('pAcc.help')}>
      <ul className="pp-lines">
        <li className="py-3 first:pt-0">
          <WhatsAppLink className="pp-plain flex items-center gap-3 no-underline">
            <SoftIcon icon={MessageCircle} /><span className="min-w-0 flex-1"><b className="block font-semibold">{t('help.whatsappShort')}</b><span className="pp-m pp-s">{t('pAcc.whatsappText')}</span></span>
          </WhatsAppLink>
        </li>
        <li className="py-3">
          <button type="button" className="flex w-full items-center gap-3 text-start" onClick={() => setTerms(true)}>
            <SoftIcon icon={FileText} /><span className="min-w-0 flex-1"><b className="block font-semibold">{t('pAcc.terms')}</b><span className="pp-m pp-s">{t('pAcc.termsText')}</span></span>
          </button>
        </li>
        {shell.suspended ? null : (
          <li className="py-3">
            <button type="button" className="flex w-full items-center gap-3 text-start" onClick={replay}>
              <SoftIcon icon={Compass} /><span className="min-w-0 flex-1"><b className="block font-semibold">{t('tour.replay')}</b><span className="pp-m pp-s">{t('tour.replayText')}</span></span>
            </button>
          </li>
        )}
        <li className="py-3 last:pb-0">
          <button type="button" className="flex w-full items-center gap-3 text-start" onClick={() => void leave()}>
            <SoftIcon icon={LogOut} /><span className="min-w-0 flex-1"><b className="block font-semibold">{t('dash.logout')}</b><span className="pp-m pp-s">{t('pAcc.logoutText')}</span></span>
          </button>
        </li>
      </ul>
      {terms ? <TermsDialog onClose={() => setTerms(false)} /> : null}
    </Panel>
  )
}

