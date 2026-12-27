import { useEffect, useState } from 'react'
import { getPartnerProgram } from '../api/partnerHub'
import { fetchCached, peekCached } from '../lib/requestCache'
import type { PartnerProgram } from '../types/partnerHub'

/** Cleared when the dashboard changes the banners. */
export const PARTNER_PROGRAM_KEY = 'partner-program'
const KEY = PARTNER_PROGRAM_KEY
const MAX_AGE_MS = 5 * 60_000

/** Public terms of the partners programme (rate, discount, whether applications are open). One request per visit. */
export function usePartnerProgram() {
  const [program, setProgram] = useState<PartnerProgram | null>(() => peekCached<PartnerProgram>(KEY) ?? null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    fetchCached(KEY, async () => (await getPartnerProgram()).data!, MAX_AGE_MS)
      .then((data) => active && setProgram(data))
      .catch(() => active && setFailed(true))
    return () => {
      active = false
    }
  }, [])

  return { program, failed }
}
