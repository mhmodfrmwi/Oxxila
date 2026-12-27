// What happened to partner emails, as the admin API gives it.
export type EmailStatus = 'delivered' | 'failed' | 'pending'
export type EmailCounts = Record<EmailStatus, number>

export interface EmailState {
  to: string
  status: EmailStatus
  /** Why it failed or waits (emails.reason.<code>). */
  code: string | null
  /** The mail server's own words. */
  detail: string
  sentAt: string | null
  doneAt: string | null
}

export interface EmailRow extends EmailState {
  _id: string
  type: string
  subject: string
  createdAt: string
  resends: number
  /** null = a note to the team. */
  partner: { _id: string; name: string; code: string } | null
}

export interface EmailsPage {
  rows: EmailRow[]
  counts: EmailCounts
  total: number
  page: number
  pages: number
}

export interface BadAddress {
  _id: string
  name: string
  code: string
  email: string
  codes: string[]
  suggestion: string | null
  sharedWith: { _id: string; name: string; code: string }[]
}
