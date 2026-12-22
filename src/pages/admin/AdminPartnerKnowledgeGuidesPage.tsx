// src/pages/admin/AdminPartnerKnowledgeGuidesPage.tsx — one card per product on sale: its guide, who sees it, and what is still missing.
import { BookOpen, ExternalLink, Pencil, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { saveGuide } from '../../api/partnerKnowledgeAdmin'
import { usePT } from '../../components/admin/partners/hub/hooks'
import { AdminPageHeader, ErrorBlock, LoadingBlock, Pill, SectionCard } from '../../components/admin/partners/hub/kit'
import { useKnowledgeProducts, useKnowledgeRights, useManaged } from '../../components/admin/partners/knowledge/helpers'
import { DeleteDialog, EditDelete, MoveButtons, VisibilityMenu } from '../../components/admin/partners/knowledge/parts'
import { adminButtonClasses } from '../../components/admin/ui/adminButtonStyles'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { GlassCard } from '../../components/admin/ui/GlassCard'
import { ADMIN_PARTNER_KNOWLEDGE_PATH, adminGuidePath } from '../../config/routes'
import { GUIDE_LISTS, type ManagedGuide } from '../../types/partnerKnowledge'
import { inLang, productLabel } from '../../utils/partnerKnowledge'
import { resolveProductImageUrl } from '../../utils/productImage'

/** What a full guide has and this one does not. */
const missingIn = (g: ManagedGuide) => [
  ...(g.summaryAr ? [] : ['summary']),
  ...GUIDE_LISTS.filter((key) => !g[key].length),
  ...(g.ingredients.length ? [] : ['ingredients']),
]

export function AdminPartnerKnowledgeGuidesPage() {
  const { t, i18n } = usePT()
  const lang = i18n.language
  const { products, error, reload, setData } = useKnowledgeProducts()
  const { canEdit, canDelete } = useKnowledgeRights()
  const guides = products ? products.flatMap((p) => p.guide ?? []) : null
  /** The guides in their new order, each back beside its product; products without one stay last. */
  const setGuides = (next: ManagedGuide[]) => {
    const all = products ?? []
    setData([...next.flatMap((g) => { const row = all.find((p) => p.product._id === g.product); return row ? [{ ...row, guide: g }] : [] }), ...all.filter((p) => !p.guide)])
  }
  const { show, move, deleting, setDeleting, remove, busy } = useManaged('guides', guides, setGuides, reload, (g, visibility) => saveGuide(g.product, { visibility }))
  const deletingProduct = deleting ? products?.find((p) => p.product._id === deleting.product)?.product : null

  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader title={t('kn.guides.page')} subtitle={t('kn.guides.pageHelp')} crumbs={[{ label: t('kn.center') }]} />
      {!products || !guides ? (
        error ? <SectionCard><ErrorBlock onRetry={reload} /></SectionCard> : <LoadingBlock />
      ) : products.length === 0 ? (
        <SectionCard><EmptyState bare icon={<BookOpen size={22} />} title={t('kn.guides.none')} /></SectionCard>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {products.map(({ product, guide }) => {
            const name = productLabel(lang, product)
            const missing = guide ? missingIn(guide) : []
            const index = guide ? guides.findIndex((g) => g._id === guide._id) : -1
            return (
              <li key={product._id}>
                <GlassCard strong padding="none" className="flex h-full flex-col overflow-hidden">
                  <div className="flex gap-4 p-4">
                    <img src={resolveProductImageUrl(product.image, 320)} alt="" loading="lazy" className="size-24 shrink-0 rounded-xl bg-primary-text/[0.04] object-cover" />
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <h2 className="text-base leading-6 font-bold text-primary-text"><bdi>{name}</bdi></h2>
                      <p className="line-clamp-3 text-xs leading-5 text-secondary-text">{guide ? inLang(lang, guide.taglineAr, guide.taglineEn) : t('kn.guides.notWritten')}</p>
                    </div>
                  </div>
                  {guide ? (
                    <div className="flex flex-wrap items-center gap-1.5 px-4 pb-4">
                      {missing.length ? missing.map((m) => <Pill key={m} tone="warning">{t('kn.guides.missing', { part: t(`kn.part.${m}`) })}</Pill>) : <Pill tone="success">{t('kn.guides.complete')}</Pill>}
                    </div>
                  ) : null}
                  <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-primary-text/[0.07] px-4 py-3">
                    {guide ? (
                      <>
                        <VisibilityMenu value={guide.visibility} name={name} disabled={!canEdit} onChange={(v) => show(guide, v)} />
                        <span className="ms-auto flex">
                          {canEdit ? <MoveButtons index={index} count={guides.length} name={name} onMove={(step) => move(guides, index, step)} /> : null}
                          <EditDelete name={name} onDelete={canDelete ? () => setDeleting(guide) : undefined} />
                        </span>
                        <span className="flex w-full gap-2 *:flex-1">
                          {canEdit ? <Link to={adminGuidePath(product._id)} className={adminButtonClasses({ size: 'sm' })}><Pencil size={13} aria-hidden />{t('kn.guides.edit')}</Link> : null}
                          {guide.visibility === 'hidden' ? null : <Link to={`${ADMIN_PARTNER_KNOWLEDGE_PATH}/products/${product.slug}`} className={adminButtonClasses({ size: 'sm', variant: 'secondary' })}><ExternalLink size={13} aria-hidden />{t('kn.guides.see')}</Link>}
                        </span>
                      </>
                    ) : canEdit ? (
                      <Link to={adminGuidePath(product._id)} className={adminButtonClasses({ size: 'sm', fullWidth: true })}><Plus size={14} aria-hidden />{t('kn.guides.write')}</Link>
                    ) : null}
                  </div>
                </GlassCard>
              </li>
            )
          })}
        </ul>
      )}
      <DeleteDialog name={deletingProduct ? productLabel(lang, deletingProduct) : null} busy={busy} onClose={() => setDeleting(null)} onConfirm={() => void remove()} />
    </div>
  )
}
