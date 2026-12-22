// Shared logic of the knowledge center's editing tabs.
import { useCallback, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getManagedProducts, removeKnowledge, reorderKnowledge, type KnowledgeList } from '../../../../api/partnerKnowledgeAdmin'
import { useAdminPermissions } from '../../../../hooks/useAdminPermissions'
import type { KnowledgeVisibility } from '../../../../types/partnerKnowledge'
import { productLabel } from '../../../../utils/partnerKnowledge'
import { useApi, usePT } from '../hub/hooks'
import { useDo } from '../work/helpers'

export const VISIBILITIES: KnowledgeVisibility[] = ['partners', 'team', 'hidden']
/** Stands for «about the brand, not one product» in filters and pickers. */
export const BRAND = 'brand'

/** One spelling for the letters people type in different ways, so the search box is forgiving. */
const fold = (text: string) =>
  text.toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim()
export const matches = (query: string, texts: string[]) => {
  const all = fold(texts.join(' '))
  return fold(query).split(' ').every((word) => all.includes(word))
}

export const splitWords = (text: string) => [...new Set(text.split(/[,،\n]/).map((w) => w.trim().slice(0, 60)).filter(Boolean))].slice(0, 40)

/** A row in a form; `key` only keeps its boxes in place while rows move. */
export type Row<T> = T & { key: number }
export type Line = Row<{ ar: string; en: string }>
let nextKey = 0
export const keyed = <T extends object>(row: T): Row<T> => ({ ...row, key: nextKey++ })
export const moved = <T,>(rows: T[], i: number, step: 1 | -1) => {
  const next = [...rows]
  ;[next[i], next[i + step]] = [next[i + step], next[i]]
  return next
}

export const PICTURE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
/** Why a picture cannot be uploaded: the text's name under `kn.media`. */
export const pictureProblem = (file: File) => (!PICTURE_TYPES.includes(file.type) ? 'badType' : file.size > 10 * 1024 * 1024 ? 'tooBig' : null)
export const readSize = (url: string) =>
  new Promise<{ width: number; height: number } | null>((resolve) => {
    const img = new Image()
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight })
    img.onerror = () => resolve(null)
    img.src = url
  })

/** Pure: the listed rows take, in the new order, the places they already had. */
export function reordered<T extends { _id: string }>(rows: T[], ids: string[]) {
  const moving = new Set(ids)
  const byId = new Map(rows.map((r) => [r._id, r]))
  const next = ids.flatMap((id) => byId.get(id) ?? [])
  let i = 0
  return rows.map((r) => (moving.has(r._id) ? next[i++] : r))
}

export function useKnowledgeRights() {
  const { can } = useAdminPermissions()
  return { canAdd: can('knowledge', 'create'), canEdit: can('knowledge', 'update'), canDelete: can('knowledge', 'delete') }
}

/** The products on sale with their short names, for pickers and row labels. */
export function useKnowledgeProducts() {
  const { i18n } = useTranslation()
  const { t } = usePT()
  const { data, error, reload, setData } = useApi((signal) => getManagedProducts(signal), [])
  const names = useMemo(() => new Map((data ?? []).map(({ product }) => [product._id, productLabel(i18n.language, product)])), [data, i18n.language])
  // A product taken off sale still has its texts; partners do not see them.
  const nameOf = useCallback((id: string | null) => (id ? names.get(id) ?? t('kn.offSale') : t('kn.brand')), [names, t])
  return { products: data, error, reload, setData, names, nameOf }
}

interface Managed {
  _id: string
  visibility: KnowledgeVisibility
}

/** Hide / show, move and delete on one list: the row changes at once, and the list is read again if the server refuses. */
export function useManaged<T extends Managed>(
  list: KnowledgeList,
  rows: T[] | null,
  setRows: (next: T[]) => void,
  reload: () => void,
  save: (row: T, visibility: KnowledgeVisibility) => Promise<unknown>,
) {
  const { t } = usePT()
  const { run } = useDo()
  const [deleting, setDeleting] = useState<T | null>(null)
  const [busy, setBusy] = useState(false)
  // One change after another, so fast clicks arrive in the order they were made.
  const queue = useRef<Promise<unknown>>(Promise.resolve())
  const change = (next: T[], ask: () => Promise<unknown>, done?: string) => {
    setRows(next)
    queue.current = queue.current.then(() => run('change', ask, done)).then((ok) => { if (!ok) reload() })
  }
  const show = (row: T, visibility: KnowledgeVisibility) =>
    change((rows ?? []).map((r) => (r._id === row._id ? { ...r, visibility } : r)), () => save(row, visibility), t(`kn.visibilityDone.${visibility}`))
  const move = (group: T[], index: number, step: 1 | -1) => {
    const ids = group.map((r) => r._id)
    ;[ids[index], ids[index + step]] = [ids[index + step], ids[index]]
    change(reordered(rows ?? [], ids), () => reorderKnowledge(list, ids))
  }
  const remove = async () => {
    if (!deleting) return
    setBusy(true)
    const ok = await run('delete', () => removeKnowledge(list, deleting._id), t('kn.deleted'))
    setBusy(false)
    if (!ok) return
    setDeleting(null)
    reload()
  }
  return { show, move, deleting, setDeleting, remove, busy }
}
