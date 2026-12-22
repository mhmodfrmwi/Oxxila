// src/pages/admin/AdminPartnerKnowledgeEntriesPage.tsx — the questions, or the ready texts, that the team edits.
import { MessageCircleQuestion, PenLine, Plus, SearchX, Star } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getManagedEntries, updateEntry } from '../../api/partnerKnowledgeAdmin'
import { useApi, usePT } from '../../components/admin/partners/hub/hooks'
import { AdminPageHeader, ErrorBlock, LoadingBlock, Pill, SectionCard } from '../../components/admin/partners/hub/kit'
import { EntryDrawer } from '../../components/admin/partners/knowledge/EntryDrawer'
import { BRAND, matches, useKnowledgeProducts, useKnowledgeRights, useManaged } from '../../components/admin/partners/knowledge/helpers'
import { DeleteDialog, EditDelete, MoveButtons, SearchBox, VisibilityMenu, VisibilityTabs } from '../../components/admin/partners/knowledge/parts'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { Select } from '../../components/admin/ui/Select'
import { focusRingClasses } from '../../components/ui/interactionStyles'
import { cn } from '../../lib/cn'
import { KNOWLEDGE_SECTIONS, TEMPLATE_FORMATS, type KnowledgeVisibility, type ManagedEntry } from '../../types/partnerKnowledge'
import { inLang } from '../../utils/partnerKnowledge'

