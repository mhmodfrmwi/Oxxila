// The dialog a partner sees once after moving up a level.
import { ArrowLeft, ArrowUp, Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { markLevelSeen } from '../../../api/partnerDash'
import { PARTNERS_LEVELS_PATH } from '../../../config/routes'
import type { HomePayload } from '../../../types/partnerDash'
import { lastDayLabel, tierName } from '../../../utils/partnerDash'
import { PButton, PDialog } from '../ui'

export function LevelUpDialog({ data, onSeen }: { data: HomePayload; onSeen: () => void }) {
  const { t, i18n } = useTranslation('hub')
  const navigate = useNavigate()
  const lang = i18n.language
  const up = data.levelUp!
  async function done(goLevels: boolean) {
    onSeen()
    await markLevelSeen().catch(() => {})
    if (goLevels) navigate(PARTNERS_LEVELS_PATH)
  }
  const perks = [
    ...(up.to.commissionRate !== up.from.commissionRate ? [t('pHome.upPerk1', { rate: up.to.commissionRate })] : []),
    ...(up.keptUntil ? [t('pHome.upPerk2', { date: lastDayLabel(up.keptUntil, lang) })] : []),
  ]
  return (
    <PDialog
      title={t('pHome.upTitle', { tier: tierName(up.to, lang) })}
      lead={t('pHome.upLead')}
      onClose={() => void done(false)}
      footer={
        <>
          <PButton className="flex-1" onClick={() => void done(false)}>{t('pHome.upOk')}</PButton>
          <PButton kind="l" className="flex-1" onClick={() => void done(true)}>{t('pHome.upAll')}</PButton>
        </>
      }
    >
      <div className="mb-4 flex justify-center"><span className="pp-ic big !bg-[var(--pp-brand)] !text-white"><ArrowUp size={34} strokeWidth={2} aria-hidden /></span></div>
      <div className="flex items-center gap-2.5">
        <LevelBox label={t('pHome.upWas')} name={tierName(up.from, lang)} rate={up.from.commissionRate} />
        <ArrowLeft size={20} aria-hidden className="flex-none ltr:-scale-x-100" />
        <LevelBox label={t('pHome.upNow')} name={tierName(up.to, lang)} rate={up.to.commissionRate} on />
      </div>
      <ul className="mt-4 flex flex-col gap-2">
        {perks.map((x) => <li key={x} className="flex gap-2"><Check size={17} strokeWidth={2.4} aria-hidden className="pp-okc mt-1 flex-none" />{x}</li>)}
      </ul>
      <p className="pp-m pp-s mt-2.5">{t('pHome.upOld')}</p>
    </PDialog>
  )
}

function LevelBox({ label, name, rate, on }: { label: string; name: string; rate: number; on?: boolean }) {
  return (
    <div className={`flex-1 rounded-[var(--pp-r2,14px)] p-3 text-center ${on ? 'bg-[var(--pp-tint2)]' : 'bg-[var(--pp-tint)]'}`}>
      <div className="pp-m text-xs">{label}</div>
      <div className="text-base font-semibold">{name}</div>
      <div className={`text-[22px] font-semibold ${on ? 'text-[var(--pp-link)]' : 'text-[var(--pp-mute)]'}`} dir="ltr">{rate}%</div>
    </div>
  )
}
