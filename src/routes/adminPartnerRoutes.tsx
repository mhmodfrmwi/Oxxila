// src/routes/adminPartnerRoutes.tsx — the team's partner pages, under /admin.
/* eslint-disable react-refresh/only-export-components -- a list of routes called from App, not a component to hot-reload */
import { lazy } from 'react'
import { Navigate, Route, useParams } from 'react-router-dom'
import { ADMIN_MEDIA_PATH, ADMIN_PARTNER_CHALLENGES_PATH, ADMIN_PARTNER_PR_PATH, ADMIN_PARTNER_UPLOADS_PATH, adminLibraryFolderPath } from '../config/routes'

const AdminPartnerOverviewPage = lazy(() =>
  import('../pages/admin/AdminPartnerOverviewPage').then((module) => ({ default: module.AdminPartnerOverviewPage })),
)
const AdminPartnerDirectoryPage = lazy(() =>
  import('../pages/admin/AdminPartnerDirectoryPage').then((module) => ({ default: module.AdminPartnerDirectoryPage })),
)
const AdminPartnerPage = lazy(() =>
  import('../pages/admin/AdminPartnerPage').then((module) => ({ default: module.AdminPartnerPage })),
)
const AdminPartnerLevelsPage = lazy(() =>
  import('../pages/admin/AdminPartnerLevelsPage').then((module) => ({ default: module.AdminPartnerLevelsPage })),
)
const AdminPartnerViewPage = lazy(() =>
  import('../pages/admin/AdminPartnerViewPage').then((module) => ({ default: module.AdminPartnerViewPage })),
)
const AdminPartnerMessagesPage = lazy(() =>
  import('../pages/admin/AdminPartnerMessagesPage').then((module) => ({ default: module.AdminPartnerMessagesPage })),
)
const AdminPartnerRulesPage = lazy(() =>
  import('../pages/admin/AdminPartnerRulesPage').then((module) => ({ default: module.AdminPartnerRulesPage })),
)
const AdminPartnerWorkReviewPage = lazy(() =>
  import('../pages/admin/AdminPartnerWorkReviewPage').then((module) => ({ default: module.AdminPartnerWorkReviewPage })),
)
const AdminPartnerAutomationPage = lazy(() =>
  import('../pages/admin/AdminPartnerAutomationPage').then((module) => ({ default: module.AdminPartnerAutomationPage })),
)
const AdminPartnerActivityPage = lazy(() =>
  import('../pages/admin/AdminPartnerActivityPage').then((module) => ({ default: module.AdminPartnerActivityPage })),
)
const AdminPartnerGroupsPage = lazy(() =>
  import('../pages/admin/AdminPartnerGroupsPage').then((module) => ({ default: module.AdminPartnerGroupsPage })),
)
const AdminPartnerContestPage = lazy(() =>
  import('../pages/admin/AdminPartnerContestPage').then((module) => ({ default: module.AdminPartnerContestPage })),
)
const AdminPartnerRiskPage = lazy(() =>
  import('../pages/admin/AdminPartnerRiskPage').then((module) => ({ default: module.AdminPartnerRiskPage })),
)
const AdminPartnerMoneyPage = lazy(() =>
  import('../pages/admin/AdminPartnerMoneyPage').then((module) => ({ default: module.AdminPartnerMoneyPage })),
)
const AdminPartnerApplicationsPage = lazy(() =>
  import('../pages/admin/AdminPartnerApplicationsPage').then((module) => ({ default: module.AdminPartnerApplicationsPage })),
)
const AdminPartnerChallengesPage = lazy(() =>
  import('../pages/admin/AdminPartnerChallengesPage').then((module) => ({ default: module.AdminPartnerChallengesPage })),
)
const AdminPartnerChallengesRoundPage = lazy(() =>
  import('../pages/admin/AdminPartnerChallengesRoundPage').then((module) => ({ default: module.AdminPartnerChallengesRoundPage })),
)
const AdminPartnerChallengePage = lazy(() =>
  import('../pages/admin/AdminPartnerChallengePage').then((module) => ({ default: module.AdminPartnerChallengePage })),
)
const AdminPartnerCampaignsPage = lazy(() =>
  import('../pages/admin/AdminPartnerCampaignsPage').then((module) => ({ default: module.AdminPartnerCampaignsPage })),
)
const AdminPartnerCampaignPage = lazy(() =>
  import('../pages/admin/AdminPartnerCampaignPage').then((module) => ({ default: module.AdminPartnerCampaignPage })),
)
const AdminPartnerCampaignFormPage = lazy(() =>
  import('../pages/admin/AdminPartnerCampaignFormPage').then((module) => ({ default: module.AdminPartnerCampaignFormPage })),
)
const AdminPartnerPrPage = lazy(() =>
  import('../pages/admin/AdminPartnerPrPage').then((module) => ({ default: module.AdminPartnerPrPage })),
)
const AdminPartnerPrBatchPage = lazy(() =>
  import('../pages/admin/AdminPartnerPrBatchPage').then((module) => ({ default: module.AdminPartnerPrBatchPage })),
)
const AdminPartnerPrBatchFormPage = lazy(() =>
  import('../pages/admin/AdminPartnerPrBatchFormPage').then((module) => ({ default: module.AdminPartnerPrBatchFormPage })),
)
const AdminPartnerContentPage = lazy(() =>
  import('../pages/admin/AdminPartnerContentPage').then((module) => ({ default: module.AdminPartnerContentPage })),
)
const AdminPartnerLooseContentPage = lazy(() =>
  import('../pages/admin/AdminPartnerLooseContentPage').then((module) => ({ default: module.AdminPartnerLooseContentPage })),
)
const AdminPartnerUnownedContentPage = lazy(() =>
  import('../pages/admin/AdminPartnerUnownedContentPage').then((module) => ({ default: module.AdminPartnerUnownedContentPage })),
)
const AdminPartnerContentItemPage = lazy(() =>
  import('../pages/admin/AdminPartnerContentItemPage').then((module) => ({ default: module.AdminPartnerContentItemPage })),
)
const AdminPartnerDeliveriesPage = lazy(() =>
  import('../pages/admin/AdminPartnerDeliveriesPage').then((module) => ({ default: module.AdminPartnerDeliveriesPage })),
)
const AdminPartnerLibraryFolderPage = lazy(() =>
  import('../pages/admin/AdminPartnerLibraryFolderPage').then((module) => ({ default: module.AdminPartnerLibraryFolderPage })),
)
const AdminPartnerContentSettingsPage = lazy(() =>
  import('../pages/admin/AdminPartnerContentSettingsPage').then((module) => ({ default: module.AdminPartnerContentSettingsPage })),
)
const AdminPartnerKnowledgePage = lazy(() =>
  import('../pages/admin/AdminPartnerKnowledgePage').then((module) => ({ default: module.AdminPartnerKnowledgePage })),
)
const AdminPartnerKnowledgeProductPage = lazy(() =>
  import('../pages/admin/AdminPartnerKnowledgePage').then((module) => ({ default: module.AdminPartnerKnowledgeProductPage })),
)
const AdminPartnerKnowledgeHowReadPage = lazy(() =>
  import('../pages/admin/AdminPartnerKnowledgePage').then((module) => ({ default: module.AdminPartnerKnowledgeHowReadPage })),
)
const AdminPartnerKnowledgeHowPage = lazy(() =>
  import('../pages/admin/AdminPartnerKnowledgeHowPages').then((module) => ({ default: module.AdminPartnerKnowledgeHowPage })),
)
const AdminPartnerKnowledgeHowEditPage = lazy(() =>
  import('../pages/admin/AdminPartnerKnowledgeHowPages').then((module) => ({ default: module.AdminPartnerKnowledgeHowEditPage })),
)
const AdminPartnerKnowledgeEntriesPage = lazy(() =>
  import('../pages/admin/AdminPartnerKnowledgeEntriesPage').then((module) => ({ default: module.AdminPartnerKnowledgeEntriesPage })),
)
const AdminPartnerKnowledgeGuidesPage = lazy(() =>
  import('../pages/admin/AdminPartnerKnowledgeGuidesPage').then((module) => ({ default: module.AdminPartnerKnowledgeGuidesPage })),
)
const AdminPartnerKnowledgeGuidePage = lazy(() =>
  import('../pages/admin/AdminPartnerKnowledgeGuidePage').then((module) => ({ default: module.AdminPartnerKnowledgeGuidePage })),
)
const AdminPartnerKnowledgeMediaPage = lazy(() =>
  import('../pages/admin/AdminPartnerKnowledgeMediaPage').then((module) => ({ default: module.AdminPartnerKnowledgeMediaPage })),
)

