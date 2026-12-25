// How one line of the partners activity log reads: its icon, its words and where it leads.
import type { TFunction } from 'i18next'
import { Ban, Check, Eye, EyeOff, Megaphone, Pencil, Plus, Trash2, X, type LucideIcon } from 'lucide-react'
import {
  ADMIN_PARTNER_AUTOMATION_PATH, ADMIN_PARTNER_CHALLENGE_MANAGE_PATH, ADMIN_PARTNER_CONTEST_PATH, ADMIN_PARTNER_CONTENT_PATH, ADMIN_PARTNER_CONTENT_SETTINGS_PATH, ADMIN_PARTNER_GROUPS_PATH,
  ADMIN_PARTNER_LEVELS_PATH, ADMIN_PARTNER_RISK_PATH, ADMIN_PARTNER_RULES_PATH, ADMIN_PARTNER_VIEW_PATH, ADMIN_PARTNER_WITHDRAWALS_PATH, adminCampaignPath, adminPartnerPath,
} from '../../../../config/routes'
import type { PartnerActivity } from '../../../../api/partnerActivity'
import type { TileTone } from '../hub/kit'

export type LogRow = PartnerActivity['rows'][number]

const LOOK: Record<string, { icon: LucideIcon; tone: TileTone }> = {
  create: { icon: Plus, tone: 'success' },
  approve: { icon: Check, tone: 'success' },
  activate: { icon: Check, tone: 'success' },
  show: { icon: Eye, tone: 'success' },
  update: { icon: Pencil, tone: 'accent' },
  schedule: { icon: Megaphone, tone: 'accent' },
  reject: { icon: X, tone: 'danger' },
  cancel: { icon: Ban, tone: 'danger' },
  delete: { icon: Trash2, tone: 'danger' },
  deactivate: { icon: Ban, tone: 'danger' },
  hide: { icon: EyeOff, tone: 'warning' },
}
export const actionLook = (action: string) => LOOK[action] ?? { icon: Pencil, tone: 'neutral' as TileTone }

/** Settings keep an English name in the log; these have their own page and an Arabic name (`log.label`). */
const SETTINGS: Record<string, { key: string; to: string }> = {
  'Partner settings': { key: 'rules', to: ADMIN_PARTNER_RULES_PATH },
  'Partner levels': { key: 'levels', to: ADMIN_PARTNER_LEVELS_PATH },
  'What partners see': { key: 'view', to: ADMIN_PARTNER_VIEW_PATH },
  'Automatic messages': { key: 'auto', to: ADMIN_PARTNER_AUTOMATION_PATH },
  'Best video contest': { key: 'contest', to: ADMIN_PARTNER_CONTEST_PATH },
  'Content settings': { key: 'content', to: ADMIN_PARTNER_CONTENT_SETTINGS_PATH },
}

export function labelOf(row: LogRow, t: TFunction) {
  const known = SETTINGS[row.resourceLabel]
  return known ? t(`log.label.${known.key}`) : row.resourceLabel
}

export function linkOf(row: LogRow): string | null {
  if (SETTINGS[row.resourceLabel]) return SETTINGS[row.resourceLabel].to
  if (row.action === 'delete') return null
  switch (row.resourceType) {
    case 'user': return adminPartnerPath(row.resourceId)
    case 'partnerCampaign': return adminCampaignPath(row.resourceId)
    case 'partnerChallenge': return ADMIN_PARTNER_CHALLENGE_MANAGE_PATH
    case 'partnerGroup': return ADMIN_PARTNER_GROUPS_PATH
    case 'partnerCase': return ADMIN_PARTNER_RISK_PATH
    case 'partnerContent': return ADMIN_PARTNER_CONTENT_PATH
    case 'partnerContest': return ADMIN_PARTNER_CONTEST_PATH
    case 'withdrawal': return ADMIN_PARTNER_WITHDRAWALS_PATH
    default: return null
  }
}

/** «basic: sales» and «tab: campaigns» hold a level or a tab before the colon. */
export function fieldOf(field: string, t: TFunction) {
  const [, group, rest] = /^([^:]+): (.+)$/.exec(field) ?? []
  if (group === 'tab') return t('log.tabField', { tab: t(`tabs.${rest}`, { defaultValue: rest }) })
  if (group) return `${group} · ${t(`log.field.${rest.replace(' %', '')}`, { defaultValue: rest })}`
  return t(`log.field.${field}`, { defaultValue: t(`common:admin.audit.fields.${field}`, { defaultValue: field }) })
}

export function valueOf(value: unknown, t: TFunction): string {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'boolean') return t(value ? 'common.yes' : 'common.no')
  if (typeof value === 'object') return Array.isArray(value) && value.every((v) => typeof v !== 'object') ? value.join(', ') || '—' : t('log.details')
  const text = String(value)
  if (/^\d{4}-\d{2}-\d{2}T/.test(text)) return text.slice(0, 10)
  // Words the server keeps (statuses, kinds) have a translation; anything else is shown as it is.
  if (/^[a-z_]+$/i.test(text)) return t(`log.value.${text}`, { defaultValue: text })
  return text.length > 80 ? `${text.slice(0, 80)}…` : text
}

/** Rows under their Cairo day, newest day first. */
export function byDay(rows: readonly LogRow[]) {
  const day = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' })
  const out: { day: string; rows: LogRow[] }[] = []
  for (const row of rows) {
    const key = day(row.createdAt)
    if (out.at(-1)?.day !== key) out.push({ day: key, rows: [] })
    out.at(-1)!.rows.push(row)
  }
  return out
}
