// src/pages/admin/AdminPartnerRulesPage.tsx — the numbers the partners programme runs on.
import { useEffect, useState } from 'react'
import { getPartnerSettings, updatePartnerSettings } from '../../api/partners'
import { AttributionCard } from '../../components/admin/partners/AttributionCard'
import { PartnerCapsCard } from '../../components/admin/partners/PartnerCapsCard'
import { NumberRow, SettingsSection, SwitchRow } from '../../components/admin/partners/SettingsParts'
import { RiskCard } from '../../components/admin/partners/RiskCard'
import { RISK_FIELDS, badRisk, riskForm, riskPayload, type RiskForm } from '../../components/admin/partners/risk'
import { attributionForm, attributionPayload, badWindow, type AttributionForm } from '../../components/admin/partners/attribution'
import { CAP_KEYS, badCap, capsForm, capsPayload, type CapsForm } from '../../components/admin/partners/partnerCaps'
import { AdminPageHeader, ErrorBlock, LoadingBlock, SectionCard } from '../../components/admin/partners/hub/kit'
import { errMsg, useApi, usePT } from '../../components/admin/partners/hub/hooks'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { useToast } from '../../context/ToastContext'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { cn } from '../../lib/cn'
import type { PartnerSettings } from '../../types/partner'

type Rules = PartnerSettings & { partnerPayoutDays?: number; reviewDays?: number; reapplyDays?: number }
type NumKey = 'partnerMinWithdrawal' | 'partnerPayoutDays' | 'partnerCommissionRate' | 'reviewDays' | 'reapplyDays'

const RANGE: Record<NumKey, [number, number]> = {
  partnerMinWithdrawal: [0, 100000],
  partnerPayoutDays: [1, 30],
  partnerCommissionRate: [1, 100],
  reviewDays: [1, 30],
  reapplyDays: [0, 365],
}

const pointText = (s: PartnerSettings | null | undefined) => (s?.partnerPointCost == null ? '' : String(s.partnerPointCost))

