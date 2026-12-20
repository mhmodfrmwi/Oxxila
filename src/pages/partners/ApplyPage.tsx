import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AcceptedView, AccountFirstView, NoticeView, RejectedView, SentView } from '../../components/partners/ApplicationStates'
import { ApplyForm } from '../../components/partners/ApplyForm'
import { StorePage } from '../../components/partners/StorePage'
import { PButton } from '../../components/partners/ui'
import { useAuth } from '../../context/AuthContext'
import { usePartnerHub } from '../../hooks/usePartnerHub'
import { usePartnerProgram } from '../../hooks/usePartnerProgram'

/** One address for the whole application: the form, then wherever the application stands. */
export function ApplyPage() {
  return (
    <StorePage>
      <ApplyContent />
    </StorePage>
  )
}

function ApplyContent() {
  const { t } = useTranslation('hub')
  const { user, isAuthenticated } = useAuth()
  const { program, failed } = usePartnerProgram()
  const { hub, loading } = usePartnerHub()
  const [sentName, setSentName] = useState<string | null>(null)
  const [openedAt] = useState(() => Date.now())

  if (failed && !program) {
    return (
      <div className="pp-wrap flex min-h-[420px] flex-col items-center justify-center gap-4 text-center">
        <p>{t('loadFailed')}</p>
        <PButton kind="l" onClick={() => window.location.reload()}>{t('retry')}</PButton>
      </div>
    )
  }
  if (!program || loading) {
    return (
      <div className="pp-wrap pt-4 pb-12 lg:pt-8" role="status" aria-label={t('loading')}>
        <div className="pp-sk h-[600px] !rounded-[44px]" />
      </div>
    )
  }

  const days = program.reviewDays
  if (sentName !== null) return <SentView name={sentName} days={days} />
  if (isAuthenticated && user && user.role !== 'user') return <NoticeView kind="adminAccount" />
  if (hub?.isPartner) return <AcceptedView isNew={hub.isNew} name={user?.name ?? ''} />
  if (hub?.suspended) return <NoticeView kind="suspended" />
  const last = hub?.application
  if (last?.status === 'pending') return <SentView name={user?.name} sentAt={last.createdAt} days={days} />
  if (last?.status === 'rejected' && last.reapplyAt && new Date(last.reapplyAt).getTime() > openedAt) {
    return <RejectedView application={last} />
  }
  if (!program.applicationsOpen) return <NoticeView kind="closed" />
  if (!isAuthenticated || !user) return <AccountFirstView />
  return (
    <ApplyForm
      key={user.id}
      program={program}
      user={user}
      onSent={(name) => {
        setSentName(name)
        window.scrollTo({ top: 0 })
      }}
    />
  )
}
