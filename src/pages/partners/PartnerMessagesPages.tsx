// The team's messages: the inbox, and one message on its own page.
import { MessageCircle, Pin } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import mark from '../../assets/oxxila-logo-mark.svg'
import { getPartnerNotice } from '../../api/partnerDash'
import { getPartnerShell, getTeamMessages } from '../../api/partnerHub'
import { DashPage } from '../../components/partners/DashShell'
import { usePartner } from '../../components/partners/partnerContext'
import { Empty, PButton, PLink, Skeleton, WhatsAppLink } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { PARTNERS_APP_PATH, PARTNERS_MESSAGES_PATH, PARTNERS_NOTIFICATIONS_PATH } from '../../config/routes'
import { cn } from '../../lib/cn'
import type { TeamMessage } from '../../types/partnerHub'
import { dayLabel, timeOfDay } from '../../utils/partnerDash'

/** Only pages on this site (older messages may open a store page); anything else is dropped. */
const safeTo = (to?: string) => (to && /^\/(?!\/)/.test(to) ? to : null)

export function PartnerMessagesPage() {
  const { t, i18n } = useTranslation('hub')
  const { shell } = usePartner()
  const [rows, setRows] = useState<TeamMessage[] | null>(null)
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)

  const load = useCallback((n: number) => {
    setBusy(true)
    getTeamMessages(n)
      .then((r) => {
        const d = r.data
        if (!d) return
        setFailed(false)
        setRows((old) => (n === 1 ? d.rows : [...(old ?? []), ...d.rows]))
        setPage(d.page)
        setPages(d.pages)
      })
      .catch(() => setFailed(true))
      .finally(() => setBusy(false))
  }, [])
  useEffect(() => load(1), [load])

  const sorted = rows ? [...rows].sort((a, b) => Number(Boolean(b.important)) - Number(Boolean(a.important))) : null
  const unread = shell.unreadMessages ?? 0
  return (
    <DashPage title={t('pMsg.title')} sub={unread ? t('pNews.newCount', { count: unread }) : t('pMsg.sub')}>
      {failed ? <p role="alert" className="pp-alert">{t('loadFailed')}</p> : null}
      {!rows && !failed ? <Skeleton className="h-40" /> : null}
      {rows?.length === 0 ? (
        <Empty art="bell" title={t('pMsg.emptyTitle')} text={t('pMsg.emptyText')}><PLink kind="l" to={PARTNERS_APP_PATH}>{t('pNews.toHome')}</PLink></Empty>
      ) : null}
      {sorted?.length ? (
        <section className="pp-card flat">
          <div className="pp-lines">
            {sorted.map((m) => (
              <Link key={m._id} to={`${PARTNERS_MESSAGES_PATH}/${m._id}`} className={cn('pp-plain flex items-start gap-3 px-[18px] py-3 no-underline', !m.readAt && 'bg-[var(--pp-tint)]')}>
                <span className="pp-ti">{m.important ? <Pin size={18} strokeWidth={1.8} aria-hidden /> : <MessageCircle size={18} strokeWidth={1.8} aria-hidden />}</span>
                <span className="min-w-0 flex-1">
                  <b className={cn('block', m.readAt ? 'font-medium' : 'font-semibold')}>{m.title}</b>
                  <span className="pp-m pp-s block truncate">{m.body.replace(/\s+/g, ' ')}</span>
                </span>
                <span className="flex flex-none flex-col items-end gap-2">
                  <time dateTime={m.createdAt} className="pp-m text-xs whitespace-nowrap">{dayLabel(m.createdAt, i18n.language)}</time>
                  {m.readAt ? null : <span className="pp-tag ok text-xs font-semibold">{t('pMsg.fresh')}</span>}
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
      {page < pages ? <PButton kind="l" disabled={busy} onClick={() => load(page + 1)}>{t('pMsg.more')}</PButton> : null}
    </DashPage>
  )
}

/** One message from the team. Opening it marks it read. */
export function PartnerTeamMessagePage() {
  const { t, i18n } = useTranslation('hub')
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { update } = usePartner()
  const { data, failed } = useLoad(() => getPartnerNotice(id), [id])

  // The server marked it read while loading it: bring the badges and the home banner up to date.
  useEffect(() => {
    if (!data) return
    getPartnerShell()
      .then((r) => r.data && update({ unread: r.data.unread, unreadMessages: r.data.unreadMessages, importantMessage: r.data.importantMessage }))
      .catch(() => {})
  }, [data, update])

  if (failed || (data && data.type !== 'message')) return <Navigate to={failed ? PARTNERS_MESSAGES_PATH : PARTNERS_NOTIFICATIONS_PATH} replace />
  const msg = data ? { ...data.params, createdAt: data.createdAt, button: data.params?.button ?? (data.params?.link ? { label: t('pNews.open'), to: data.params.link } : null) } : null
  const to = safeTo(msg?.button?.to)
  return (
    <DashPage title={t('pMsg.one')} sub={t('pMsg.title')} back={PARTNERS_MESSAGES_PATH} crumb={t('pMsg.title')}>
      {!msg ? <Skeleton className="h-64" /> : (
        <div className="grid items-start grid-cols-1 gap-3 lg:grid-cols-[1fr_300px] lg:gap-4">
          <article className="pp-card !p-[18px] lg:!p-[26px]">
            <div className="mb-4 flex items-center gap-3">
              <span className="pp-av !bg-[var(--pp-soft)]"><img src={mark} alt="" className="size-[22px] object-contain" /></span>
              <div>
                <b className="font-semibold">{t('pNews.fromTeam')}</b>
                <div className="pp-m pp-s">{dayLabel(msg.createdAt, i18n.language)} · {timeOfDay(msg.createdAt, i18n.language)}</div>
              </div>
              {msg.important ? <span className="pp-tag wa ms-auto inline-flex items-center gap-1"><Pin size={13} aria-hidden />{t('pMsg.important')}</span> : null}
            </div>
            <h2 className="mb-2 text-lg font-semibold">{msg.title}</h2>
            <p className="max-w-[600px] text-[15.5px] leading-[1.85] whitespace-pre-line [overflow-wrap:anywhere]">{msg.body}</p>
            {to && msg.button ? <div className="mt-5"><PButton onClick={() => navigate(to)}>{msg.button.label}</PButton></div> : null}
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
