// src/pages/admin/AdminPartnerKnowledgeMediaPage.tsx — the pictures partners download, by product.
import { ImagePlus, Images, Play, SearchX } from 'lucide-react'
import { useState } from 'react'
import { getManagedMedia, updateMedia } from '../../api/partnerKnowledgeAdmin'
import { useApi, usePT } from '../../components/admin/partners/hub/hooks'
import { AdminPageHeader, ErrorBlock, LoadingBlock, SectionCard } from '../../components/admin/partners/hub/kit'
import { BRAND, matches, useKnowledgeProducts, useKnowledgeRights, useManaged } from '../../components/admin/partners/knowledge/helpers'
import { MediaDialog, UploadDialog } from '../../components/admin/partners/knowledge/MediaDialogs'
import { DeleteDialog, EditDelete, MoveButtons, SearchBox, VisibilityMenu, VisibilityTabs } from '../../components/admin/partners/knowledge/parts'
import { FilePicture } from '../../components/admin/media/VideoTile'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { Select } from '../../components/admin/ui/Select'
import { cn } from '../../lib/cn'
import type { KnowledgeVisibility, ManagedMedia } from '../../types/partnerKnowledge'
import { inLang, isStrip, picturePreview } from '../../utils/partnerKnowledge'

export function AdminPartnerKnowledgeMediaPage() {
  const { t, i18n } = usePT()
  const lang = i18n.language
  const { data: rows, error, reload, setData } = useApi((signal) => getManagedMedia(signal), [])
  const { names, nameOf, products } = useKnowledgeProducts()
  const { canAdd, canEdit, canDelete } = useKnowledgeRights()
  const { show, move, deleting, setDeleting, remove, busy } = useManaged('media', rows, setData, reload, (row, visibility) => updateMedia(row._id, { visibility }))
  const [query, setQuery] = useState('')
  const [product, setProduct] = useState('all')
  const [seen, setSeen] = useState<KnowledgeVisibility | 'all'>('all')
  const [uploading, setUploading] = useState(false)
  const [editing, setEditing] = useState<ManagedMedia | null>(null)

  const filtered = (rows ?? []).filter(
    (m) => (product === 'all' || (m.product ?? BRAND) === product) && (!query.trim() || matches(query, [m.titleAr, m.titleEn, ...m.keywords, nameOf(m.product)])),
  )
  const visible = filtered.filter((m) => seen === 'all' || m.visibility === seen)

  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader
        title={t('kn.media.page')}
        subtitle={t('kn.media.pageHelp')}
        crumbs={[{ label: t('kn.center') }]}
        actions={canAdd ? <AdminButton onClick={() => setUploading(true)} disabled={!products}><ImagePlus size={16} aria-hidden />{t('kn.media.add')}</AdminButton> : null}
      />
      {!rows ? (
        error ? <SectionCard><ErrorBlock onRetry={reload} /></SectionCard> : <LoadingBlock />
      ) : (
        <>
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-2 sm:flex-row">
              <SearchBox value={query} onChange={setQuery} label={t('kn.media.search')} />
              <Select size="toolbar" className="sm:w-60" value={product} onValueChange={setProduct} aria-label={t('kn.product')} options={[{ value: 'all', label: t('kn.allProducts') }, ...[...names].map(([value, label]) => ({ value, label })), { value: BRAND, label: t('kn.brand') }]} />
            </div>
            <VisibilityTabs rows={filtered} value={seen} onChange={setSeen} />
          </div>
          {visible.length === 0 ? (
            <SectionCard>
              {rows.length ? <EmptyState bare icon={<SearchX size={22} />} title={t('kn.noMatch')} description={t('kn.noMatchHelp')} /> : <EmptyState bare icon={<Images size={22} />} title={t('kn.media.none')} description={t('kn.media.noneHelp')} />}
            </SectionCard>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {visible.map((m, i) => {
                const name = inLang(lang, m.titleAr, m.titleEn)
                return (
                  <li key={m._id} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-primary-text/10 bg-card">
                    <button type="button" disabled={!canEdit} onClick={() => setEditing(m)} aria-label={t('kn.edit', { name })} className="relative block w-full bg-primary-text/[0.04] disabled:cursor-default">
                      {m.video ? (
                        <span className={cn('relative block aspect-square overflow-hidden bg-black', m.visibility === 'hidden' && 'opacity-45')}>
                          <FilePicture file={m.video} />
                          <span className="absolute end-2 bottom-2 grid size-8 place-items-center rounded-full bg-black/65 text-white"><Play size={14} aria-hidden fill="currentColor" /></span>
                        </span>
                      ) : (
                        <img src={picturePreview(m, 'original', 480)} alt={name} loading="lazy" className={cn('aspect-square w-full', isStrip(m) ? 'object-contain p-4' : 'object-cover', m.visibility === 'hidden' && 'opacity-45')} />
                      )}
                    </button>
                    <div className="flex flex-1 flex-col gap-2 p-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-primary-text">{name}</p>
                        <p className="truncate text-xs leading-5 text-secondary-text"><bdi>{nameOf(m.product)}</bdi></p>
                        {m.width && m.height ? <p dir="ltr" className="text-xs text-secondary-text tabular-nums rtl:text-right">{m.width}×{m.height}</p> : null}
                      </div>
                      <div className="mt-auto flex flex-wrap items-center gap-y-1">
                        <VisibilityMenu value={m.visibility} name={name} disabled={!canEdit} onChange={(v) => show(m, v)} />
                        <span className="ms-auto flex">
                          {canEdit ? <MoveButtons index={i} count={visible.length} name={name} onMove={(step) => move(visible, i, step)} className={visible.length < 2 ? 'hidden' : undefined} /> : null}
                          <EditDelete name={name} onEdit={canEdit ? () => setEditing(m) : undefined} onDelete={canDelete ? () => setDeleting(m) : undefined} />
                        </span>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}
      {uploading ? <UploadDialog product={product === 'all' || product === BRAND ? null : product} names={names} onClose={() => setUploading(false)} onDone={() => { setUploading(false); reload() }} /> : null}
      {editing ? <MediaDialog key={editing._id} media={editing} names={names} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload() }} /> : null}
      <DeleteDialog name={deleting ? inLang(lang, deleting.titleAr, deleting.titleEn) : null} busy={busy} onClose={() => setDeleting(null)} onConfirm={() => void remove()} />
    </div>
  )
}