export function AdminPartnerKnowledgeEntriesPage({ kind }: { kind: 'faq' | 'template' }) {
  const { t, i18n } = usePT()
  const { t: tHub } = useTranslation('hub')
  const lang = i18n.language
  const faq = kind === 'faq'
  const { data: rows, error, reload, setData } = useApi((signal) => getManagedEntries(kind, signal), [kind])
  const { names, nameOf, products } = useKnowledgeProducts()
  const { canAdd, canEdit, canDelete } = useKnowledgeRights()
  const { show, move, deleting, setDeleting, remove, busy } = useManaged('entries', rows, setData, reload, (row, visibility) => updateEntry(row._id, { visibility }))

  const [query, setQuery] = useState('')
  const [seen, setSeen] = useState<KnowledgeVisibility | 'all'>('all')
  const [type, setType] = useState('all')
  const [product, setProduct] = useState('all')
  const [editing, setEditing] = useState<ManagedEntry | 'new' | null>(null)

  const typeOf = (e: ManagedEntry) => (faq ? e.section : e.format) ?? ''
  const typeName = (v: string) => tHub(faq ? `know.section.${v}` : `know.format.${v}`)
  const types: readonly string[] = faq ? KNOWLEDGE_SECTIONS : TEMPLATE_FORMATS
  const filtered = (rows ?? []).filter(
    (e) =>
      (type === 'all' || typeOf(e) === type) &&
      (product === 'all' || (e.product ?? BRAND) === product) &&
      (!query.trim() || matches(query, [e.titleAr, e.titleEn, e.bodyAr, e.bodyEn, ...e.keywords, nameOf(e.product)])),
  )
  const visible = filtered.filter((e) => seen === 'all' || e.visibility === seen)
  // Grouped the way partners read them: questions by section, ready texts by product.
  const keys = faq ? types : [...names.keys(), BRAND]
  const groupOf = (e: ManagedEntry) => (faq ? typeOf(e) : e.product ?? BRAND)
  const groups = [...new Set([...keys, ...visible.map(groupOf)])]
    .map((key) => ({ key, name: faq ? typeName(key) : nameOf(key === BRAND ? null : key), rows: visible.filter((e) => groupOf(e) === key) }))
    .filter((g) => g.rows.length)
  const Icon = faq ? MessageCircleQuestion : PenLine

  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader
        title={t(`kn.${kind}.page`)}
        subtitle={t(`kn.${kind}.pageHelp`)}
        crumbs={[{ label: t('kn.center') }]}
        actions={canAdd ? <AdminButton onClick={() => setEditing('new')} disabled={!products}><Plus size={16} aria-hidden />{t(`kn.${kind}.add`)}</AdminButton> : null}
      />
      {!rows ? (
        error ? <SectionCard><ErrorBlock onRetry={reload} /></SectionCard> : <LoadingBlock />
      ) : (
        <>
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <SearchBox value={query} onChange={setQuery} label={t(`kn.${kind}.search`)} />
              <div className="grid grid-cols-2 gap-2 sm:flex">
                <Select size="toolbar" className="sm:w-52" value={type} onValueChange={setType} aria-label={t(faq ? 'kn.section' : 'kn.format')} options={[{ value: 'all', label: t(faq ? 'kn.allSections' : 'kn.allFormats') }, ...types.map((v) => ({ value: v, label: typeName(v) }))]} />
                <Select size="toolbar" className="sm:w-52" value={product} onValueChange={setProduct} aria-label={t('kn.product')} options={[{ value: 'all', label: t('kn.allProducts') }, ...[...names].map(([value, label]) => ({ value, label })), { value: BRAND, label: t('kn.brand') }]} />
              </div>
            </div>
            <VisibilityTabs rows={filtered} value={seen} onChange={setSeen} />
          </div>

          {groups.length === 0 ? (
            <SectionCard>
              {rows.length ? <EmptyState bare icon={<SearchX size={22} />} title={t('kn.noMatch')} description={t('kn.noMatchHelp')} /> : <EmptyState bare icon={<Icon size={22} />} title={t(`kn.${kind}.none`)} />}
            </SectionCard>
          ) : (
            groups.map((g) => (
              <SectionCard key={g.key} title={<span className="inline-flex items-center gap-2"><bdi>{g.name}</bdi><span className="text-sm font-medium text-secondary-text">{g.rows.length}</span></span>} className="gap-2">
                <ul className="flex flex-col divide-y divide-primary-text/[0.07]">
                  {g.rows.map((e, i) => {
                    const name = inLang(lang, e.titleAr, e.titleEn)
                    return (
                      <li key={e._id} className={cn('flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-3', e.visibility === 'hidden' && '[&_.kn-text]:opacity-60')}>
                        <button type="button" disabled={!canEdit} onClick={() => setEditing(e)} className={cn('kn-text group min-w-0 flex-1 rounded-lg text-start disabled:cursor-default', focusRingClasses)}>
                          <span className="flex items-start gap-1.5 text-sm font-semibold text-primary-text group-enabled:group-hover:text-accent">
                            {e.featured ? <Star size={14} aria-label={t('kn.featured')} className="mt-0.5 shrink-0 fill-current text-support-warning" /> : null}
                            <span className="min-w-0 break-words">{name}</span>
                          </span>
                          <span className="mt-0.5 line-clamp-1 text-xs leading-5 text-secondary-text">{inLang(lang, e.bodyAr, e.bodyEn)}</span>
                        </button>
                        <span className="flex flex-wrap items-center gap-2">
                          <Pill>{faq ? <bdi>{nameOf(e.product)}</bdi> : typeName(typeOf(e))}</Pill>
                          <VisibilityMenu value={e.visibility} name={name} disabled={!canEdit} onChange={(v) => show(e, v)} />
                          <span className="ms-auto flex sm:ms-0">
                            {canEdit ? <MoveButtons index={i} count={g.rows.length} name={name} onMove={(step) => move(g.rows, i, step)} /> : null}
                            <EditDelete name={name} onEdit={canEdit ? () => setEditing(e) : undefined} onDelete={canDelete ? () => setDeleting(e) : undefined} />
                          </span>
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </SectionCard>
            ))
          )}
        </>
      )}
      {editing ? (
        <EntryDrawer
          key={editing === 'new' ? 'new' : editing._id}
          kind={kind}
          entry={editing === 'new' ? null : editing}
          product={product === 'all' || product === BRAND ? null : product}
          names={names}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); reload() }}
        />
      ) : null}
      <DeleteDialog name={deleting ? inLang(lang, deleting.titleAr, deleting.titleEn) : null} busy={busy} onClose={() => setDeleting(null)} onConfirm={() => void remove()} />
    </div>
  )
}
