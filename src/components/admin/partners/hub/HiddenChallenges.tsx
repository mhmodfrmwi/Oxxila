// Challenges open to everyone that this one partner should not see.
import { useState } from 'react'
import { getChallengeList, setChallengeHidden } from '../../../../api/partnerAdmin'
import { useToast } from '../../../../context/ToastContext'
import { AdminSwitch } from '../../ui/AdminSwitch'
import { errMsg, useApi, usePT } from './hooks'

export function HiddenChallenges({ hidden, partnerId, canEdit, onDone }: { hidden: string[]; partnerId: string; canEdit: boolean; onDone: () => void }) {
  const { t, i18n } = usePT()
  const toast = useToast()
  const { data } = useApi((signal) => getChallengeList({ signal }), [])
  const [busy, setBusy] = useState(false)
  const rows = (data?.challenges ?? []).filter((c) => c.isActive && c.audience === 'all')
  if (rows.length === 0) return null

  async function toggle(id: string, show: boolean) {
    setBusy(true)
    try {
      await setChallengeHidden(partnerId, id, !show)
      onDone()
    } catch (e) {
      toast.error(t('common.failed'), errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-3 border-t border-primary-text/10 pt-4">
      <span className="text-sm font-medium text-primary-text">{t('partner.challengesSeen')}</span>
      {rows.map((c) => (
        <AdminSwitch
          key={c._id}
          checked={!hidden.includes(c._id)}
          disabled={!canEdit || busy}
          onChange={(show) => void toggle(c._id, show)}
          label={i18n.language === 'ar' ? c.nameAr : c.nameEn}
        />
      ))}
    </div>
  )
}
