import { useLayoutEffect, useMemo, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  clearOAuthUrl,
  extractOAuthCallback,
  getOAuthErrorMessage,
  getOAuthSearchParams,
  OAUTH_FAILURE_PATH,
} from '../utils/oauth'
import { consumeOAuthError } from '../utils/oauthBootstrap'
import { isAdminRole, resolvePostLoginPath } from '../utils/postLoginRedirect'
import { markPostLoginLanding } from '../utils/adminReturn'
import { consumeReturnTo } from '../utils/authReturnTo'

const OAUTH_URL_KEYS = ['accessToken', 'access_token', 'token', 'jwt', 'error', 'oauthError', 'user'] as const

/** Fallback OAuth handler when bootstrap did not run (e.g. client-side navigation). */
export function useOAuthCallback() {
  const location = useLocation()
  const navigate = useNavigate()
  const { setSession } = useAuth()
  const handledRef = useRef(false)

  const params = useMemo(
    () => getOAuthSearchParams(location.search, location.hash),
    [location.search, location.hash],
  )
  const { accessToken, error, user } = useMemo(() => extractOAuthCallback(params), [params])
  const oauthError = getOAuthErrorMessage(error)

  useLayoutEffect(() => {
    if (handledRef.current) return

    if (accessToken) {
      handledRef.current = true
      setSession(accessToken, user)
      const nextPath = resolvePostLoginPath(user?.role, consumeReturnTo())
      // Role is unknown until the profile loads; AdminLandingRedirect moves admins on.
      if (!isAdminRole(user?.role)) markPostLoginLanding(nextPath)
      clearOAuthUrl(nextPath)
      if (location.pathname !== nextPath) {
        navigate(nextPath, { replace: true })
      }
      return
    }

    if (error) {
      handledRef.current = true
      consumeOAuthError()
      const message = oauthError ?? 'Social sign-in failed. Please try again.'
      clearOAuthUrl(OAUTH_FAILURE_PATH)
      navigate(OAUTH_FAILURE_PATH, {
        replace: true,
        state: { oauthError: message },
      })
      return
    }

    // Leftover OAuth keys only (e.g. `?user=`): strip those and keep every other param/hash —
    // wiping the whole query broke deep links like `?tab=returns`, `?ref=CODE` and `#privacy`.
    const search = new URLSearchParams(location.search)
    const oauthKeysInSearch = OAUTH_URL_KEYS.filter((key) => search.has(key))
    const hashHasOAuth = OAUTH_URL_KEYS.some((key) => new RegExp(`(?:^#|&)${key}=`).test(location.hash))
    if (oauthKeysInSearch.length || hashHasOAuth) {
      for (const key of oauthKeysInSearch) search.delete(key)
      const rest = search.toString()
      clearOAuthUrl(`${location.pathname || '/'}${rest ? `?${rest}` : ''}${hashHasOAuth ? '' : location.hash}`)
    }
  }, [
    accessToken,
    error,
    location.hash,
    location.pathname,
    location.search,
    navigate,
    oauthError,
    setSession,
    user,
  ])

  return { oauthError }
}
