import { createContext, useContext } from 'react'
import type { PartnerShell } from '../../types/partnerHub'

interface PartnerContextValue {
  shell: PartnerShell
  /** The shell came from the server, not from what this device remembers. */
  fresh: boolean
  update: (patch: Partial<PartnerShell>) => void
}

export const PartnerContext = createContext<PartnerContextValue | null>(null)

/** The signed-in partner. Only inside PartnerGuard. */
export function usePartner() {
  const value = useContext(PartnerContext)
  if (!value) throw new Error('usePartner must be used inside PartnerGuard')
  return value
}
