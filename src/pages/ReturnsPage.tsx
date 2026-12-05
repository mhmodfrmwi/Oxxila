// src/pages/ReturnsPage.tsx
import { Navigate, useSearchParams } from 'react-router-dom'
import { MY_ACCOUNT_PATH } from '../config/routes'

/**
 * Returns now live under Settings → "Request a return". Keep `/returns` (and `?order=` deep links
 * from older emails/bookmarks) working by forwarding with the query intact.
 */
export function ReturnsPage() {
  const [searchParams] = useSearchParams()
  const next = new URLSearchParams(searchParams)
  next.set('tab', 'returns')
  return <Navigate to={`${MY_ACCOUNT_PATH}?${next.toString()}`} replace />
}
