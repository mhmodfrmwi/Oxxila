// The partner programme in the store account: apply, follow the application, or go to the dashboard.
import { Lock, Pause, ShieldAlert } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate } from 'react-router-dom'
import { AccountLayout } from '../../components/account/AccountLayout'
import { ApplicationForm } from '../../components/partners/account/ApplicationForm'
import { ApplicationTracker } from '../../components/partners/account/ApplicationTracker'
import { Notice, StateCard, WhatsAppIcon } from '../../components/partners/account/parts'
import { WhatsAppLink } from '../../components/partners/ui'
import { PARTNERS_APP_PATH, PARTNERS_ONBOARDING_PATH } from '../../config/routes'
import { useAuth } from '../../context/AuthContext'
import { announcePartnerHubChange, usePartnerHub } from '../../hooks/usePartnerHub'
import { usePartnerProgram } from '../../hooks/usePartnerProgram'

export function AccountPartnerPage() {
  const { t } = useTranslation('hub')
  return (
    <AccountLayout breadcrumbLabel={t('track.title')}>
      <PartnerProgramContent />
    </AccountLayout>
  )
}

type Lead = 'apply' | 'pending' | 'rejected' | 'closed' | 'suspended' | 'edit'

function PartnerProgramContent() {
  const { t } = useTranslation('hub')
  const { user } = useAuth()
  const { program, failed } = usePartnerProgram()
  const { hub, loading } = usePartnerHub()
  const [editing, setEditing] = useState(false)
  const [done, setDone] = useState<'' | 'sent' | 'saved'>('')
  const [openedAt] = useState(() => Date.now())

  if (failed && !program) {
    return (
      <div className="flex min-h-72 flex-col items-center justify-center gap-4 text-center">
        <p className="text-primary-text">{t('loadFailed')}</p>
        <button type="button" className="rounded-[var(--pp-r2,14px)] border border-border-subtle px-5 py-2.5 text-sm font-semibold" onClick={() => window.location.reload()}>{t('retry')}</button>
      </div>
    )
  }
  if (!program || loading || !user) {
    return (
      <div role="status" aria-label={t('loading')} className="flex flex-col gap-4">
        <div className="h-9 w-56 animate-pulse rounded-[var(--pp-r2,14px)] bg-surface-muted" />
        <div className="h-72 animate-pulse rounded-[var(--pp-r3,20px)] bg-surface-muted" />
        <div className="h-52 animate-pulse rounded-[var(--pp-r3,20px)] bg-surface-muted" />
      </div>
    )
  }
  if (hub?.isPartner) return <Navigate to={hub.isNew ? PARTNERS_ONBOARDING_PATH : PARTNERS_APP_PATH} replace />

  const finished = (what: 'sent' | 'saved') => {
    setDone(what)
    setEditing(false)
    announcePartnerHubChange()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const last = hub?.application
  const waiting = last?.status === 'pending'
  const notYet = last?.status === 'rejected' && last.reapplyAt !== null && new Date(last.reapplyAt).getTime() > openedAt

  let lead: Lead
  let body
  if (user.role !== 'user') {
    lead = 'closed'
    body = <StateCard icon={ShieldAlert} tone="muted" title={t('adminAccount.title')}><p className="mt-2 text-sm text-secondary-text">{t('adminAccount.text')}</p></StateCard>
  } else if (hub?.suspended) {
    lead = 'suspended'
    body = (
      <StateCard icon={Pause} tone="muted" title={t('suspended.title')}>
        <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-secondary-text">{t('suspended.text')}</p>
        <WhatsAppLink className="mt-5 inline-flex items-center gap-2 rounded-[var(--pp-r2,14px)] bg-[#25d366] px-5 py-2.5 text-sm font-semibold text-white">
          <WhatsAppIcon size={16} />
          {t('track.contact')}
        </WhatsAppLink>
      </StateCard>
    )
  } else if (last && waiting && editing) {
    lead = 'edit'
    body = <ApplicationForm user={user} initial={last.answers} editing onDone={() => finished('saved')} onCancel={() => setEditing(false)} />
  } else if (last && (waiting || notYet)) {
    lead = waiting ? 'pending' : 'rejected'
    body = <ApplicationTracker application={last} reviewDays={program.reviewDays} reapplyDays={program.reapplyDays} onEdit={() => { setDone(''); setEditing(true) }} />
  } else if (!program.applicationsOpen) {
    lead = 'closed'
    body = <StateCard icon={Lock} tone="muted" title={t('closed.title')}><p className="mt-2 text-sm text-secondary-text">{t('closed.text')}</p></StateCard>
  } else {
    lead = 'apply'
    // After a no, the next application starts from the last answers.
    body = <ApplicationForm key={user.id} user={user} initial={last?.answers} onDone={() => finished('sent')} />
  }

  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="text-2xl font-semibold text-primary-text sm:text-[28px]">{lead === 'edit' ? t('track.edit') : t('track.title')}</h1>
        <p className="mt-1 text-sm text-secondary-text">{t(`track.lead.${lead}`)}</p>
      </header>
      {done ? <Notice>{t(done === 'sent' ? 'track.sent' : 'track.saved')}</Notice> : null}
      {body}
    </div>
  )
}
