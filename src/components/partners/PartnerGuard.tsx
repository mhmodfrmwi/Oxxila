import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { getPartnerShell } from '../../api/partnerHub'
import {
  LOGIN_PATH,
  PARTNERS_APP_PATH,
  PARTNERS_APPLY_PATH,
  PARTNERS_ONBOARDING_PATH,
} from '../../config/routes'
import { useAuth } from '../../context/AuthContext'
import { ApiError } from '../../lib/api'
import type { PartnerShell } from '../../types/partnerHub'
import { rememberReturnTo } from '../../utils/authReturnTo'
import { PartnerContext } from './partnerContext'
import { PButton, WaitingScreen } from './ui'

/** Lets a partner in, and sends everyone else to the page they need. */
export function PartnerGuard() {
  const { t } = useTranslation('hub')
  const { isAuthenticated, user } = useAuth()
  const { pathname, search } = useLocation()
  const [shell, setShell] = useState<PartnerShell | null>(null)
  const [problem, setProblem] = useState<'' | 'not-partner' | 'failed'>('')
  const [attempt, setAttempt] = useState(0)
  const userId = user?.id

  useEffect(() => {
    if (!isAuthenticated) return
    let active = true
    getPartnerShell()
      .then((response) => {
        if (!active) return
        setProblem('')
        setShell(response.data ?? null)
      })
      .catch((error: unknown) => {
        if (!active) return
        const code = error instanceof ApiError ? error.code : undefined
        setProblem(code === 'NOT_PARTNER' ? 'not-partner' : 'failed')
      })
    return () => {
      active = false
    }
  }, [isAuthenticated, userId, attempt])

  const update = useCallback((patch: Partial<PartnerShell>) => setShell((s) => (s ? { ...s, ...patch } : s)), [])
  const value = useMemo(() => (shell ? { shell, update } : null), [shell, update])

  if (!isAuthenticated) {
    // Just signed out (or the session ended): whoever did it is already moving them on.
    return shell ? <WaitingScreen /> : <SignInFirst from={`${pathname}${search}`} />
  }
  if (problem === 'not-partner') return <Navigate to={PARTNERS_APPLY_PATH} replace />
  if (problem === 'failed') {
    return (
      <main className="pp pp-page flex flex-col items-center justify-center gap-4 px-5 text-center">
        <p role="alert">{t('loadFailed')}</p>
        <PButton onClick={() => { setProblem(''); setAttempt((n) => n + 1) }}>{t('retry')}</PButton>
      </main>
    )
  }
  if (!value) return <WaitingScreen />

  // Once, before anything else; a paused account has nothing to be introduced to.
  const onboarding = value.shell.isNew && !value.shell.suspended
  const atOnboarding = pathname.replace(/\/+$/, '') === PARTNERS_ONBOARDING_PATH
  if (onboarding !== atOnboarding) return <Navigate to={onboarding ? PARTNERS_ONBOARDING_PATH : PARTNERS_APP_PATH} replace />
  return <PartnerContext.Provider value={value}><Outlet /></PartnerContext.Provider>
}

/** To the store's sign-in, and back here after it, Google and Facebook included. */
function SignInFirst({ from }: { from: string }) {
  const { t } = useTranslation('hub')
  useEffect(() => rememberReturnTo(from), [from])
  return <Navigate to={LOGIN_PATH} replace state={{ from, message: t('signIn.forDashboard') }} />
}
