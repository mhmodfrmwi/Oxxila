import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { AppRoot } from './AppRoot.tsx'
import { bootstrapOAuthFromUrl } from './utils/oauthBootstrap.ts'
import { captureGuestKeyFromUrl } from './lib/guestAccess.ts'
import { i18nReady } from './i18n'
import { firstScreenShown } from './lib/firstScreen.ts'
import { preloadCurrentPage } from './routes/earlyPages.tsx'

captureGuestKeyFromUrl()
// With the first screen drawn there is something to look at, so the page's code is waited for; if it fails, the app
// starts anyway and shows its own error.
const pageReady = firstScreenShown() ? preloadCurrentPage().catch(() => undefined) : undefined
void Promise.all([i18nReady, pageReady]).then(() => {
  bootstrapOAuthFromUrl()

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <AppRoot />
    </StrictMode>,
  )
})
