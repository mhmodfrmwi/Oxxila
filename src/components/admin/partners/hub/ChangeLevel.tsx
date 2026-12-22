// "Change level" control for the partner page: pick a level, confirm, save.
import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { getLevels, updatePartnerTerms } from '../../../../api/partnerAdmin'
import { useToast } from '../../../../context/ToastContext'
import type { PartnerHub } from '../../../../types/partnerAdmin'
import { planRate } from '../../../../utils/ratePlan'
import { AdminButton } from '../../ui/AdminButton'
import { Dialog } from '../../ui/Dialog'
import { Select } from '../../ui/Select'
import { errMsg, tierLabel, useApi, usePT } from './hooks'

export function ChangeLevel({
  partnerId,
  currentKey,
  levelsOn,
  terms,
  onDone,
}: {
  partnerId: string
  currentKey?: string
  levelsOn: boolean
  /** Their own terms, so the dialog says what THEY will get on the new level. */
  terms: PartnerHub['terms']
  onDone: () => void
}) {
  const { t, i18n } = usePT()
  const toast = useToast()
  const { data } = useApi(() => getLevels(), [])
  const tiers = data?.tiers ?? []
  const [pick, setPick] = useState('')
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  if (tiers.length === 0) return null
  const chosen = tiers.find((x) => x.key === pick)

  async function save() {
    setBusy(true)
    try {
      await updatePartnerTerms(partnerId, { tier: pick })
      toast.success(t('partner.levelChanged'))
      setOpen(false)
      setPick('')
      onDone()
    } catch (e) {
      toast.error(t('common.failed'), errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-2 border-t border-primary-text/10 pt-4">
      <span className="text-sm font-medium text-primary-text">{t('partner.changeLevel')}</span>
      <div className="flex flex-wrap items-center gap-2">
        <Select
          className="w-48"
          aria-label={t('partner.changeLevel')}
          value={pick}
          placeholder={t('partner.pickLevel')}
          onValueChange={setPick}
          options={tiers.filter((x) => x.key !== currentKey).map((x) => ({ value: x.key, label: tierLabel(x, i18n.language) }))}
        />
        <AdminButton variant="secondary" disabled={!pick} onClick={() => setOpen(true)}>{t('partner.changeLevelBtn')}</AdminButton>
      </div>
      {!levelsOn && <p className="text-xs text-primary-text/70">{t('partner.changeLevelOff')}</p>}
      {createPortal(<Dialog
        open={open}
        onClose={() => setOpen(false)}
        size="sm"
        title={t('partner.changeLevelTitle', { name: chosen ? tierLabel(chosen, i18n.language) : '' })}
        description={t('partner.changeLevelHelp')}
        footer={
          <>
            <AdminButton variant="secondary" onClick={() => setOpen(false)}>{t('common.cancel')}</AdminButton>
            <AdminButton disabled={busy} onClick={() => void save()}>
              {busy && <Loader2 size={14} className="animate-spin" aria-hidden />}
              {t('partner.changeLevelConfirm')}
            </AdminButton>
          </>
        }
      >
        {chosen && <p className="text-sm text-primary-text/80">{t('partner.changeLevelRate', { rate: planRate(terms, chosen.commissionRate), discount: terms.discountValue ?? chosen.customerDiscount })}</p>}
      </Dialog>, document.body)}
    </div>
  )
}
