import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { AppRoot } from './AppRoot.tsx'
import { bootstrapOAuthFromUrl } from './utils/oauthBootstrap.ts'
import { captureGuestKeyFromUrl } from './lib/guestAccess.ts'
import { i18nReady } from './i18n'

captureGuestKeyFromUrl()
void i18nReady.then(() => {
  bootstrapOAuthFromUrl()

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <AppRoot />
    </StrictMode>,
  )
})
