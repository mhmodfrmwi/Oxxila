// "هيوصلك فين؟": the one address every PR product is sent to. Governorates and districts are the store's own shipping zones.
import { zoneName } from '../../utils/zoneName'
import { useEffect, useId, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { getPrAddress, savePrAddress } from '../../api/partnerWork'
import { getShippingCountries, getShippingGovernorates, getShippingZones, type ShippingDistrict, type ShippingGovernorate } from '../../api/shipping'
import { useToast } from '../../context/ToastContext'
import type { PrAddressInfo } from '../../types/partnerWork'
import { mobileDigits } from '../../utils/partnerHub'
import { phoneProblem, workError } from '../../utils/partnerWork'
import { Field, FieldNote, PButton, PDialog } from './ui'

const OTHER = 'other'

export function AddressDialog({ onClose, onSaved }: { onClose: () => void; onSaved: (info: PrAddressInfo, ordersCreated: number) => void }) {
  const { t } = useTranslation('hub')
  const toast = useToast()
  const govId = useId()
  const distId = useId()
  const [governorates, setGovernorates] = useState<ShippingGovernorate[] | null>(null)
  const [districts, setDistricts] = useState<ShippingDistrict[]>([])
  const [hasDistricts, setHasDistricts] = useState(true)
  const [governorateId, setGovernorateId] = useState('')
  const [districtId, setDistrictId] = useState('')
  const [line, setLine] = useState('')
  const [phone, setPhone] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  // The saved address (if any) and the list of governorates.
  useEffect(() => {
    let active = true
    Promise.all([
      getShippingCountries().then(async (c) => {
        const first = c.data?.[0]
        return first ? ((await getShippingGovernorates(first._id)).data ?? []) : []
      }),
      getPrAddress().catch(() => null),
    ])
      .then(([list, saved]) => {
        if (!active) return
        setGovernorates(list)
        const a = saved?.data?.address
        if (a) {
          setGovernorateId(a.governorateId)
          setDistrictId(a.isOther ? OTHER : (a.districtId ?? ''))
          setLine(a.addressLine)
          setPhone(a.phone)
        }
      })
      .catch(() => active && setFailed(true))
    return () => {
      active = false
    }
  }, [])

  // The districts of the governorate that is picked.
  useEffect(() => {
    if (!governorateId) return
    let active = true
    getShippingZones(governorateId)
      .then((response) => {
        if (!active) return
        const zones = response.data
        setHasDistricts(zones?.hasDistricts ?? true)
        setDistricts(zones?.districts ?? [])
        if (zones && !zones.hasDistricts) setDistrictId(OTHER)
      })
      .catch(() => active && setFailed(true))
    return () => {
      active = false
    }
  }, [governorateId])

  async function submit(event: FormEvent) {
    event.preventDefault()
    const next: Record<string, string> = {}
    if (!governorateId) next.governorate = t('pWork.addr.pickGovernorate')
    if (hasDistricts && !districtId) next.district = t('pWork.addr.pickDistrict')
    if (line.trim().length < 5) next.line = t('pWork.addr.lineBad')
    const bad = phoneProblem(t, phone)
    if (bad) next.phone = bad
    setErrors(next)
    setProblem('')
    if (Object.keys(next).length) return
    setBusy(true)
    try {
      const saved = (await savePrAddress({
        governorateId,
        ...(districtId && districtId !== OTHER ? { districtId } : {}),
        isOther: districtId === OTHER,
        addressLine: line.trim(),
        phone: mobileDigits(phone),
      })).data!
      toast.success(t('pWork.addr.saved'))
      onSaved({ line: saved.line, phoneMasked: saved.phoneMasked, set: true }, saved.ordersCreated ?? 0)
    } catch (error) {
      setProblem(workError(t, error))
      setBusy(false)
    }
  }

  return (
    <PDialog title={t('pWork.addr.title')} lead={t('pWork.addr.lead')} onClose={onClose}>
      <form onSubmit={(e) => void submit(e)} noValidate className="flex flex-col gap-3.5">
        <label className="pp-f" htmlFor={govId}>
          {t('pWork.addr.governorate')}
          <select
            id={govId}
            className="pp-in"
            value={governorateId}
            disabled={!governorates}
            aria-invalid={errors.governorate ? true : undefined}
            onChange={(e) => { setGovernorateId(e.target.value); setDistrictId(''); setDistricts([]) }}
          >
            <option value="" disabled>{t('apply.choose')}</option>
            {governorates?.map((g) => <option key={g._id} value={g._id}>{zoneName(g.name)}</option>)}
          </select>
          <FieldNote id={`${govId}-d`} error={errors.governorate} />
        </label>
        {hasDistricts && governorateId ? (
          <label className="pp-f" htmlFor={distId}>
            {t('pWork.addr.district')}
            <select id={distId} className="pp-in" value={districtId} aria-invalid={errors.district ? true : undefined} onChange={(e) => setDistrictId(e.target.value)}>
              <option value="" disabled>{t('apply.choose')}</option>
              {districts.map((d) => <option key={d._id} value={d._id}>{zoneName(d.name)}</option>)}
              <option value={OTHER}>{t('pWork.addr.other')}</option>
            </select>
            <FieldNote id={`${distId}-d`} error={errors.district} />
          </label>
        ) : null}
        <Field label={t('pWork.addr.line')} placeholder={t('pWork.addr.linePlaceholder')} value={line} maxLength={200} onChange={(e) => setLine(e.target.value)} error={errors.line} autoComplete="street-address" />
        <Field label={t('pWork.addr.phone')} placeholder="01X XXXX XXXX" value={phone} onChange={(e) => setPhone(e.target.value)} error={errors.phone} type="tel" inputMode="numeric" autoComplete="tel" ltr />
        {failed ? <p role="alert" className="pp-alert">{t('loadFailed')}</p> : null}
        {problem ? <p role="alert" className="pp-alert">{problem}</p> : null}
        <div className="flex gap-2">
          <PButton type="submit" className="flex-1" loading={busy}>{t('pWork.addr.save')}</PButton>
          <PButton kind="l" onClick={onClose}>{t('pWork.cancel')}</PButton>
        </div>
      </form>
    </PDialog>
  )
}
