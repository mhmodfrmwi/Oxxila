// «تسليماتي»: what is owed (with the deadline), «هو ده؟» answers, and everything the partner delivered.
import { Camera, CircleDashed, Plus, TriangleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate } from 'react-router-dom'
import { getMyDeliveries } from '../../api/partnerDeliveries'
import { Panel } from '../../components/partners/dashParts'
import { ContentRow, ConfirmCard, TaskCardView } from '../../components/partners/deliveries/parts'
import { DashPage } from '../../components/partners/DashShell'
import { usePartner } from '../../components/partners/partnerContext'
import { Banner, Empty, PLink, Skeleton } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { LoadError } from '../../components/partners/workParts'
import { PARTNERS_ADD_CONTENT_PATH, PARTNERS_APP_PATH } from '../../config/routes'

export function PartnerDeliveriesPage() {
  const { t } = useTranslation('hub')
  const { shell } = usePartner()
  const { data, failed, reload } = useLoad(getMyDeliveries)
  if (shell.suspended) return <Navigate to={PARTNERS_APP_PATH} replace />
  const waiting = data?.due.flatMap((x) => (x.waiting ? [x.waiting] : [])) ?? []
  const addLink = (
    <PLink size="sm" icon={Plus} to={`${PARTNERS_ADD_CONTENT_PATH}?type=post`}>{t('deliv.addBtn')}</PLink>
  )
  return (
    <DashPage title={t('dash.deliveries')} sub={t('deliv.sub')} act={addLink}>
      {failed && !data ? (
        <LoadError onRetry={reload} />
      ) : !data ? (
        <><Skeleton className="h-36" /><Skeleton className="h-44" /></>
      ) : (
        <>
          {data.meta.igTags && !data.meta.ok ? (
            <Banner tone="wa" icon={TriangleAlert} title={t('deliv.metaDown.title')}>{t('deliv.metaDown.text')}</Banner>
          ) : null}
          {waiting.map((c) => <ConfirmCard key={c._id} content={c} onDone={reload} />)}
          <div className="pp-side">
          <div>
          {data.due.length ? (
            <section className="flex flex-col gap-3" aria-label={t('deliv.dueTitle')}>
              <h2 className="pp-h2">{t('deliv.dueTitle')}</h2>
              <div className={data.due.length > 1 ? 'grid gap-3 md:grid-cols-2 lg:gap-4' : 'pp-lone'}>
                {data.due.map((c) => <TaskCardView key={`${c.kind}-${c.item}`} card={c} />)}
              </div>
            </section>
          ) : (
            <Empty art="reel" title={t('deliv.emptyTitle')} text={t('deliv.emptyText')} />
          )}
          <Panel flat title={t('deliv.deliveredTitle')}>
            {data.delivered.length ? (
              <ul className="pp-lines px-4 lg:px-5">{data.delivered.map((c) => <ContentRow key={c._id} c={c} />)}</ul>
            ) : (
              <p className="pp-m px-4 pb-4 lg:px-5">{t('deliv.deliveredEmpty')}</p>
            )}
            <div className="h-1.5" />
          </Panel>
          </div>
          <aside>
            <Panel title={t('deliv.newPostTitle')}>
              <p className="pp-m mb-3.5">{t('deliv.newPostText')}</p>
              <div className="grid grid-cols-2 gap-2.5">
                <Link to={`${PARTNERS_ADD_CONTENT_PATH}?type=post`} className="pp-plain t-v flex flex-col items-center gap-2 rounded-2xl bg-[var(--t-bg)] px-2 py-4 text-center font-semibold no-underline"><span className="pp-ti !bg-[var(--pp-card)]"><Camera size={19} strokeWidth={1.8} aria-hidden /></span>{t('deliv.postOrReel')}</Link>
                <Link to={`${PARTNERS_ADD_CONTENT_PATH}?type=story`} className="pp-plain t-wa flex flex-col items-center gap-2 rounded-2xl bg-[var(--t-bg)] px-2 py-4 text-center font-semibold no-underline"><span className="pp-ti !bg-[var(--pp-card)]"><CircleDashed size={19} strokeWidth={1.8} aria-hidden /></span>{t('deliv.story')}</Link>
              </div>
            </Panel>
          </aside>
          </div>
        </>
      )}
    </DashPage>
  )
}
