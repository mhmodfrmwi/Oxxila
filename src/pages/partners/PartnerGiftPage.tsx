// منتج جايلك: a gift from the team. Confirming the address sends it; declining gives the units back.
import { Gift, Lock } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { confirmGift, declineGift, getGift, getPrAddress } from '../../api/partnerWork'
import { AddressDialog } from '../../components/partners/AddressDialog'
import { DashPage } from '../../components/partners/DashShell'
import { usePartner } from '../../components/partners/partnerContext'
import { Empty, PButton, PLink, Skeleton } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { AddressBox, ItemsLine, LoadError } from '../../components/partners/workParts'
import { PARTNERS_APP_PATH, PARTNERS_PRODUCTS_PATH } from '../../config/routes'
import { useToast } from '../../context/ToastContext'
import type { GiftDetail, PrAddressInfo } from '../../types/partnerWork'
import { isGone, workError } from '../../utils/partnerWork'

export function PartnerGiftPage() {
  const { t } = useTranslation('hub')
  const { shell } = usePartner()
  const { id = '' } = useParams()
  const { data, failed, error, reload } = useLoad(() => getGift(id), [id])
  const saved = useLoad(getPrAddress)
  if (shell.suspended) return <Navigate to={PARTNERS_APP_PATH} replace />
  const gone = failed && !data && isGone(error)
  return (
    <DashPage title={t('pWork.gift.title')} how="products" back={PARTNERS_PRODUCTS_PATH}>
      {gone ? (
        <Empty icon={Lock} title={t('pWork.gift.goneTitle')} text={t('pWork.gift.goneText')}>
          <PLink kind="l" to={PARTNERS_PRODUCTS_PATH}>{t('dash.products')}</PLink>
        </Empty>
      ) : failed && !data ? (
        <LoadError onRetry={reload} />
      ) : !data ? (
        <><Skeleton className="h-32" /><Skeleton className="h-40" /></>
      ) : (
        <Body g={data} fallback={saved.data ? { line: saved.data.line, phoneMasked: saved.data.phoneMasked, set: Boolean(saved.data.address) } : null} />
      )}
    </DashPage>
  )
}

function Body({ g, fallback }: { g: GiftDetail; fallback: PrAddressInfo | null }) {
  const { t } = useTranslation('hub')
  const toast = useToast()
  const navigate = useNavigate()
  const [override, setOverride] = useState<PrAddressInfo | null>(null)
  const info = override ?? g.address ?? fallback ?? { line: '', phoneMasked: '', set: false }
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState<'' | 'yes' | 'no'>('')
  const [problem, setProblem] = useState('')

  async function answer(accept: boolean) {
    if (accept && !info.set) return setEditing(true)
    setBusy(accept ? 'yes' : 'no')
    setProblem('')
    try {
      await (accept ? confirmGift : declineGift)(g._id)
      toast.success(t(accept ? 'pWork.gift.confirmed' : 'pWork.gift.declined'))
      void navigate(PARTNERS_PRODUCTS_PATH, { replace: true })
    } catch (error) {
      setProblem(workError(t, error))
      setBusy('')
    }
  }

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.4fr_1fr] lg:gap-4">
      <section className="pp-card flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <span className="pp-ic"><Gift size={20} strokeWidth={1.7} aria-hidden /></span>
          <div className="min-w-0">
            <div className="pp-m pp-s">{t('pWork.prod.giftLabel')}</div>
            <ItemsLine items={g.items} />
          </div>
        </div>
        {g.message ? <div className="pp-ex good"><b>{t('pWork.gift.teamMessage')}</b><p>«{g.message}»</p></div> : null}
        <p className="pp-m">{t('pWork.gift.nothingNeeded')}</p>
      </section>
      <section className="pp-card flex h-fit flex-col gap-3">
        <AddressBox info={info} onChange={() => setEditing(true)} />
        {problem ? <p role="alert" className="pp-alert">{problem}</p> : null}
        <PButton full loading={busy === 'yes'} disabled={busy === 'no'} onClick={() => void answer(true)}>{t('pWork.gift.confirm')}</PButton>
        <PButton kind="l" full loading={busy === 'no'} disabled={busy === 'yes'} onClick={() => void answer(false)}>{t('pWork.gift.decline')}</PButton>
      </section>
      {editing ? <AddressDialog onClose={() => setEditing(false)} onSaved={(next) => { setOverride(next); setEditing(false) }} /> : null}
    </div>
  )
}
