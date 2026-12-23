import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { currentRoutePath } from '../../config/languagePath'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { getPartnerHome } from '../../api/partnerDash'
import { getPartnerShell } from '../../api/partnerHub'
import {
  LOGIN_PATH,
  PARTNERS_APP_PATH,
  PARTNERS_APPLY_PATH,
  PARTNERS_ONBOARDING_PATH,
} from '../../config/routes'
import { STORAGE_KEYS } from '../../config/storage'
import { useAuth } from '../../context/AuthContext'
import { ApiError } from '../../lib/api'
import type { PartnerShell } from '../../types/partnerHub'
import { rememberReturnTo } from '../../utils/authReturnTo'
import { PartnerContext } from './partnerContext'
import { PartnerLoading } from './PartnerLoading'
import { loadPage, prefetchPage } from './pageCache'
import { ShareDialog } from './share/ShareDialog'
import { PButton } from './ui'

/** The frame as last read for this account; a partner who has not been through the welcome is always asked for. */
function rememberedShell(userId?: string): PartnerShell | null {
  try {
    const kept = JSON.parse(localStorage.getItem(STORAGE_KEYS.partnerShell) ?? 'null') as { userId: string; shell: PartnerShell } | null
    return kept && userId && kept.userId === userId && kept.shell?.code && kept.shell.tabs ? kept.shell : null
  } catch {
    return null
  }
}

function rememberShell(userId: string, shell: PartnerShell | null) {
  try {
    if (shell && !shell.isNew) localStorage.setItem(STORAGE_KEYS.partnerShell, JSON.stringify({ userId, shell }))
    else localStorage.removeItem(STORAGE_KEYS.partnerShell)
  } catch {
    /* storage is full or off: the frame is just read again next time */
  }
}

/** Lets a partner in, and sends everyone else to the page they need. */
export function PartnerGuard() {
  const { t } = useTranslation('hub')
  const { isAuthenticated, user } = useAuth()
  const { pathname, search } = useLocation()
  const [shell, setShell] = useState<PartnerShell | null>(() => rememberedShell(user?.id))
  const [fresh, setFresh] = useState(false)
  const [problem, setProblem] = useState<'' | 'not-partner' | 'failed'>('')
  const [attempt, setAttempt] = useState(0)
  const userId = user?.id

  useEffect(() => {
    if (isAuthenticated && userId && shell) rememberShell(userId, shell)
  }, [isAuthenticated, userId, shell])

  useEffect(() => {
    if (!isAuthenticated) return
    let active = true
    // The home page's numbers are asked for together with the frame, not after it.
    if (userId && currentRoutePath().replace(/\/+$/, '') === PARTNERS_APP_PATH) prefetchPage(`${userId}:home`, getPartnerHome)
    loadPage(`${userId}:shell`, getPartnerShell)
      .then((response) => {
        if (!active) return
        setProblem('')
        setShell(response.data ?? null)
        setFresh(true)
      })
      .catch((error: unknown) => {
        if (!active) return
        const code = error instanceof ApiError ? error.code : undefined
        if (code === 'NOT_PARTNER' && userId) rememberShell(userId, null)
        setProblem(code === 'NOT_PARTNER' ? 'not-partner' : 'failed')
      })
    return () => {
      active = false
    }
  }, [isAuthenticated, userId, attempt])

  const update = useCallback((patch: Partial<PartnerShell>) => setShell((s) => (s ? { ...s, ...patch } : s)), [])
  const [sharing, setSharing] = useState<'' | 'ways' | 'qr'>('')
  const value = useMemo(() => (shell ? { shell, fresh, update, openShare: setSharing } : null), [shell, fresh, update])

  if (!isAuthenticated) {
    // Just signed out (or the session ended): whoever did it is already moving them on.
    return shell ? <PartnerLoading /> : <SignInFirst from={`${pathname}${search}`} />
  }
  if (problem === 'not-partner') return <Navigate to={PARTNERS_APPLY_PATH} replace />
  // With a frame already on screen a failed refresh is not worth an error page; each page reports its own.
  if (problem === 'failed' && !shell) {
    return (
      <main className="pp pp-page flex flex-col items-center justify-center gap-4 px-5 text-center">
        <p role="alert">{t('loadFailed')}</p>
        <PButton onClick={() => { setProblem(''); setAttempt((n) => n + 1) }}>{t('retry')}</PButton>
      </main>
    )
  }
  if (!value) return <PartnerLoading />

  // Once, before anything else; a paused account has nothing to be introduced to.
  const onboarding = value.shell.isNew && !value.shell.suspended
  const atOnboarding = pathname.replace(/\/+$/, '') === PARTNERS_ONBOARDING_PATH
  if (onboarding !== atOnboarding) return <Navigate to={onboarding ? PARTNERS_ONBOARDING_PATH : PARTNERS_APP_PATH} replace />
  return (
    <PartnerContext.Provider value={value}>
      <Outlet />
      {sharing ? <ShareDialog shell={value.shell} start={sharing} onClose={() => setSharing('')} /> : null}
    </PartnerContext.Provider>
  )
}

/** To the store's sign-in, and back here after it, Google and Facebook included. */
function SignInFirst({ from }: { from: string }) {
  const { t } = useTranslation('hub')
  useEffect(() => rememberReturnTo(from), [from])
  return <Navigate to={LOGIN_PATH} replace state={{ from, message: t('signIn.forDashboard') }} />
}