export function AdminPartnerRulesPage() {
  const { t } = usePT()
  const toast = useToast()
  const { can } = useAdminPermissions()
  const canEdit = can('partners', 'update')
  const { data, error, reload } = useApi(() => getPartnerSettings(), [])
  const [form, setForm] = useState<Rules | null>(null)
  const [caps, setCaps] = useState<CapsForm>(() => capsForm())
  const [attribution, setAttribution] = useState<AttributionForm>(() => attributionForm())
  const [risk, setRisk] = useState<RiskForm>(() => riskForm())
  /** Empty = worked out from the rewards list. */
  const [point, setPoint] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!data) return
    setForm(data as Rules)
    setPoint(pointText(data))
    setCaps(capsForm(data.caps))
    setAttribution(attributionForm(data.attribution))
    setRisk(riskForm(data.risk))
  }, [data])

  if (error && !form) return <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>
  if (!form || !data) return <LoadingBlock />

  const dirty = JSON.stringify(form) !== JSON.stringify(data) || point !== pointText(data) || JSON.stringify(caps) !== JSON.stringify(capsForm(data.caps)) || JSON.stringify(attribution) !== JSON.stringify(attributionForm(data.attribution)) || JSON.stringify(risk) !== JSON.stringify(riskForm(data.risk))
  const badCaps = CAP_KEYS.some((key) => badCap(caps[key]))
  const bad = (Object.keys(RANGE) as NumKey[]).filter((k) => {
    const v = Number(form[k])
    return !Number.isFinite(v) || v < RANGE[k][0] || v > RANGE[k][1]
  })

  async function save() {
    if (!form) return
    setSaving(true)
    try {
      const r = await updatePartnerSettings({
        partnerMinWithdrawal: Number(form.partnerMinWithdrawal),
        partnerPayoutDays: Number(form.partnerPayoutDays),
        partnerCommissionRate: Number(form.partnerCommissionRate),
        partnerSelfCommission: form.partnerSelfCommission,
        partnerPointCost: point.trim() === '' ? null : Number(point),
        applicationsOpen: form.applicationsOpen,
        reviewDays: Number(form.reviewDays),
        reapplyDays: Number(form.reapplyDays),
        caps: capsPayload(caps),
        attribution: attributionPayload(attribution),
        risk: riskPayload(risk),
      } as Partial<PartnerSettings>)
      setForm((r.data as Rules) ?? form)
      toast.success(t('common.saved'))
      reload()
    } catch (e) {
      toast.error(t('common.failed'), errMsg(e))
    } finally {
      setSaving(false)
    }
  }

  function discard() {
    setForm(data as Rules)
    setPoint(pointText(data))
    setCaps(capsForm(data?.caps))
    setAttribution(attributionForm(data?.attribution))
    setRisk(riskForm(data?.risk))
  }

  const badPoint = point.trim() !== '' && !(Number(point) >= 0 && Number(point) <= 100)
  const invalid = bad.length > 0 || badPoint || badCaps || badWindow(attribution) || RISK_FIELDS.some((field) => badRisk(risk, field))
  const field = (key: NumKey, unit: string) => (
    <NumberRow
      label={t(`rules.${key}`)} help={t(`rules.${key}Help`)} unit={unit} min={RANGE[key][0]} max={RANGE[key][1]} disabled={!canEdit} value={String(form[key] ?? '')}
      error={bad.includes(key) ? t('rules.range', { min: RANGE[key][0], max: RANGE[key][1] }) : undefined}
      onChange={(value) => setForm({ ...form, [key]: value } as unknown as Rules)}
    />
  )

  return (
    <div className="pa flex flex-col gap-8">
      <AdminPageHeader title={t('rules.title')} subtitle={t('rules.subtitle')} />
      <SettingsSection title={t('rules.commission')} subtitle={t('rules.commissionHint', { value: form.referralDiscountType === 'percentage' ? `${form.referralDiscountValue}%` : form.referralDiscountValue })}>
        {field('partnerCommissionRate', '%')}
        <SwitchRow checked={form.partnerSelfCommission} disabled={!canEdit} onChange={(v) => setForm({ ...form, partnerSelfCommission: v })} label={t('rules.self')} help={t('rules.selfHelp')} />
        <NumberRow
          label={t('rules.pointCost')} help={t('rules.pointCostHelp')} unit={t('common.egp')} min={0} max={100} step="0.01" disabled={!canEdit} value={point} placeholder={t('rules.pointAuto')}
          error={badPoint ? t('rules.range', { min: 0, max: 100 }) : undefined} onChange={setPoint}
        />
      </SettingsSection>
      <PartnerCapsCard form={caps} settings={data} canEdit={canEdit} onChange={setCaps} />
      <AttributionCard form={attribution} canEdit={canEdit} onChange={setAttribution} />
      <RiskCard form={risk} canEdit={canEdit} onChange={setRisk} />
      <SettingsSection title={t('rules.withdrawals')} subtitle={t('rules.withdrawalsHint')}>
        {field('partnerMinWithdrawal', t('common.egp'))}
        {field('partnerPayoutDays', t('common.days'))}
      </SettingsSection>
      <SettingsSection title={t('rules.joining')} subtitle={t('rules.joiningHint')}>
        <SwitchRow checked={Boolean(form.applicationsOpen)} disabled={!canEdit} onChange={(v) => setForm({ ...form, applicationsOpen: v })} label={t('rules.applicationsOpen')} help={t('rules.applicationsOpenHelp')} />
        {field('reviewDays', t('common.days'))}
        {field('reapplyDays', t('common.days'))}
      </SettingsSection>
      {canEdit && dirty && (
        <div role="status" className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary-text/15 bg-[var(--admin-popover-bg)] px-4 py-3 shadow-lg">
          <p className={cn('text-sm font-medium', invalid ? 'text-support-error' : 'text-primary-text')}>{t(invalid ? 'rules.fixFirst' : 'rules.unsaved')}</p>
          <span className="flex gap-2">
            <AdminButton variant="ghost" disabled={saving} onClick={discard}>{t('rules.discard')}</AdminButton>
            <AdminButton loading={saving} disabled={invalid} onClick={() => void save()}>{t('common.save')}</AdminButton>
          </span>
        </div>
      )}
    </div>
  )
}
