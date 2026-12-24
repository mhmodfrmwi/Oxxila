// src/pages/admin/AdminPartnerRulesPage.tsx — the numbers the partners programme runs on.
import { Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { getPartnerSettings, updatePartnerSettings } from '../../api/partners'
import { AttributionCard } from '../../components/admin/partners/AttributionCard'
import { PartnerCapsCard } from '../../components/admin/partners/PartnerCapsCard'
import { RiskCard } from '../../components/admin/partners/RiskCard'
import { RISK_FIELDS, badRisk, riskForm, riskPayload, type RiskForm } from '../../components/admin/partners/risk'
import { attributionForm, attributionPayload, badWindow, type AttributionForm } from '../../components/admin/partners/attribution'
import { CAP_KEYS, badCap, capsForm, capsPayload, type CapsForm } from '../../components/admin/partners/partnerCaps'
import { AdminPageHeader, ErrorBlock, LoadingBlock, SectionCard } from '../../components/admin/partners/hub/kit'
import { errMsg, useApi, usePT } from '../../components/admin/partners/hub/hooks'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { adminInputClass } from '../../components/admin/ui/adminInputStyles'
import { AdminSwitch } from '../../components/admin/ui/AdminSwitch'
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
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!data) return
    setForm(data as Rules)
    setCaps(capsForm(data.caps))
    setAttribution(attributionForm(data.attribution))
    setRisk(riskForm(data.risk))
  }, [data])

  if (error && !form) return <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>
  if (!form || !data) return <LoadingBlock />

  const dirty = JSON.stringify(form) !== JSON.stringify(data) || JSON.stringify(caps) !== JSON.stringify(capsForm(data.caps)) || JSON.stringify(attribution) !== JSON.stringify(attributionForm(data.attribution)) || JSON.stringify(risk) !== JSON.stringify(riskForm(data.risk))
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

  const field = (key: NumKey, unit: string) => (
    <label className="grid gap-1.5 text-sm font-medium text-primary-text">
      {t(`rules.${key}`)}
      <span className="relative">
        <input
          type="number"
          dir="ltr"
          min={RANGE[key][0]}
          max={RANGE[key][1]}
          disabled={!canEdit}
          value={String(form[key] ?? '')}
          onChange={(e) => setForm({ ...form, [key]: e.target.value } as unknown as Rules)}
          aria-invalid={bad.includes(key) || undefined}
          className={cn(adminInputClass, 'tabular-nums pe-14', bad.includes(key) && 'border-support-error/60')}
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-primary-text/45">{unit}</span>
      </span>
      <span className="text-xs font-normal text-primary-text/55">{t(`rules.${key}Help`)}</span>
    </label>
  )

  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader
        title={t('rules.title')}
        subtitle={t('rules.subtitle')}
        actions={canEdit ? <AdminButton disabled={!dirty || saving || bad.length > 0 || badCaps || badWindow(attribution) || RISK_FIELDS.some((field) => badRisk(risk, field))} onClick={() => void save()}>{saving && <Loader2 size={14} className="animate-spin" aria-hidden />}{t('common.save')}</AdminButton> : undefined}
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <SectionCard title={t('rules.withdrawals')}>
          {field('partnerMinWithdrawal', t('common.egp'))}
          {field('partnerPayoutDays', t('common.days'))}
        </SectionCard>
        <SectionCard title={t('rules.joining')}>
          <AdminSwitch checked={Boolean(form.applicationsOpen)} disabled={!canEdit} onChange={(v) => setForm({ ...form, applicationsOpen: v })} label={t('rules.applicationsOpen')} description={t('rules.applicationsOpenHelp')} />
          {field('reviewDays', t('common.days'))}
          {field('reapplyDays', t('common.days'))}
        </SectionCard>
        <SectionCard title={t('rules.commission')}>
          {field('partnerCommissionRate', '%')}
          <AdminSwitch checked={form.partnerSelfCommission} disabled={!canEdit} onChange={(v) => setForm({ ...form, partnerSelfCommission: v })} label={t('rules.self')} description={t('rules.selfHelp')} />
          <p className="rounded-xl bg-accent/5 px-3 py-2 text-xs text-primary-text/60">{t('rules.discountNote', { value: form.referralDiscountType === 'percentage' ? `${form.referralDiscountValue}%` : form.referralDiscountValue })}</p>
        </SectionCard>
        <AttributionCard form={attribution} canEdit={canEdit} onChange={setAttribution} />
      </div>
      <PartnerCapsCard form={caps} settings={data} canEdit={canEdit} onChange={setCaps} />
      <RiskCard form={risk} canEdit={canEdit} onChange={setRisk} />
    </div>
  )
}
