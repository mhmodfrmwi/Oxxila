// Notifications: the list.
import { useTranslation } from 'react-i18next'
import { DashPage } from '../../components/partners/DashShell'
import { NoticeRow } from '../../components/partners/notices'
import { usePartner } from '../../components/partners/partnerContext'
import { Empty, PButton, PLink, Skeleton } from '../../components/partners/ui'
import { PARTNERS_ACCOUNT_PATH, PARTNERS_APP_PATH } from '../../config/routes'
import { useToast } from '../../context/ToastContext'
import { usePartnerNotices } from '../../hooks/usePartnerNotices'
import { dashError } from '../../utils/partnerDash'

export function PartnerNotificationsPage() {
  const { t, i18n } = useTranslation('hub')
  const { shell } = usePartner()
  const toast = useToast()
  const { notices, failed, markOne, markAll } = usePartnerNotices()
  const fresh = notices?.filter((n) => !n.read) ?? []
  const old = notices?.filter((n) => n.read) ?? []
  return (
    <DashPage
      title={t('dash.notifications')}
      sub={shell.unread ? t('pNews.newCount', { count: shell.unread }) : undefined}
      act={shell.unread ? <PButton kind="l" onClick={() => void markAll().catch((e) => toast.error(dashError(t, e, i18n.language)))}>{t('dash.markAll')}</PButton> : undefined}
    >
      {failed ? <p role="alert" className="pp-alert">{t('loadFailed')}</p> : null}
      {!notices && !failed ? <Skeleton className="h-40" /> : null}
      {notices?.length === 0 ? (
        <Empty art="bell" title={t('pNews.emptyTitle')} text={t('pNews.emptyText')}><PLink kind="l" to={PARTNERS_APP_PATH}>{t('pNews.toHome')}</PLink></Empty>
      ) : null}
      {notices?.length ? (
        <div className="grid items-start grid-cols-1 gap-3 lg:grid-cols-[1fr_300px] lg:gap-4">
          <div className="flex min-w-0 flex-col gap-3 lg:gap-4">
            {fresh.length ? <Group title={t('pNews.fresh')}>{fresh.map((n) => <NoticeRow key={n._id} notice={n} onOpen={(x) => markOne(x._id)} />)}</Group> : null}
            {old.length ? <Group title={t(fresh.length ? 'pNews.earlier' : 'pNews.all')}>{old.map((n) => <NoticeRow key={n._id} notice={n} />)}</Group> : null}
          </div>
          <section className="pp-card">
            <h2 className="pp-h2">{t('pNews.whereTitle')}</h2>
            <p className="pp-m my-1 mb-3">{t('pNews.whereText')}</p>
            <PLink kind="l" size="sm" to={PARTNERS_ACCOUNT_PATH}>{t('pNews.changeInAccount')}</PLink>
          </section>
        </div>
      ) : null}
    </DashPage>
  )
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="pp-card flat">
      <h2 className="pp-h3 border-b border-[var(--pp-line)] px-[18px] py-3">{title}</h2>
      <div className="pp-lines">{children}</div>
    </section>
  )
}
