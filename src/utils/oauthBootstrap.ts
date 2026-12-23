// src/utils/oauthBootstrap.ts
import { AUTH_TOKEN_KEY } from '../config/api'
import { STORAGE_KEYS } from '../config/storage'
import { currentRoutePath } from '../config/languagePath'
import { HOME_PATH, LEGACY_HOME_PATH } from '../config/routes'
import i18n from '../i18n'
import {
  createFallbackOAuthUser,
  clearOAuthUrl,
  extractOAuthCallback,
  getOAuthErrorMessage,
  getOAuthSearchParams,
  OAUTH_FAILURE_PATH,
  parseOAuthUserFromToken,
} from './oauth'
import { isAdminRole, resolvePostLoginPath } from './postLoginRedirect'
import { markPostLoginLanding } from './adminReturn'
import { consumeReturnTo } from './authReturnTo'

const USER_KEY = STORAGE_KEYS.user
const OAUTH_ERROR_KEY = STORAGE_KEYS.oauthError

const OAUTH_URL_KEYS = ['accessToken', 'access_token', 'token', 'jwt', 'error', 'oauthError', 'user'] as const

/**
 * Process OAuth redirects before React mounts.
 * Backend: success → /home#accessToken=…, failure → /login?error=google_failed
 */
export function bootstrapOAuthFromUrl(): void {
  const { search, hash } = window.location
  const pathname = currentRoutePath()
  const params = getOAuthSearchParams(search, hash)
  const { accessToken, error, user } = extractOAuthCallback(params)

  if (accessToken) {
    const resolvedUser =
      user ?? parseOAuthUserFromToken(accessToken) ?? createFallbackOAuthUser()

    localStorage.setItem(AUTH_TOKEN_KEY, accessToken)
    localStorage.setItem(USER_KEY, JSON.stringify(resolvedUser))
    const landing = resolvePostLoginPath(resolvedUser.role, consumeReturnTo())
    // The token only carries the user id: the role is confirmed when the profile loads.
    if (!isAdminRole(resolvedUser.role)) markPostLoginLanding(landing)
    clearOAuthUrl(landing)
    return
  }

  if (error) {
    const message = getOAuthErrorMessage(error) ?? i18n.t('auth.oauth.failed')
    sessionStorage.setItem(OAUTH_ERROR_KEY, message)
    clearOAuthUrl(OAUTH_FAILURE_PATH)
    return
  }

  // Only strip leftover OAuth keys — other params (`?ref=` invite codes, anchors) must survive.
  const searchParams = new URLSearchParams(search)
  const oauthKeys = OAUTH_URL_KEYS.filter((key) => searchParams.has(key))
  const hashHasOAuth = OAUTH_URL_KEYS.some((key) => new RegExp(`(?:^#|&)${key}=`).test(hash))
  if ((pathname === HOME_PATH || pathname === LEGACY_HOME_PATH) && (oauthKeys.length || hashHasOAuth)) {
    for (const key of oauthKeys) searchParams.delete(key)
    const rest = searchParams.toString()
    clearOAuthUrl(`${HOME_PATH}${rest ? `?${rest}` : ''}${hashHasOAuth ? '' : hash}`)
  }
}

export function consumeOAuthError(): string | null {
  const message = sessionStorage.getItem(OAUTH_ERROR_KEY)
  if (message) {
    sessionStorage.removeItem(OAUTH_ERROR_KEY)
  }
  return message
}
