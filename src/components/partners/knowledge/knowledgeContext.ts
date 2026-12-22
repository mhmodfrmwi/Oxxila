import { createContext, useContext } from 'react'
import type { KnowledgeReader } from '../../../api/partnerKnowledge'

export interface KnowledgeView {
  /** Who is reading: decides what the API gives back. */
  reader: KnowledgeReader
  /** The address of the first page; everything else is under it. */
  base: string
  /** The partner's own code, put in the ready texts; null for the team. */
  code: string | null
}

export const KnowledgeContext = createContext<KnowledgeView | null>(null)

export function useKnowledge() {
  const view = useContext(KnowledgeContext)
  if (!view) throw new Error('useKnowledge needs a KnowledgeContext')
  return view
}
