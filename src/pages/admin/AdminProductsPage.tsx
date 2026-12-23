// src/pages/admin/AdminProductsPage.tsx
import { Plus } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { FormulaSpecsDrawer } from '../../components/admin/products/FormulaSpecsDrawer'
import { ProductsCatalogStatusTabs } from '../../components/admin/products/ProductsCatalogStatusTabs'
import { ProductsCatalogTable } from '../../components/admin/products/ProductsCatalogTable'
import { ProductsCatalogToolbar } from '../../components/admin/products/ProductsCatalogToolbar'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { useAdminProducts } from '../../hooks/useAdminProducts'
import { useAdminUrlOpen } from '../../hooks/useAdminUrlOpen'
import type { FormulaSpecsMode } from '../../hooks/useFormulaSpecsDrawer'
import { cn } from '../../lib/cn'
import type { ApiProduct } from '../../types/catalog'
import { adminButtonClasses } from '../../components/admin/ui/adminButtonStyles'

/**
 * Products Catalog + Formula Specs drawer (Phase 2A/2B).
 */
export function AdminProductsPage() {
  const { t } = useTranslation()
  const catalog = useAdminProducts()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerMode, setDrawerMode] = useState<FormulaSpecsMode>('create')
  const [editingId, setEditingId] = useState<string | null>(null)

  useEffect(() => {
    if (!filtersOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (drawerOpen) return
      setFiltersOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [filtersOpen, drawerOpen])

  const [focusVideos, setFocusVideos] = useState(false)
  /** Videos were saved while the drawer was open: the list's counts are old. */
  const videosSaved = useRef(false)

  const openCreate = useCallback(() => {
    setFocusVideos(false)
    setDrawerMode('create')
    setEditingId(null)
    setDrawerOpen(true)
  }, [])

  const openEdit = useCallback((productId: string, videos = false) => {
    setFocusVideos(videos)
    setDrawerMode('edit')
    setEditingId(productId)
    setDrawerOpen(true)
  }, [])

  useAdminUrlOpen((id, section) => openEdit(id, section === 'videos'))

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false)
    setEditingId(null)
    if (videosSaved.current) catalog.reload()
    videosSaved.current = false
  }, [catalog])

  const handleSaved = useCallback((product: ApiProduct) => {
    // A new product stays open: its bundle and search texts can only be added once it exists.
    if (drawerMode === 'create') openEdit(product._id)
    else closeDrawer()
    catalog.reload()
  }, [catalog, closeDrawer, drawerMode, openEdit])

  const handleArchived = useCallback(() => {
    closeDrawer()
    catalog.reload()
  }, [catalog, closeDrawer])

  const handleRestored = useCallback(() => {
    closeDrawer()
    catalog.reload()
  }, [catalog, closeDrawer])

  const handleDeleted = useCallback(() => {
    closeDrawer()
    catalog.reload()
  }, [catalog, closeDrawer])

  const failed = Boolean(catalog.error) && !catalog.loading && catalog.products.length === 0
  const staleError = Boolean(catalog.error) && catalog.products.length > 0
  const currentPage = catalog.pagination?.currentPage ?? catalog.filters.page
  const totalPages = Math.max(catalog.pagination?.numberOfPages ?? 1, 1)
  const totalCount = catalog.pagination?.totalDocuments ?? catalog.products.length
  const showingCount = catalog.products.length
  const isArchivedTab = catalog.filters.catalogTab === 'archived'

  const emptyTitle = catalog.hasActiveFilters
    ? t('admin.products.emptyFilteredTitle')
    : isArchivedTab
      ? t('admin.products.emptyArchivedTitle')
      : t('admin.products.emptyTitle')
  const emptyDescription = catalog.hasActiveFilters
    ? t('admin.products.emptyFilteredDescription')
    : isArchivedTab
      ? t('admin.products.emptyArchivedDescription')
      : t('admin.products.emptyDescription')

  return (
    <>
      <AdminPageHeader
        title={t('admin.products.title')}
        subtitle={t('admin.products.subtitle')}
        actions={
          <button
            type="button"
            onClick={openCreate}
            className={cn(adminButtonClasses({ variant: 'primary', size: 'md' }))}
            aria-label={t('admin.products.addFormula')}
          >
            <Plus size={13} aria-hidden />
            {t('admin.products.addFormula')}
          </button>
        }
      />

      {failed ? (
        <EmptyState
          title={t('admin.products.loadErrorTitle')}
          description={catalog.error ?? t('admin.products.loadErrorDescription')}
          action={
            <AdminButton type="button" variant="secondary" onClick={() => catalog.reload()}>
              {t('admin.products.retry')}
            </AdminButton>
          }
        />
      ) : (
        <div className="flex w-full min-w-0 flex-col gap-8">
          {staleError ? (
            <div
              role="alert"
              className="admin-glass flex flex-col gap-3 rounded-2xl px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <p className="text-sm text-support-error">
                {catalog.error ?? t('admin.products.loadErrorDescription')}
              </p>
              <AdminButton type="button" variant="secondary" onClick={() => catalog.reload()}>
                {t('admin.products.retry')}
              </AdminButton>
            </div>
          ) : null}

          <ProductsCatalogStatusTabs
            active={catalog.filters.catalogTab}
            activeCount={totalCount}
            onChange={catalog.setCatalogTab}
            disabled={catalog.loading}
          />

          <ProductsCatalogToolbar
            keyword={catalog.filters.keyword}
            onKeywordChange={catalog.setKeyword}
            category={catalog.filters.category}
            onCategoryChange={catalog.setCategory}
            categories={catalog.categories}
            categoriesLoading={catalog.categoriesLoading}
            filtersOpen={filtersOpen}
            onFiltersOpenChange={setFiltersOpen}
          />

          <ProductsCatalogTable
            products={catalog.products}
            loading={catalog.loading}
            emptyTitle={emptyTitle}
            emptyDescription={emptyDescription}
            emptyAction={
              catalog.hasActiveFilters ? (
                <AdminButton type="button" variant="secondary" onClick={catalog.clearFilters}>
                  {t('admin.products.clearFilters')}
                </AdminButton>
              ) : undefined
            }
            showingCount={showingCount}
            totalCount={totalCount}
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={catalog.setPage}
            onEditProduct={openEdit}
            onEditVideos={(productId) => openEdit(productId, true)}
            togglingBestSellerId={catalog.togglingBestSellerId}
            onToggleBestSeller={(productId) => void catalog.toggleBestSeller(productId)}
          />
        </div>
      )}

      <FormulaSpecsDrawer
        open={drawerOpen}
        mode={drawerMode}
        productId={editingId}
        categories={catalog.categories}
        focusVideos={focusVideos}
        onClose={closeDrawer}
        onVideosSaved={() => {
          videosSaved.current = true
        }}
        onSaved={handleSaved}
        onArchived={handleArchived}
        onRestored={handleRestored}
        onDeleted={handleDeleted}
      />
    </>
  )
}
