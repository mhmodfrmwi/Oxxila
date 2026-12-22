// src/components/ui/AppRouteFallback.tsx
import { useLocation } from 'react-router-dom'
import { ADMIN_PATH, PARTNERS_APP_PATH } from '../../config/routes'
import { AdminLoadingScreen } from '../admin/layout/AdminLoadingScreen'
import { PartnerLoading } from '../partners/PartnerLoading'
import { RouteFallback } from './RouteFallback'

export function AppRouteFallback() {
  const { pathname } = useLocation()

  if (pathname === ADMIN_PATH || pathname.startsWith(`${ADMIN_PATH}/`)) {
    return <AdminLoadingScreen />
  }

  if (pathname === PARTNERS_APP_PATH || pathname.startsWith(`${PARTNERS_APP_PATH}/`)) {
    return <PartnerLoading />
  }

  return <RouteFallback />
}
