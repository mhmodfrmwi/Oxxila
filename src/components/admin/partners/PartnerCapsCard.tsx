// The owner's limits for an order with a partner's code, the levels that promise more, and the orders under the margin.
import { useId } from 'react'
import { listLowMargin } from '../../../api/partners'
import { useAdminPermissions } from '../../../hooks/useAdminPermissions'
import { cn } from '../../../lib/cn'
import type { CapKey, LowMarginOrder, PartnerSettings } from '../../../types/partner'
import { adminInputClass } from '../ui/adminInputStyles'
import { DataTable, PartnerLink, SectionCard, type DataTableColumn } from './hub/kit'
import { tierLabel, useApi, useDateFmt, useMoneyFmt, usePT } from './hub/hooks'
import { CAP_KEYS, badCap, type CapsForm } from './partnerCaps'

interface PartnerCapsCardProps {
  form: CapsForm
  settings: PartnerSettings
  canEdit: boolean
  onChange: (form: CapsForm) => void
}

export function PartnerCapsCard({ form, settings, canEdit, onChange }: PartnerCapsCardProps) {
  const { t, i18n } = usePT()
  const id = useId()
  const over = settings.overCaps ?? []
  const field = (key: CapKey) => (
    <label key={key} className="grid content-start gap-1.5 text-sm font-medium text-primary-text">
      {t(`rules.caps.${key}`)}
      <span className="relative">
        <input
          type="number" dir="ltr" min={0} max={100} step="0.5" disabled={!canEdit}
          value={form[key]} placeholder={t('rules.caps.off')} aria-describedby={`${id}-${key}`} aria-invalid={badCap(form[key]) || undefined}
          onChange={(e) => onChange({ ...form, [key]: e.target.value })}
          className={cn(adminInputClass, 'tabular-nums pe-10', badCap(form[key]) && 'border-support-error/60')}
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-primary-text/45">%</span>
      </span>
      <span id={`${id}-${key}`} className="text-xs font-normal text-primary-text/55">{t(`rules.caps.${key}Help`)}</span>
    </label>
  )
  return (
    <SectionCard title={t('rules.caps.title')} subtitle={t('rules.caps.subtitle')}>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{CAP_KEYS.map(field)}</div>
      {over.length > 0 && (
        <div className="rounded-xl bg-support-warning/10 px-3 py-2.5 text-sm text-primary-text">
          <p className="font-semibold">{t('rules.caps.overTitle')}</p>
          <ul className="mt-1 list-disc ps-5 text-primary-text/80">
            {over.map((level) => (
              <li key={level.key}>{t('rules.caps.overLine', { level: tierLabel(level, i18n.language), commission: level.commission, discount: level.discount, total: level.total })}</li>
            ))}
          </ul>
        </div>
      )}
      <LowMarginOrders least={settings.caps?.margin ?? null} />
    </SectionCard>
  )
}

function LowMarginOrders({ least }: { least: number | null }) {
  const { t } = usePT()
  const { can } = useAdminPermissions()
  const money = useMoneyFmt()
  const date = useDateFmt()
  const show = least != null && can('partnerPayouts', 'read')
  const { data } = useApi((signal) => (show ? listLowMargin({ signal }) : Promise.resolve({ success: true, message: '', data: null })), [show, least])
  const rows = data?.list ?? []
  if (!show || !data) return null
  if (!rows.length) return <p className="text-sm text-primary-text/60">{t('rules.caps.lowNone', { value: least })}</p>
  const columns: DataTableColumn<LowMarginOrder>[] = [
    { id: 'order', header: t('rules.caps.col.order'), cell: (r) => <span dir="ltr">{r.orderRef}</span> },
    { id: 'partner', header: t('rules.caps.col.partner'), cell: (r) => (r.partner ? <PartnerLink id={r.partner._id} name={r.partner.name} /> : '—') },
    { id: 'sales', header: t('rules.caps.col.sales'), className: 'tabular-nums', cell: (r) => money(r.sales) },
    { id: 'commission', header: t('rules.caps.col.commission'), className: 'tabular-nums', cell: (r) => money(r.commission) },
    { id: 'margin', header: t('rules.caps.col.margin'), className: 'tabular-nums font-semibold text-support-error', cell: (r) => <bdi dir="ltr">{r.margin}%</bdi> },
    { id: 'date', header: t('rules.caps.col.date'), cell: (r) => date(r.createdAt) },
  ]
  return (
    <div id="low-margin" className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold text-primary-text">{t('rules.caps.lowTitle', { value: least })}</h3>
      <DataTable flat columns={columns} rows={rows} getRowId={(r) => r._id} minWidth="640px" />
    </div>
  )
}
