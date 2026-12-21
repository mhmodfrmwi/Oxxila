import { Navigate } from 'react-router-dom'
import { AccountFirstView, NoticeView } from '../../components/partners/ApplicationStates'
import { StorePage } from '../../components/partners/StorePage'
import { ACCOUNT_PARTNER_PATH } from '../../config/routes'
import { useAuth } from '../../context/AuthContext'
import { usePartnerProgram } from '../../hooks/usePartnerProgram'

/** The programme's "apply" link. The application itself lives in the store account. */
export function ApplyPage() {
  const { isAuthenticated } = useAuth()
  if (isAuthenticated) return <Navigate to={ACCOUNT_PARTNER_PATH} replace />
  return (
    <StorePage>
      <VisitorContent />
    </StorePage>
  )
}

function VisitorContent() {
  const { program } = usePartnerProgram()
  if (!program) return <div className="pp-wrap pt-4 pb-12 lg:pt-8"><div className="pp-sk h-[600px] !rounded-[var(--pp-r3,20px)]" /></div>
  return program.applicationsOpen ? <AccountFirstView /> : <NoticeView kind="closed" />
}
