// Notifications: the list, and a message from the team on its own page.
import { MessageCircle } from 'lucide-react'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { getPartnerNotice, getPartnerUnread } from '../../api/partnerDash'
import mark from '../../assets/oxxila-logo-mark.svg'
import { DashPage } from '../../components/partners/DashShell'
import { NoticeRow } from '../../components/partners/notices'
import { usePartner } from '../../components/partners/partnerContext'
import { Empty, PButton, PLink, Skeleton, WhatsAppLink } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { PARTNERS_ACCOUNT_PATH, PARTNERS_APP_PATH, PARTNERS_NOTIFICATIONS_PATH } from '../../config/routes'
import { useToast } from '../../context/ToastContext'
import { usePartnerNotices } from '../../hooks/usePartnerNotices'
import { dashError, dayLabel, timeOfDay } from '../../utils/partnerDash'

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

/** One message from the team. Opening it marks it read. */
export function PartnerMessagePage() {
  const { t, i18n } = useTranslation('hub')
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { update } = usePartner()
  const { data, failed } = useLoad(() => getPartnerNotice(id), [id])

  useEffect(() => {
    if (!data) return
    getPartnerUnread().then((r) => update({ unread: r.data?.unread ?? 0 })).catch(() => {})
  }, [data, update])

  if (failed) return <Navigate to={PARTNERS_NOTIFICATIONS_PATH} replace />
  if (data && data.type !== 'message') return <Navigate to={PARTNERS_NOTIFICATIONS_PATH} replace />
  const link = data?.params.link && /^\/(?!\/)/.test(data.params.link) ? data.params.link : null
  return (
    <DashPage title={t('pNews.messageTitle')} sub={t('dash.notifications')} back={PARTNERS_NOTIFICATIONS_PATH}>
      {!data ? <Skeleton className="h-64" /> : (
        <div className="grid items-start grid-cols-1 gap-3 lg:grid-cols-[1fr_300px] lg:gap-4">
          <article className="pp-card !p-[18px] lg:!p-[26px]">
            <div className="mb-4 flex items-center gap-3">
              <span className="pp-av !bg-[var(--pp-soft)]"><img src={mark} alt="" className="size-[22px] object-contain" /></span>
              <div>
                <b className="font-semibold">{t('pNews.fromTeam')}</b>
                <div className="pp-m pp-s">{dayLabel(data.createdAt, i18n.language)} · {timeOfDay(data.createdAt, i18n.language)}</div>
              </div>
            </div>
            <h2 className="mb-2 text-lg font-semibold">{data.params.title}</h2>
            <p className="max-w-[600px] text-[15.5px] leading-[1.85] whitespace-pre-line [overflow-wrap:anywhere]">{data.params.body}</p>
            {link ? <div className="mt-5"><PButton onClick={() => navigate(link)}>{t('pNews.open')}</PButton></div> : null}
          </article>
          <section className="pp-card">
            <h2 className="pp-h2 flex items-center gap-2"><MessageCircle size={18} aria-hidden />{t('pNews.replyTitle')}</h2>
            <p className="pp-m my-1 mb-3.5">{t('pNews.replyText')}</p>
            <WhatsAppLink className="pp-b p full">{t('help.whatsappShort')}</WhatsAppLink>
          </section>
        </div>
      )}
    </DashPage>
  )
}
