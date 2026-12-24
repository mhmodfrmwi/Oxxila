// A partner's statement: their own, or the team's view of one partner when `partnerId` is given.
import { API_BASE_URL } from '../config/api'
import { ApiError, apiRequest, getAccessToken } from '../lib/api'
import type { MovementType, Statement } from '../types/partnerDash'

export interface StatementFilter {
  /** Cairo days, YYYY-MM-DD, both included. */
  from: string
  to: string
  type: MovementType | ''
}

const base = (partnerId?: string) => (partnerId ? `/partners/users/${encodeURIComponent(partnerId)}/statement` : '/partners/me/statement')

const query = (filter: StatementFilter, page?: number) => {
  const q = new URLSearchParams()
  for (const [key, value] of Object.entries({ ...filter, page })) if (value) q.set(key, String(value))
  const text = q.toString()
  return text ? `?${text}` : ''
}

export const getStatement = (filter: StatementFilter, page: number, partnerId?: string, signal?: AbortSignal) =>
  apiRequest<Statement>(`${base(partnerId)}${query(filter, page)}`, { auth: true, signal })

export async function downloadStatement(filter: StatementFilter, partnerId?: string) {
  const response = await fetch(`${API_BASE_URL}${base(partnerId)}/export${query(filter)}`, { headers: { Authorization: `Bearer ${getAccessToken()}` } })
  if (!response.ok) throw new ApiError('Unable to export the statement.', response.status)
  const url = URL.createObjectURL(await response.blob())
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = (response.headers.get('Content-Disposition') ?? '').match(/filename="([^"]+)"/)?.[1] ?? 'statement.xlsx'
  anchor.click()
  URL.revokeObjectURL(url)
}
