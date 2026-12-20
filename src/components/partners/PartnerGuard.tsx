import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { getPartnerShell } from '../../api/partnerHub'
import {
  PARTNERS_APP_PATH,
  PARTNERS_APPLY_PATH,
  PARTNERS_LOGIN_PATH,
  PARTNERS_NEW_PASSWORD_PATH,
  PARTNERS_WELCOME_PATH,
} from '../../config/routes'
import { useAuth } from '../../context/AuthContext'
import { ApiError } from '../../lib/api'
import type { PartnerShell } from '../../types/partnerHub'
import { PartnerContext } from './partnerContext'
import { PButton, WaitingScreen } from './ui'

/** Lets a partner in, and sends everyone else to the page they need. */
export function PartnerGuard() {
  const { t } = useTranslation('hub')
  const { isAuthenticated, user, setUser } = useAuth()
  const { pathname, search } = useLocation()
  const [shell, setShell] = useState<PartnerShell | null>(null)
  const [problem, setProblem] = useState<'' | 'not-partner' | 'failed'>('')
  const [attempt, setAttempt] = useState(0)
  const ready = isAuthenticated && !user?.mustChangePassword
  const userId = user?.id

  useEffect(() => {
    if (!ready) return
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
        // The profile on this device did not know yet that the password is temporary.
        if (code === 'MUST_CHANGE_PASSWORD' && user) setUser({ ...user, mustChangePassword: true })
        else setProblem(code === 'NOT_PARTNER' ? 'not-partner' : 'failed')
      })
    return () => {
      active = false
    }
    // `user` changes identity on every profile refresh; the id is what matters here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, userId, attempt])

  const update = useCallback((patch: Partial<PartnerShell>) => setShell((s) => (s ? { ...s, ...patch } : s)), [])
  const value = useMemo(() => (shell ? { shell, update } : null), [shell, update])

  if (!isAuthenticated) return <Navigate to={PARTNERS_LOGIN_PATH} replace state={{ from: `${pathname}${search}` }} />
  if (user?.mustChangePassword) return <Navigate to={PARTNERS_NEW_PASSWORD_PATH} replace />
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

  const welcome = value.shell.isNew && !value.shell.suspended
  const atWelcome = pathname.replace(/\/+$/, '') === PARTNERS_WELCOME_PATH
  if (welcome !== atWelcome) return <Navigate to={welcome ? PARTNERS_WELCOME_PATH : PARTNERS_APP_PATH} replace />
  return <PartnerContext.Provider value={value}><Outlet /></PartnerContext.Provider>
}