/** Folder addresses from when partner work had a library of its own. */
function OldLibraryFolder() {
  const { by = 'task', key = '' } = useParams()
  return <Navigate to={adminLibraryFolderPath(by as 'task' | 'partner' | 'day', key)} replace />
}

/** Placed inside the admin layout route. */
export function adminPartnerRoutes() {
  return (
    <>
      <Route path="partners" element={<AdminPartnerOverviewPage />} />
      <Route path="partners/list" element={<AdminPartnerDirectoryPage />} />
      <Route path="partners/list/:id" element={<AdminPartnerPage />} />
      <Route path="partners/applications" element={<AdminPartnerApplicationsPage />} />
      <Route path="partners/levels" element={<AdminPartnerLevelsPage />} />
      <Route path="partners/view" element={<AdminPartnerViewPage />} />
      <Route path="partners/messages" element={<AdminPartnerMessagesPage />} />
      <Route path="partners/challenges" element={<AdminPartnerChallengesPage mode="list" />} />
      <Route path="partners/challenges/rounds" element={<AdminPartnerChallengesPage key="past" mode="past" />} />
      <Route path="partners/challenges/rounds/:id" element={<AdminPartnerChallengesRoundPage />} />
      <Route path="partners/challenges/manage" element={<Navigate to={ADMIN_PARTNER_CHALLENGES_PATH} replace />} />
      <Route path="partners/challenges/:id" element={<AdminPartnerChallengePage />} />
      <Route path="partners/campaigns" element={<AdminPartnerCampaignsPage mode="active" />} />
      <Route path="partners/campaigns/done" element={<AdminPartnerCampaignsPage mode="done" />} />
      <Route path="partners/campaigns/new" element={<AdminPartnerCampaignFormPage />} />
      <Route path="partners/campaigns/:id" element={<AdminPartnerCampaignPage />} />
      <Route path="partners/campaigns/:id/edit" element={<AdminPartnerCampaignFormPage />} />
      <Route path="partners/pr" element={<AdminPartnerPrPage />} />
      <Route path="partners/pr/new" element={<AdminPartnerPrBatchFormPage />} />
      <Route path="partners/pr/stock" element={<Navigate to={ADMIN_PARTNER_PR_PATH} replace />} />
      <Route path="partners/pr/batches/:id" element={<AdminPartnerPrBatchPage />} />
      <Route path="partners/pr/batches/:id/edit" element={<AdminPartnerPrBatchFormPage />} />
      <Route path="partners/content" element={<AdminPartnerContentPage />} />
      <Route path="partners/content/item/:id" element={<AdminPartnerContentItemPage />} />
      <Route path="partners/content/loose" element={<AdminPartnerLooseContentPage />} />
      <Route path="partners/content/unowned" element={<AdminPartnerUnownedContentPage />} />
      <Route path="partners/content/deliveries" element={<AdminPartnerDeliveriesPage />} />
      <Route path="partners/content/deliveries/:kind/:ref" element={<AdminPartnerDeliveriesPage />} />
      <Route path="partners/content/uploads" element={<Navigate to={ADMIN_PARTNER_UPLOADS_PATH} replace />} />
      <Route path="media/partners/:by/:key" element={<AdminPartnerLibraryFolderPage />} />
      <Route path="partners/content/library" element={<Navigate to={`${ADMIN_MEDIA_PATH}?tab=partners`} replace />} />
      <Route path="partners/content/library/:by/:key" element={<OldLibraryFolder />} />
      <Route path="partners/content/settings" element={<AdminPartnerContentSettingsPage />} />
      <Route path="partners/knowledge" element={<AdminPartnerKnowledgePage />} />
      <Route path="partners/knowledge/products/:slug" element={<AdminPartnerKnowledgeProductPage />} />
      <Route path="partners/knowledge/how/:topic" element={<AdminPartnerKnowledgeHowReadPage />} />
      <Route path="partners/knowledge/systems" element={<AdminPartnerKnowledgeHowPage />} />
      <Route path="partners/knowledge/systems/:topic" element={<AdminPartnerKnowledgeHowEditPage />} />
      <Route path="partners/knowledge/faqs" element={<AdminPartnerKnowledgeEntriesPage key="faq" kind="faq" />} />
      <Route path="partners/knowledge/templates" element={<AdminPartnerKnowledgeEntriesPage key="template" kind="template" />} />
      <Route path="partners/knowledge/guides" element={<AdminPartnerKnowledgeGuidesPage />} />
      <Route path="partners/knowledge/guides/:id" element={<AdminPartnerKnowledgeGuidePage />} />
      <Route path="partners/knowledge/media" element={<AdminPartnerKnowledgeMediaPage />} />
      <Route path="partners/withdrawals" element={<AdminPartnerMoneyPage mode="open" />} />
      <Route path="partners/withdrawals/paid" element={<AdminPartnerMoneyPage mode="paid" />} />
      <Route path="partners/work-review" element={<AdminPartnerWorkReviewPage />} />
      <Route path="partners/automation" element={<AdminPartnerAutomationPage />} />
      <Route path="partners/groups" element={<AdminPartnerGroupsPage />} />
      <Route path="partners/activity" element={<AdminPartnerActivityPage />} />
      <Route path="partners/contest" element={<AdminPartnerContestPage />} />
      <Route path="partners/review" element={<AdminPartnerRiskPage />} />
      <Route path="partners/rules" element={<AdminPartnerRulesPage />} />
    </>
  )
}
