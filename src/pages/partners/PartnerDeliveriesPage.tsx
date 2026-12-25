// «تسليماتي»: what is owed (with the deadline), «هو ده؟» answers, and everything the partner delivered.
import { Camera, Plus, TriangleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Navigate } from 'react-router-dom'
import { getMyDeliveries } from '../../api/partnerDeliveries'
import { AskedVideo } from '../../components/partners/deliveries/SendVideo'
import { ConfirmCard, DeliveredGallery, TaskCardView } from '../../components/partners/deliveries/parts'
import { DashPage } from '../../components/partners/DashShell'
import { Hint } from '../../components/partners/help/Hint'
import { usePartner } from '../../components/partners/partnerContext'
import { Banner, Empty, PLink, Skeleton } from '../../components/partners/ui'
import '../../styles/partners-work.css'
import { useLoad } from '../../components/partners/useLoad'
import { LoadError } from '../../components/partners/workParts'
import { PARTNERS_ADD_CONTENT_PATH, PARTNERS_APP_PATH } from '../../config/routes'

export function PartnerDeliveriesPage() {
  const { t } = useTranslation('hub')
  const { shell } = usePartner()
  const { data, failed, reload } = useLoad(getMyDeliveries, [], 'deliveries')
  if (shell.suspended) return <Navigate to={PARTNERS_APP_PATH} replace />
  const waiting = data?.due.flatMap((x) => (x.waiting ? [x.waiting] : [])) ?? []
  const addLink = (
    <PLink size="sm" icon={Plus} to={`${PARTNERS_ADD_CONTENT_PATH}?type=post`}>{t('deliv.addBtn')}</PLink>
  )
  return (
    <DashPage title={t('dash.deliveries')} how="deliveries" sub={t('deliv.sub')} act={addLink}>
      {failed && !data ? (
        <LoadError onRetry={reload} />
      ) : !data ? (
        <><Skeleton className="h-36" /><Skeleton className="h-44" /></>
      ) : (
        <>
          {data.meta.igTags && !data.meta.ok ? (
            <Banner tone="wa" icon={TriangleAlert} title={t('deliv.metaDown.title')}>{t('deliv.metaDown.text')}</Banner>
          ) : null}
          {data.delivered.filter((c) => (c.file.asked || c.file.owed) && c.file.send).map((c) => <AskedVideo key={c._id} content={c} onDone={reload} />)}
          {waiting.map((c) => <ConfirmCard key={c._id} content={c} onDone={reload} />)}
          {data.due.length ? (
            <section data-pt="deliveries-due" className="pw-list" aria-label={t('deliv.dueTitle')}>
              <div className="ph-line"><h2 className="pw-h2">{t('deliv.dueTitle')}</h2><Hint topic="deliveries" step="deadline" about={t('deliv.dueTitle')} /></div>
              {data.due.map((c) => <TaskCardView key={`${c.kind}-${c.item}`} card={c} />)}
            </section>
          ) : (
            <Empty art="reel" title={t('deliv.emptyTitle')} text={t('deliv.emptyText')} />
          )}
          <div data-pt="deliveries-add" className="pw-addbar">
            <span className="pw-addbar-i"><Camera size={20} strokeWidth={1.7} aria-hidden /></span>
            <div className="pw-addbar-t"><b>{t('deliv.addbarTitle')} <Hint topic="deliveries" step="own" about={t('deliv.addbarTitle')} /></b><span className="pp-m">{t('deliv.addbarText')}</span></div>
            <div className="pw-addbar-b">
              <PLink kind="l" size="sm" to={`${PARTNERS_ADD_CONTENT_PATH}?type=post`}>{t('deliv.postOrReel')}</PLink>
              <PLink kind="l" size="sm" to={`${PARTNERS_ADD_CONTENT_PATH}?type=story`}>{t('deliv.story')}</PLink>
            </div>
          </div>
          <DeliveredGallery items={data.delivered} onChanged={reload} />
        </>
      )}
    </DashPage>
  )
}
