// src/routes/partnerRoutes.tsx — the partner program pages: the public page, applying, the onboarding and the dashboard.
/* eslint-disable react-refresh/only-export-components -- a list of routes called from App, not a component to hot-reload */
import { lazy } from 'react'
import { Navigate, Route } from 'react-router-dom'
import {
  FORGOT_PASSWORD_PATH,
  PARTNERS_ACCOUNT_PATH,
  PARTNERS_APPLY_PATH,
  PARTNERS_APP_PATH,
  PARTNERS_CAMPAIGNS_PATH,
  PARTNERS_CHALLENGES_PATH,
  PARTNERS_DELIVERIES_PATH,
  PARTNERS_KNOWLEDGE_PATH,
  PARTNERS_LEVELS_PATH,
  PARTNERS_MESSAGES_PATH,
  PARTNERS_MONEY_PATH,
  PARTNERS_NOTIFICATIONS_PATH,
  PARTNERS_ONBOARDING_PATH,
  PARTNERS_PATH,
  PARTNERS_POINTS_PATH,
  PARTNERS_PRODUCTS_PATH,
} from '../config/routes'
import { currentRoutePath } from '../config/languagePath'
import { loadTexts } from '../i18n'
import { loadGuard, loadShell, loadHomePage, loadMoneyPage, loadPointsPage, loadCampaignsPage, loadChallengesPage, loadDeliveriesPage, loadProductsPage, loadLevelsPage, loadAccountPage, loadKnowledgePages, loadMessagesPages, startPartnerApp } from './partnerPages'

if (typeof window !== 'undefined') startPartnerApp(currentRoutePath())

const ProgramPage = lazy(() =>
  Promise.all([import('../pages/partners/ProgramPage'), loadTexts('partners')]).then(([module]) => ({ default: module.ProgramPage })),
)
const ApplyPage = lazy(() =>
  Promise.all([import('../pages/partners/ApplyPage'), loadTexts('partners')]).then(([module]) => ({ default: module.ApplyPage })),
)
const PartnerOnboardingPage = lazy(() =>
  import('../pages/partners/PartnerOnboardingPage').then((module) => ({ default: module.PartnerOnboardingPage })),
)
const PartnerHomePage = lazy(() =>
  loadHomePage().then((module) => ({ default: module.PartnerHomePage })),
)
const PartnerMoneyPage = lazy(() =>
  loadMoneyPage().then((module) => ({ default: module.PartnerMoneyPage })),
)
const PartnerPointsPage = lazy(() =>
  loadPointsPage().then((module) => ({ default: module.PartnerPointsPage })),
)
const PartnerChallengesPage = lazy(() =>
  loadChallengesPage().then((module) => ({ default: module.PartnerChallengesPage })),
)
const PartnerChallengePage = lazy(() =>
  import('../pages/partners/PartnerChallengePage').then((module) => ({ default: module.PartnerChallengePage })),
)
const PartnerLevelsPage = lazy(() =>
  loadLevelsPage().then((module) => ({ default: module.PartnerLevelsPage })),
)
const PartnerAccountPage = lazy(() =>
  loadAccountPage().then((module) => ({ default: module.PartnerAccountPage })),
)
const PartnerKnowledgePage = lazy(() =>
  loadKnowledgePages().then((module) => ({ default: module.PartnerKnowledgePage })),
)
const PartnerKnowledgeProductPage = lazy(() =>
  loadKnowledgePages().then((module) => ({ default: module.PartnerKnowledgeProductPage })),
)
const PartnerKnowledgeHowPage = lazy(() =>
  loadKnowledgePages().then((module) => ({ default: module.PartnerKnowledgeHowPage })),
)
const PartnerMessagesPage = lazy(() =>
  loadMessagesPages().then((module) => ({ default: module.PartnerMessagesPage })),
)
const PartnerTeamMessagePage = lazy(() =>
  loadMessagesPages().then((module) => ({ default: module.PartnerTeamMessagePage })),
)
const PartnerCampaignsPage = lazy(() =>
  loadCampaignsPage().then((module) => ({ default: module.PartnerCampaignsPage })),
)
const PartnerWorkPage = lazy(() =>
  import('../pages/partners/PartnerWorkPage').then((module) => ({ default: module.PartnerWorkPage })),
)
const PartnerIdeaPage = lazy(() =>
  import('../pages/partners/PartnerIdeaPage').then((module) => ({ default: module.PartnerIdeaPage })),
)
const PartnerInvitePage = lazy(() =>
  import('../pages/partners/PartnerInvitePage').then((module) => ({ default: module.PartnerInvitePage })),
)
const PartnerEntryPage = lazy(() =>
  import('../pages/partners/PartnerEntryPage').then((module) => ({ default: module.PartnerEntryPage })),
)
const PartnerProductsPage = lazy(() =>
  loadProductsPage().then((module) => ({ default: module.PartnerProductsPage })),
)
const PartnerGiftPage = lazy(() =>
  import('../pages/partners/PartnerGiftPage').then((module) => ({ default: module.PartnerGiftPage })),
)
const PartnerTrackPage = lazy(() =>
  import('../pages/partners/PartnerTrackPage').then((module) => ({ default: module.PartnerTrackPage })),
)
const PartnerNotificationsPage = lazy(() =>
  import('../pages/partners/PartnerNoticePages').then((module) => ({ default: module.PartnerNotificationsPage })),
)
const PartnerGuard = lazy(() =>
  loadGuard().then((module) => ({ default: module.PartnerGuard })),
)
const DashShell = lazy(() =>
  loadShell().then((module) => ({ default: module.DashShell })),
)
const PartnerDeliveriesPage = lazy(() =>
  loadDeliveriesPage().then((module) => ({ default: module.PartnerDeliveriesPage })),
)
const PartnerDeliveryPage = lazy(() =>
  import('../pages/partners/PartnerDeliveryPage').then((module) => ({ default: module.PartnerDeliveryPage })),
)
const PartnerAddContentPage = lazy(() =>
  import('../pages/partners/PartnerAddContentPage').then((module) => ({ default: module.PartnerAddContentPage })),
)
const PartnerTaskActionPage = lazy(() =>
  import('../pages/partners/PartnerTaskActionPage').then((module) => ({ default: module.PartnerTaskActionPage })),
)

