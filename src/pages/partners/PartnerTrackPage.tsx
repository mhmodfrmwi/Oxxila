// "<المنتج> في الطريق": four steps from the address to the door, and the partner's «وصلني».
import { Check, Lock } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useParams } from 'react-router-dom'
import { getTrack, markReceived } from '../../api/partnerWork'
import { Panel } from '../../components/partners/dashParts'
import { DashPage } from '../../components/partners/DashShell'
import { usePartner } from '../../components/partners/partnerContext'
import { Empty, PButton, PLink, Skeleton } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { Facts, LoadError } from '../../components/partners/workParts'
import { PARTNERS_APP_PATH, PARTNERS_PRODUCTS_PATH } from '../../config/routes'
import { useToast } from '../../context/ToastContext'
import { cn } from '../../lib/cn'
import type { TrackPayload } from '../../types/partnerWork'
import { dayLabel } from '../../utils/partnerDash'
import { isGone, workError } from '../../utils/partnerWork'

export function PartnerTrackPage() {
  const { t } = useTranslation('hub')
  const { shell } = usePartner()
  const { id = '' } = useParams()
  const { data, failed, error, reload } = useLoad(() => getTrack(id), [id])
  if (shell.suspended) return <Navigate to={PARTNERS_APP_PATH} replace />
  const gone = failed && !data && isGone(error)
  const name = data?.items.map((i) => i.name).join(' + ') ?? ''
  const arrived = Boolean(data?.receivedAt)
  return (
    <DashPage how="products" title={data ? t(arrived ? 'pWork.track.arrivedTitle' : 'pWork.track.title', { name }) : t('dash.products')} back={PARTNERS_PRODUCTS_PATH}>
      {gone ? (
        <Empty icon={Lock} title={t('pWork.track.goneTitle')} text={t('pWork.track.goneText')}>
          <PLink kind="l" to={PARTNERS_PRODUCTS_PATH}>{t('dash.products')}</PLink>
        </Empty>
      ) : failed && !data ? (
        <LoadError onRetry={reload} />
      ) : !data ? (
        <><Skeleton className="h-52" /><Skeleton className="h-32" /></>
      ) : (
        <Body d={data} reload={reload} />
      )}
    </DashPage>
  )
}

function Body({ d, reload }: { d: TrackPayload; reload: () => void }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const arrived = Boolean(d.receivedAt)
  async function received() {
    setBusy(true)
    try {
      await markReceived(d._id)
      toast.success(t('pWork.track.thanks'))
      reload()
    } catch (error) {
      toast.error(workError(t, error))
    } finally {
      setBusy(false)
    }
  }
  const note = (key: string, at: string | null, done: boolean) => {
    if (key === 'onway' && !done && d.expectedAt) return t('pWork.track.expected', { date: dayLabel(d.expectedAt, lang) })
    if (key === 'received' && !done) return t('pWork.track.askYou')
    return at ? dayLabel(at, lang) : ''
  }
  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.4fr_1fr] lg:gap-4">
      <div className="flex flex-col gap-3 lg:gap-4">
        <Panel title={t('pWork.track.steps')}>
          <ol className="pp-lines">
            {d.steps.map((s, i) => (
              <li key={s.key} className={cn('pp-step', s.done && 'done')}>
                <span className="pp-step-n">{s.done ? <Check size={17} strokeWidth={2.4} aria-hidden /> : i + 1}</span>
                <span className="min-w-0 flex-1">
                  <b className="block font-semibold">{t(`pWork.track.step.${s.key}`)}</b>
                  <span className="pp-m pp-s">{note(s.key, s.at, s.done)}</span>
                </span>
              </li>
            ))}
          </ol>
        </Panel>
        {!arrived ? (
          <section className="pp-card flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-[200px] flex-1"><b className="block font-semibold">{t('pWork.track.gotIt', { name: d.items[0]?.name ?? '' })}</b><span className="pp-m">{t('pWork.track.gotItText')}</span></div>
            <PButton loading={busy} onClick={() => void received()}>{t('pWork.track.received')}</PButton>
          </section>
        ) : null}
      </div>
      <Panel title={t('pWork.track.shipment')}>
        <Facts rows={[
          { label: t('pWork.track.no'), value: d.trackingNo ? <span dir="ltr">{d.trackingNo}</span> : '—' },
          { label: t('pWork.track.eta'), value: d.expectedAt ? dayLabel(d.expectedAt, lang) : '—' },
          { label: t('pWork.track.to'), value: d.address.set ? d.address.line : '—' },
          { label: t('pWork.track.phone'), value: d.address.set ? <span dir="ltr">{d.address.phoneMasked}</span> : '—' },
        ]} />
      </Panel>
    </div>
  )
}
