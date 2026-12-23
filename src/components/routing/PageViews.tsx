import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { isTrackedPath, trackPageView } from '../../lib/tracking'

/** Reports each storefront page once to the ad pixel; dashboards are never reported. */
export function PageViews() {
  const { pathname } = useLocation()
  useEffect(() => {
    if (isTrackedPath(pathname)) void trackPageView()
  }, [pathname])
  return null
}