/** Placed inside the app's <Routes>. */
export function partnerRoutes() {
  return (
    <>
      <Route path={PARTNERS_PATH} element={<ProgramPage />} />
      <Route path={PARTNERS_APPLY_PATH} element={<ApplyPage />} />
      {/* Links from the emails we sent while partners had their own sign-in. */}
      {['login', 'new-password', 'resend', 'welcome'].map((old) => (
        <Route key={old} path={`${PARTNERS_PATH}/${old}`} element={<Navigate to={PARTNERS_APP_PATH} replace />} />
      ))}
      {['forgot-password', 'reset-password/:token'].map((old) => (
        <Route key={old} path={`${PARTNERS_PATH}/${old}`} element={<Navigate to={FORGOT_PASSWORD_PATH} replace />} />
      ))}
      <Route element={<PartnerGuard />}>
        <Route path={PARTNERS_ONBOARDING_PATH} element={<PartnerOnboardingPage />} />
        <Route element={<DashShell />}>
          <Route path={PARTNERS_APP_PATH} element={<PartnerHomePage />} />
          <Route path={PARTNERS_NOTIFICATIONS_PATH} element={<PartnerNotificationsPage />} />
          <Route path={`${PARTNERS_NOTIFICATIONS_PATH}/:id`} element={<PartnerTeamMessagePage />} />
          <Route path={PARTNERS_MESSAGES_PATH} element={<PartnerMessagesPage />} />
          <Route path={`${PARTNERS_MESSAGES_PATH}/:id`} element={<PartnerTeamMessagePage />} />
          <Route path={PARTNERS_MONEY_PATH} element={<PartnerMoneyPage />} />
          <Route path={PARTNERS_POINTS_PATH} element={<PartnerPointsPage />} />
          <Route path={PARTNERS_LEVELS_PATH} element={<PartnerLevelsPage />} />
          <Route path={PARTNERS_KNOWLEDGE_PATH} element={<PartnerKnowledgePage />} />
          <Route path={`${PARTNERS_KNOWLEDGE_PATH}/how/:topic`} element={<PartnerKnowledgeHowPage />} />
          <Route path={`${PARTNERS_KNOWLEDGE_PATH}/products/:slug`} element={<PartnerKnowledgeProductPage />} />
          <Route path={PARTNERS_ACCOUNT_PATH} element={<PartnerAccountPage />} />
          <Route path={PARTNERS_CAMPAIGNS_PATH} element={<PartnerCampaignsPage />} />
          <Route path={`${PARTNERS_CAMPAIGNS_PATH}/c/:id`} element={<PartnerWorkPage type="campaign" />} />
          <Route path={`${PARTNERS_CAMPAIGNS_PATH}/b/:id`} element={<PartnerWorkPage type="batch" />} />
          <Route path={`${PARTNERS_CAMPAIGNS_PATH}/c/:id/invite`} element={<PartnerInvitePage type="campaign" />} />
          <Route path={`${PARTNERS_CAMPAIGNS_PATH}/b/:id/invite`} element={<PartnerInvitePage type="batch" />} />
          <Route path={`${PARTNERS_CAMPAIGNS_PATH}/c/:id/status`} element={<PartnerEntryPage type="campaign" />} />
          <Route path={`${PARTNERS_CAMPAIGNS_PATH}/b/:id/status`} element={<PartnerEntryPage type="batch" />} />
          <Route path={`${PARTNERS_CAMPAIGNS_PATH}/b/:id/apply`} element={<PartnerIdeaPage />} />
          <Route path={PARTNERS_CHALLENGES_PATH} element={<PartnerChallengesPage />} />
          <Route path={`${PARTNERS_CHALLENGES_PATH}/:id`} element={<PartnerChallengePage />} />
          <Route path={PARTNERS_DELIVERIES_PATH} element={<PartnerDeliveriesPage />} />
          <Route path={`${PARTNERS_DELIVERIES_PATH}/add`} element={<PartnerAddContentPage />} />
          <Route path={`${PARTNERS_DELIVERIES_PATH}/:kind/:item`} element={<PartnerDeliveryPage />} />
          <Route path={`${PARTNERS_DELIVERIES_PATH}/:kind/:item/extend`} element={<PartnerTaskActionPage action="extend" />} />
          <Route path={`${PARTNERS_DELIVERIES_PATH}/:kind/:item/problem`} element={<PartnerTaskActionPage action="problem" />} />
          <Route path={`${PARTNERS_DELIVERIES_PATH}/:kind/:item/quit`} element={<PartnerTaskActionPage action="quit" />} />
          <Route path={PARTNERS_PRODUCTS_PATH} element={<PartnerProductsPage />} />
          <Route path={`${PARTNERS_PRODUCTS_PATH}/gift/:id`} element={<PartnerGiftPage />} />
          <Route path={`${PARTNERS_PRODUCTS_PATH}/track/:id`} element={<PartnerTrackPage />} />
          <Route path={`${PARTNERS_APP_PATH}/*`} element={<Navigate to={PARTNERS_APP_PATH} replace />} />
        </Route>
      </Route>
    </>
  )
}
