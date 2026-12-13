// src/components/routing/AdminLandingRedirect.tsx
import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ADMIN_DASHBOARD_PATH } from '../../config/routes'
import { useAuth } from '../../context/AuthContext'
import { consumePostLoginLanding, isAdminPath } from '../../utils/adminReturn'
import { isAdminRole } from '../../utils/postLoginRedirect'

/**
 * After an OAuth sign-in the landing page is chosen before the role is known, so an admin
 * would land on the storefront. Once the profile has loaded, move them to the dashboard —
 * but only if they are still on that landing page (never yank them from somewhere they went).
 */
export function AdminLandingRedirect() {
  const { isAuthenticated, profileLoading, user } = useAuth()
  const { pathname, search } = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    if (profileLoading || !isAuthenticated || !user) return
    const landing = consumePostLoginLanding()
    if (!landing || !isAdminRole(user.role)) return
    if (isAdminPath(pathname)) return
    if (`${pathname}${search}` !== landing && pathname !== landing) return
    navigate(ADMIN_DASHBOARD_PATH, { replace: true })
  }, [isAuthenticated, navigate, pathname, profileLoading, search, user])

  return null
}
