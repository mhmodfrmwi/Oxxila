// Files of the partner dashboard's main pages, fetched ahead of time so nothing waits its turn.
import { PARTNERS_APP_PATH } from '../config/routes'
import { loadTexts } from '../i18n'

/** The onboarding and dashboard render inside this gate, so their texts come with it. */
export const loadGuard = () =>
  Promise.all([import('../components/partners/PartnerGuard'), loadTexts('partners')]).then(([module]) => module)
export const loadShell = () => import('../components/partners/DashShell')
export const loadHomePage = () => import('../pages/partners/PartnerHomePage')
export const loadMoneyPage = () => import('../pages/partners/PartnerMoneyPage')
export const loadPointsPage = () => import('../pages/partners/PartnerPointsPage')
export const loadCampaignsPage = () => import('../pages/partners/PartnerCampaignsPage')
export const loadChallengesPage = () => import('../pages/partners/PartnerChallengesPage')
export const loadDeliveriesPage = () => import('../pages/partners/PartnerDeliveriesPage')
export const loadProductsPage = () => import('../pages/partners/PartnerProductsPage')
export const loadLevelsPage = () => import('../pages/partners/PartnerLevelsPage')
export const loadKnowledgePages = () => import('../pages/partners/PartnerKnowledgePages')
export const loadAccountPage = () => import('../pages/partners/PartnerAccountPage')
export const loadMessagesPages = () => import('../pages/partners/PartnerMessagesPages')

const OTHER_PAGES = [loadHomePage, loadCampaignsPage, loadMoneyPage, loadPointsPage, loadDeliveriesPage, loadProductsPage, loadChallengesPage, loadLevelsPage, loadMessagesPages, loadKnowledgePages, loadAccountPage]
const WARM_AFTER_MS = 2000

/** Opened straight on the dashboard: the gate, the frame and the home page come together, not one after another. */
export function startPartnerApp(pathname: string) {
  if (pathname !== PARTNERS_APP_PATH && !pathname.startsWith(`${PARTNERS_APP_PATH}/`)) return
  const files = [loadGuard, loadShell, ...(pathname.replace(/\/+$/, '') === PARTNERS_APP_PATH ? [loadHomePage] : [])]
  for (const load of files) load().catch(() => {}) // the page itself asks again and shows any problem
}

/** The rest of the menu, once the first page has settled; not on a connection that asks to save data. */
export function warmPartnerPages() {
  if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return
  const timer = window.setTimeout(() => {
    for (const load of OTHER_PAGES) load().catch(() => {})
  }, WARM_AFTER_MS)
  return () => window.clearTimeout(timer)
}
