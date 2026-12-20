// What one partner earns and gives: a rate of their own, their code's discount, and the team's notes.
import { useState, type FormEvent } from 'react'
import { updatePartnerTerms } from '../../../../api/partnerAdmin'
import { useToast } from '../../../../context/ToastContext'
import { cn } from '../../../../lib/cn'
import type { PartnerHub } from '../../../../types/partnerAdmin'
import { AdminButton } from '../../ui/AdminButton'
import { AdminField } from '../../ui/AdminField'
import { adminInputClass } from '../../ui/adminInputStyles'
import { errMsg, tierLabel, usePT } from './hooks'
import { Fact, SectionCard } from './kit'

const asText = (value: number | null) => (value === null ? '' : String(value))
const asNumber = (text: string) => (text.trim() === '' ? null : Number(text))
const badPercent = (text: string) => text.trim() !== '' && !(Number(text) >= 0 && Number(text) <= 100)

export function PartnerTerms({ hub, partnerId, canEdit, onDone }: { hub: PartnerHub; partnerId: string; canEdit: boolean; onDone: () => void }) {
  const { t, i18n } = usePT()
  const toast = useToast()
  const saved = { rate: asText(hub.terms.commissionRate), discount: asText(hub.terms.discountValue), notes: hub.profile.notes ?? '' }
  const [form, setForm] = useState(saved)
  const [busy, setBusy] = useState(false)
  const changed = form.rate !== saved.rate || form.discount !== saved.discount || form.notes !== saved.notes
  const invalid = badPercent(form.rate) || badPercent(form.discount)

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!changed || invalid) return
    setBusy(true)
    try {
      await updatePartnerTerms(partnerId, { commissionRate: asNumber(form.rate), discountValue: asNumber(form.discount), notes: form.notes.trim() })
      toast.success(t('common.saved'))
      onDone()
    } catch (e) {
      toast.error(t('common.failed'), errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  const percent = (key: 'rate' | 'discount', label: string) => (
    <AdminField label={label} error={badPercent(form[key]) ? t('partner.badPercent') : undefined}>
      {({ id, describedBy }) => (
        <input
          id={id}
          aria-describedby={describedBy}
          type="number"
          min={0}
          max={100}
          step="0.5"
          dir="ltr"
          placeholder={t('partner.byLevel')}
          value={form[key]}
          onChange={(e) => setForm({ ...form, [key]: e.target.value })}
          className={cn(adminInputClass, 'tabular-nums')}
        />
      )}
    </AdminField>
  )

  return (
    <SectionCard title={t('partner.terms')} subtitle={t('partner.termsHint')}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Fact label={t('partner.f.level')}>{tierLabel(hub.level.current, i18n.language)}</Fact>
        <Fact label={t('partner.f.rateNow')}>{hub.terms.rate}%</Fact>
        {canEdit ? null : (
          <>
            <Fact label={t('partner.f.personalRate')}>{hub.terms.commissionRate !== null ? `${hub.terms.commissionRate}%` : t('partner.none')}</Fact>
            <Fact label={t('partner.f.discount')}>{hub.terms.discountValue !== null ? `${hub.terms.discountValue}%` : t('partner.byLevel')}</Fact>
            {hub.profile.notes ? <Fact label={t('partner.f.notes')}>{hub.profile.notes}</Fact> : null}
          </>
        )}
      </div>
      {canEdit ? (
        <form onSubmit={(event) => void save(event)} noValidate className="flex flex-col gap-4 border-t border-primary-text/10 pt-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {percent('rate', t('partner.setPersonal'))}
            {percent('discount', t('partner.setDiscount'))}
          </div>
          <p className="text-xs text-primary-text/70">{t('partner.termsHelp')}</p>
          <AdminField label={t('partner.f.notes')}>
            {({ id, describedBy }) => (
              <textarea id={id} aria-describedby={describedBy} rows={3} maxLength={1000} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={cn(adminInputClass, 'h-auto py-2')} />
            )}
          </AdminField>
          <AdminButton type="submit" size="sm" className="self-start" disabled={busy || !changed || invalid}>{t('common.save')}</AdminButton>
        </form>
      ) : null}
    </SectionCard>
  )
}
