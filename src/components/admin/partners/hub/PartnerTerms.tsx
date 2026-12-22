// What one partner earns and gives: how their rate is worked out, their code's discount, and the team's notes.
import { useState, type FormEvent } from 'react'
import { updatePartnerTerms } from '../../../../api/partnerAdmin'
import { useToast } from '../../../../context/ToastContext'
import { cn } from '../../../../lib/cn'
import type { PartnerHub } from '../../../../types/partnerAdmin'
import { formPlan, planFormBad, type RatePlanForm } from '../../../../utils/ratePlan'
import { AdminButton } from '../../ui/AdminButton'
import { AdminField, AdminNumberInput } from '../../ui/AdminField'
import { adminInputClass } from '../../ui/adminInputStyles'
import { AdminSwitch } from '../../ui/AdminSwitch'
import { RateLadder, RatePlanFields, type LadderTier } from '../RatePlan'
import { errMsg, usePT } from './hooks'
import { Fact, SectionCard } from './kit'

const badPercent = (text: string) => text.trim() === '' || !(Number(text) >= 0 && Number(text) <= 100)

const savedForm = (hub: PartnerHub) => {
  const { rateMode, rateBonus, commissionRate, discountValue } = hub.terms
  // A number with no mode is the old "higher of the two" rule: nothing is picked until the team picks.
  const mode = rateMode ?? (commissionRate === null ? 'level' : null)
  return {
    plan: { mode, value: String((mode === 'bonus' ? rateBonus : mode === 'fixed' ? commissionRate : null) ?? '') } as RatePlanForm,
    ownDiscount: discountValue !== null,
    discount: discountValue === null ? '' : String(discountValue),
    notes: hub.profile.notes ?? '',
  }
}

export function PartnerTerms({ hub, partnerId, canEdit, onDone }: { hub: PartnerHub; partnerId: string; canEdit: boolean; onDone: () => void }) {
  const { t } = usePT()
  const toast = useToast()
  const saved = savedForm(hub)
  const [form, setForm] = useState(saved)
  const [busy, setBusy] = useState(false)
  const { terms, level } = hub

  const planChanged = form.plan.mode !== saved.plan.mode || form.plan.value !== saved.plan.value
  const discountChanged = form.ownDiscount !== saved.ownDiscount || (form.ownDiscount && form.discount !== saved.discount)
  const notesChanged = form.notes !== saved.notes
  const changed = planChanged || discountChanged || notesChanged
  const waiting = planFormBad(form.plan)
  const discountBad = form.ownDiscount && badPercent(form.discount)

  const old = form.plan.mode === null
  const plan = old ? { rateMode: null, rateBonus: null, commissionRate: terms.commissionRate } : formPlan(form.plan)
  const tiers: LadderTier[] = level.enabled
    ? level.tiers.map((x) => ({ key: x.key, nameAr: x.nameAr, nameEn: x.nameEn, rate: x.levelRate, discount: x.levelDiscount }))
    : [{ key: 'all', nameAr: t('ratePlan.noLevels'), nameEn: t('ratePlan.noLevels'), rate: terms.normalRate }]

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!changed || waiting || discountBad) return
    setBusy(true)
    try {
      const next = formPlan(form.plan)
      await updatePartnerTerms(partnerId, {
        ...(planChanged ? (next.rateMode === 'bonus' ? { rateMode: 'bonus', rateBonus: next.rateBonus } : next.rateMode === 'fixed' ? { rateMode: 'fixed', commissionRate: next.commissionRate } : { rateMode: 'level' }) : {}),
        ...(discountChanged ? { discountValue: form.ownDiscount ? Number(form.discount) : null } : {}),
        ...(notesChanged ? { notes: form.notes.trim() } : {}),
      })
      toast.success(t('common.saved'))
      onDone()
    } catch (e) {
      toast.error(t('common.failed'), errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  const ladder = (
    <RateLadder
      tiers={tiers}
      plan={plan}
      currentKey={level.current?.key}
      ownDiscount={form.ownDiscount && !discountBad ? Number(form.discount) : null}
      waiting={waiting}
    />
  )
  const oldNotice = old ? (
    <p className="rounded-xl bg-support-warning/12 px-4 py-3 text-sm text-primary-text">{t('ratePlan.old', { rate: terms.commissionRate })}</p>
  ) : null

  if (!canEdit) {
    return (
      <SectionCard title={t('partner.terms')}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Fact label={t('partner.f.rateNow')}>{terms.rate}%</Fact>
          <Fact label={t('ratePlan.title')}>{form.plan.mode ? t(`ratePlan.${form.plan.mode}`) : t('ratePlan.oldShort')}</Fact>
          {hub.profile.notes ? <Fact label={t('partner.f.notes')}>{hub.profile.notes}</Fact> : null}
        </div>
        {ladder}
      </SectionCard>
    )
  }

  return (
    <SectionCard title={t('ratePlan.title')} subtitle={t('ratePlan.hint')}>
      <form onSubmit={(event) => void save(event)} noValidate className="flex flex-col gap-5">
        {oldNotice}
        <RatePlanFields form={form.plan} onChange={(next) => setForm({ ...form, plan: next })} />
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium text-primary-text">{t('ratePlan.ladder')}</h3>
          {ladder}
        </div>
        <div className="flex flex-col gap-3 border-t border-primary-text/10 pt-4">
          <AdminSwitch
            checked={form.ownDiscount}
            onChange={(ownDiscount) => setForm({ ...form, ownDiscount })}
            label={t('ratePlan.ownDiscount')}
            description={t(level.enabled ? 'ratePlan.ownDiscountText' : 'ratePlan.ownDiscountTextOff')}
          />
          {form.ownDiscount ? (
            <AdminField label={t('ratePlan.ownDiscountLabel')} error={discountBad && form.discount !== '' ? t('partner.badPercent') : undefined}>
              {({ id, describedBy }) => (
                <AdminNumberInput id={id} aria-describedby={describedBy} inputMode="decimal" min={0} max={100} step="0.5" suffix="%" placeholder="15" value={form.discount} onValueChange={(discount) => setForm({ ...form, discount })} />
              )}
            </AdminField>
          ) : null}
        </div>
        <div className="border-t border-primary-text/10 pt-4">
          <AdminField label={t('partner.f.notes')}>
            {({ id, describedBy }) => (
              <textarea id={id} aria-describedby={describedBy} rows={3} maxLength={1000} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={cn(adminInputClass, 'h-auto py-2')} />
            )}
          </AdminField>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <AdminButton type="submit" size="sm" disabled={busy || !changed || waiting || discountBad}>{t('common.save')}</AdminButton>
          <span className="text-xs text-primary-text/70">{t('ratePlan.newOrders')}</span>
        </div>
      </form>
    </SectionCard>
  )
}
