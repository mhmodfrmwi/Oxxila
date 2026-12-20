// "طلبك على الحملة": where the partner's entry stands, in one screen with a few states.
import { Clock, Hourglass, Lock, PackageCheck, PartyPopper, Undo2, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useParams } from 'react-router-dom'
import { getWorkBatch, getWorkCampaign, withdrawBatch, withdrawCampaign } from '../../api/partnerWork'
import { AddressDialog } from '../../components/partners/AddressDialog'
import { DashPage } from '../../components/partners/DashShell'
import { usePartner } from '../../components/partners/partnerContext'
import { Empty, PButton, PDialog, PLink, Skeleton } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { Area, LoadError, Thumb, Timeline } from '../../components/partners/workParts'
import { PARTNERS_APP_PATH, PARTNERS_CAMPAIGNS_PATH } from '../../config/routes'
import { useToast } from '../../context/ToastContext'
import type { WorkDetail, WorkMine, WorkType } from '../../types/partnerWork'
import { dayLabel } from '../../utils/partnerDash'
import { cardTitle, hasBundle, isGone, MY_WORK_PATH, orderId, pickedProduct, trackPath, workError, workInvitePath, workTitle } from '../../utils/partnerWork'

export function PartnerEntryPage({ type }: { type: WorkType }) {
  const { t, i18n } = useTranslation('hub')
  const { shell } = usePartner()
  const { id = '' } = useParams()
  const { data, failed, error, reload } = useLoad(() => (type === 'batch' ? getWorkBatch(id) : getWorkCampaign(id)), [type, id])
  if (shell.suspended) return <Navigate to={PARTNERS_APP_PATH} replace />
  if (data && !data.mine) return <Navigate to={`${PARTNERS_CAMPAIGNS_PATH}/${type === 'batch' ? 'b' : 'c'}/${id}`} replace />
  if (data?.mine?.status === 'invited') return <Navigate to={workInvitePath(type, id)} replace />
  const gone = failed && !data && isGone(error)
  return (
    <DashPage title={t('pWork.st.page')} sub={data ? workTitle(t, data, i18n.language) : undefined} back={MY_WORK_PATH}>
      {gone ? (
        <Empty icon={Lock} title={t('pWork.goneTitle')} text={t('pWork.goneText')}>
          <PLink kind="l" to={PARTNERS_CAMPAIGNS_PATH}>{t('pWork.seeOpen')}</PLink>
        </Empty>
      ) : failed && !data ? (
        <LoadError onRetry={reload} />
      ) : !data || !data.mine ? (
        <><Skeleton className="h-24" /><Skeleton className="h-44" /></>
      ) : (
        <Body d={data} mine={data.mine} type={type} reload={reload} />
      )}
    </DashPage>
  )
}

const HIDE_TIMELINE = new Set(['declined', 'withdrawn', 'cancelled', 'expired', 'invite_declined'])

