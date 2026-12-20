// src/routes/adminPartnerRoutes.tsx — the team's partner pages, under /admin.
/* eslint-disable react-refresh/only-export-components -- a list of routes called from App, not a component to hot-reload */
import { lazy } from 'react'
import { Route } from 'react-router-dom'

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
const AdminPartnerMoneyPage = lazy(() =>
  import('../pages/admin/AdminPartnerMoneyPage').then((module) => ({ default: module.AdminPartnerMoneyPage })),
)
const AdminPartnerApplicationsPage = lazy(() =>
  import('../pages/admin/AdminPartnerApplicationsPage').then((module) => ({ default: module.AdminPartnerApplicationsPage })),
)
const AdminPartnerChallengesPage = lazy(() =>
  import('../pages/admin/AdminPartnerChallengesPage').then((module) => ({ default: module.AdminPartnerChallengesPage })),
)
const AdminPartnerChallengesRoundsPage = lazy(() =>
  import('../pages/admin/AdminPartnerChallengesRoundsPage').then((module) => ({ default: module.AdminPartnerChallengesRoundsPage })),
)
const AdminPartnerChallengesRoundPage = lazy(() =>
  import('../pages/admin/AdminPartnerChallengesRoundPage').then((module) => ({ default: module.AdminPartnerChallengesRoundPage })),
)
const AdminPartnerChallengesManagePage = lazy(() =>
  import('../pages/admin/AdminPartnerChallengesManagePage').then((module) => ({ default: module.AdminPartnerChallengesManagePage })),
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
const AdminPartnerPrBatchesPage = lazy(() =>
  import('../pages/admin/AdminPartnerPrBatchesPage').then((module) => ({ default: module.AdminPartnerPrBatchesPage })),
)
const AdminPartnerPrBatchPage = lazy(() =>
  import('../pages/admin/AdminPartnerPrBatchPage').then((module) => ({ default: module.AdminPartnerPrBatchPage })),
)
const AdminPartnerPrBatchFormPage = lazy(() =>
  import('../pages/admin/AdminPartnerPrBatchFormPage').then((module) => ({ default: module.AdminPartnerPrBatchFormPage })),
)
const AdminPartnerPrStockPage = lazy(() =>
  import('../pages/admin/AdminPartnerPrStockPage').then((module) => ({ default: module.AdminPartnerPrStockPage })),
)
const AdminPartnerContentPage = lazy(() =>
  import('../pages/admin/AdminPartnerContentPage').then((module) => ({ default: module.AdminPartnerContentPage })),
)
const AdminPartnerContentItemPage = lazy(() =>
  import('../pages/admin/AdminPartnerContentItemPage').then((module) => ({ default: module.AdminPartnerContentItemPage })),
)
const AdminPartnerDeliveriesPage = lazy(() =>
  import('../pages/admin/AdminPartnerDeliveriesPage').then((module) => ({ default: module.AdminPartnerDeliveriesPage })),
)
const AdminPartnerUploadsPage = lazy(() =>
  import('../pages/admin/AdminPartnerUploadsPage').then((module) => ({ default: module.AdminPartnerUploadsPage })),
)
const AdminPartnerLibraryPage = lazy(() =>
  import('../pages/admin/AdminPartnerLibraryPage').then((module) => ({ default: module.AdminPartnerLibraryPage })),
)
const AdminPartnerLibraryFolderPage = lazy(() =>
  import('../pages/admin/AdminPartnerLibraryFolderPage').then((module) => ({ default: module.AdminPartnerLibraryFolderPage })),
)
const AdminPartnerContentSettingsPage = lazy(() =>
  import('../pages/admin/AdminPartnerContentSettingsPage').then((module) => ({ default: module.AdminPartnerContentSettingsPage })),
)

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
      <Route path="partners/challenges" element={<AdminPartnerChallengesPage />} />
      <Route path="partners/challenges/rounds" element={<AdminPartnerChallengesRoundsPage />} />
      <Route path="partners/challenges/rounds/:id" element={<AdminPartnerChallengesRoundPage />} />
      <Route path="partners/challenges/manage" element={<AdminPartnerChallengesManagePage />} />
      <Route path="partners/campaigns" element={<AdminPartnerCampaignsPage mode="active" />} />
      <Route path="partners/campaigns/done" element={<AdminPartnerCampaignsPage mode="done" />} />
      <Route path="partners/campaigns/new" element={<AdminPartnerCampaignFormPage />} />
      <Route path="partners/campaigns/:id" element={<AdminPartnerCampaignPage />} />
      <Route path="partners/campaigns/:id/edit" element={<AdminPartnerCampaignFormPage />} />
      <Route path="partners/pr" element={<AdminPartnerPrBatchesPage />} />
      <Route path="partners/pr/new" element={<AdminPartnerPrBatchFormPage />} />
      <Route path="partners/pr/stock" element={<AdminPartnerPrStockPage />} />
      <Route path="partners/pr/batches/:id" element={<AdminPartnerPrBatchPage />} />
      <Route path="partners/pr/batches/:id/edit" element={<AdminPartnerPrBatchFormPage />} />
      <Route path="partners/content" element={<AdminPartnerContentPage />} />
      <Route path="partners/content/item/:id" element={<AdminPartnerContentItemPage />} />
      <Route path="partners/content/deliveries" element={<AdminPartnerDeliveriesPage />} />
      <Route path="partners/content/deliveries/:kind/:ref" element={<AdminPartnerDeliveriesPage />} />
      <Route path="partners/content/uploads" element={<AdminPartnerUploadsPage />} />
      <Route path="partners/content/library" element={<AdminPartnerLibraryPage />} />
      <Route path="partners/content/library/:by/:key" element={<AdminPartnerLibraryFolderPage />} />
      <Route path="partners/content/settings" element={<AdminPartnerContentSettingsPage />} />
      <Route path="partners/withdrawals" element={<AdminPartnerMoneyPage mode="open" />} />
      <Route path="partners/withdrawals/paid" element={<AdminPartnerMoneyPage mode="paid" />} />
      <Route path="partners/rules" element={<AdminPartnerRulesPage />} />
    </>
  )
}
