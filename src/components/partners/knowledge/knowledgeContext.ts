import { createContext, useContext } from 'react'
import type { KnowledgeReader } from '../../../api/partnerKnowledge'

export interface KnowledgeView {
  /** Who is reading: decides what the API gives back. */
  reader: KnowledgeReader
  /** The address of the first page; everything else is under it. */
  base: string
  /** The partner's own code, put in the ready texts; null for the team. */
  code: string | null
  /** The «how it works» guides open for the partner; null = all of them (the team). */
  how: readonly string[] | null
}

export const KnowledgeContext = createContext<KnowledgeView | null>(null)

/** Keeps the guides of the sections open for this reader. */
export const openHow = <T extends { topic: string }>(view: KnowledgeView, list: T[]) => (view.how ? list.filter((x) => view.how?.includes(x.topic)) : list)

export function useKnowledge() {
  const view = useContext(KnowledgeContext)
  if (!view) throw new Error('useKnowledge needs a KnowledgeContext')
  return view
}