function Body({ d, mine, type, reload }: { d: WorkDetail; mine: WorkMine; type: WorkType; reload: () => void }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const [quit, setQuit] = useState(false)
  const [editing, setEditing] = useState(false)
  const status = mine.status
  const order = orderId(mine)
  const product = pickedProduct(d, mine)
  const current = mine.timeline.find((s) => !s.done)?.key ?? null
  const shipped = Boolean(mine.receivedAt) || (typeof mine.order === 'object' && mine.order !== null && (Boolean(mine.order.trackingNo) || mine.order.status === 'shipped' || mine.order.status === 'delivered'))
  const canQuit = !shipped && (status === 'applied' || status === 'accepted')
  const bundle = hasBundle(d)

  const head = (() => {
    switch (status) {
      case 'applied':
        return { icon: Hourglass, title: t(type === 'batch' ? 'pWork.st.waitBatch' : 'pWork.st.waitCampaign'), text: t('pWork.st.waitText', { date: dayLabel(d.resultAt, lang) }) }
      case 'accepted':
      case 'done':
        return {
          icon: status === 'done' ? PackageCheck : PartyPopper,
          title: t(status === 'done' ? 'pWork.st.done' : 'pWork.st.yes'),
          text: status === 'done' ? t('pWork.st.doneText') : bundle
            ? mine.needsAddress ? t('pWork.st.yesNeedsAddress') : t('pWork.st.yesShip', { date: dayLabel(d.shipAt, lang), days: d.deliverDays ?? d.content?.deliverDays ?? 14 })
            : t('pWork.st.yesCash', { days: d.deliverDays ?? d.content?.deliverDays ?? 14 }),
        }
      case 'next':
        return { icon: Clock, title: t('pWork.st.nextTitle'), text: t('pWork.st.nextText') }
      case 'declined':
        return { icon: X, title: t('pWork.st.noTitle'), text: t('pWork.st.noText') }
      case 'withdrawn':
        return { icon: Undo2, title: t('pWork.st.withdrawn'), text: t('pWork.st.withdrawnText') }
      default:
        return { icon: Lock, title: t(`pWork.status.${status}`), text: t('pWork.st.otherText') }
    }
  })()
  const Icon = head.icon
  const idea = mine.idea

  return (
    <>
      {!HIDE_TIMELINE.has(status) && mine.timeline.length ? <section className="pp-card"><Timeline steps={mine.timeline} current={current} /></section> : null}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.4fr_1fr] lg:gap-4">
        <section className={`pp-hd h-fit flex flex-col gap-3 ${status === 'accepted' || status === 'done' ? 't-ok' : status === 'applied' || status === 'next' ? 't-wa' : 't-gr'}`}>
          <div className="flex items-start gap-3">
            <span className="pp-ti !size-12 !bg-[var(--pp-card)]"><Icon size={20} strokeWidth={1.7} aria-hidden /></span>
            <div className="min-w-0">
              <h2 className="pp-h2 !text-[19px]">{head.title}</h2>
              <p className="mt-1">{head.text}</p>
            </div>
          </div>
          {status === 'declined' && mine.reason ? (
            <div className="pp-ex"><b>{t('pWork.st.teamNote')}</b><p>{mine.reason}</p></div>
          ) : null}
          <div className="mt-1 flex flex-wrap gap-2">
            {(status === 'accepted' || status === 'done') && mine.needsAddress ? <PButton onClick={() => setEditing(true)}>{t('pWork.addr.add')}</PButton> : null}
            {(status === 'accepted' || status === 'done') && order ? <PLink to={trackPath(order)}>{t('pWork.st.track')}</PLink> : null}
            {canQuit ? <PButton kind="l" onClick={() => setQuit(true)}>{t('pWork.st.quit')}</PButton> : null}
            {status === 'accepted' || status === 'done' ? null : <PLink kind={status === 'applied' || status === 'next' || status === 'declined' ? 'l' : 'p'} to={PARTNERS_CAMPAIGNS_PATH}>{t('pWork.st.seeOthers')}</PLink>}
          </div>
        </section>
        <section className="pp-card flex h-fit flex-col gap-3">
          <h2 className="pp-h2">{t('pWork.st.summary')}</h2>
          {product ? <div className="flex items-center gap-3"><Thumb src={product.image} /><div><div className="pp-m pp-s">{t('pWork.st.product')}</div><b className="font-semibold">{product.name}</b></div></div> : null}
          <div><div className="pp-m pp-s">{t('pWork.st.campaign')}</div><b className="font-semibold">{type === 'batch' ? t('pWork.batch.titleShort') : cardTitle(d, lang)}</b></div>
          {mine.format ? <div><div className="pp-m pp-s">{t('pWork.st.format')}</div><b className="font-semibold">{t(`pWork.format.${mine.format}`)}</b></div> : null}
          {idea?.hook ? <div><div className="pp-m pp-s">{t('pWork.st.idea')}</div><blockquote className="pp-qt">«{idea.hook}»</blockquote></div> : null}
        </section>
      </div>
      {quit ? <QuitDialog d={d} type={type} onClose={() => setQuit(false)} onDone={() => { setQuit(false); reload() }} /> : null}
      {editing ? <AddressDialog onClose={() => setEditing(false)} onSaved={() => { setEditing(false); reload() }} /> : null}
    </>
  )
}

function QuitDialog({ d, type, onClose, onDone }: { d: WorkDetail; type: WorkType; onClose: () => void; onDone: () => void }) {
  const { t } = useTranslation('hub')
  const toast = useToast()
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  async function quit() {
    setBusy(true)
    setProblem('')
    try {
      await (type === 'batch' ? withdrawBatch : withdrawCampaign)(d._id, reason.trim() || undefined)
      toast.success(t('pWork.quit.done'))
      onDone()
    } catch (error) {
      setProblem(workError(t, error))
      setBusy(false)
    }
  }
  return (
    <PDialog
      title={t('pWork.quit.title')}
      lead={t('pWork.quit.text')}
      onClose={onClose}
      footer={<><PButton loading={busy} onClick={() => void quit()}>{t('pWork.quit.yes')}</PButton><PButton kind="l" onClick={onClose}>{t('pWork.quit.no')}</PButton></>}
    >
      <div className="flex flex-col gap-3">
        <Area label={`${t('pWork.quit.reason')} ${t('pWork.optional')}`} placeholder={t('pWork.quit.placeholder')} value={reason} onChange={setReason} max={300} />
        {problem ? <p role="alert" className="pp-alert">{problem}</p> : null}
      </div>
    </PDialog>
  )
}
