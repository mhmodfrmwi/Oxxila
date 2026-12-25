// What the lists of partners do: message a group, and remember who is open in the address (so Back closes the panel).
import { useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { ADMIN_PARTNER_MESSAGES_PATH } from '../../../../config/routes'
import { useAdminPermissions } from '../../../../hooks/useAdminPermissions'
import type { PersonTier } from '../../../../types/partnerAdmin'
import { formatAgo } from '../../../../utils/partnerHub'

/** «من يومين», the way people say it, not «قبل يومين». */
export const agoIn = (value: string, language: string) => formatAgo(value, language).replace(/^قبل /, 'من ').replace('يومًا', 'يوم').replace('هذه الدقيقة', 'دلوقتي')

export interface Addressee {
  partner: string
  name: string
  code?: string | null
}

/** Opens the messages page with these partners chosen; it sends nothing by itself. undefined without the right to message. */
export function useMessage() {
  const navigate = useNavigate()
  const { can } = useAdminPermissions()
  if (!can('partners', 'create')) return undefined
  return (people: Addressee[]) => void navigate(ADMIN_PARTNER_MESSAGES_PATH, { state: { to: people.map((p) => ({ _id: p.partner, name: p.name, code: p.code ?? '' })) } })
}

export const tierKeyOf = (tier: PersonTier) => (tier && typeof tier !== 'string' ? tier.key : tier) || 'basic'

/** Who is open: `?partner=<id>`. `shown` keeps the last one while the panel slides away. */
export function useOpenPartner() {
  const [params] = useSearchParams()
  const { pathname, state, search } = useLocation()
  const navigate = useNavigate()
  const id = params.get('partner')
  const [shown, setShown] = useState(id)
  if (id && id !== shown) setShown(id)
  const at = (partner: string | null) => {
    const next = new URLSearchParams(search)
    if (partner) next.set('partner', partner)
    else next.delete('partner')
    return { pathname, search: next.toString() }
  }
  return {
    isOpen: id !== null,
    shown,
    open: (partner: string) => void navigate(at(partner), { state: { panel: true }, preventScrollReset: true }),
    // Opened from this page: go back to it. Opened from a link: only take the partner off the address.
    close: () => void ((state as { panel?: boolean } | null)?.panel ? navigate(-1) : navigate(at(null), { replace: true, preventScrollReset: true })),
  }
}
