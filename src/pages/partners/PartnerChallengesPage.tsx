// Challenges: what is running now, and everything the partner has won.
import { Lock, Trophy } from 'lucide-react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate } from 'react-router-dom'
import { getPartnerChallenges, getPartnerWon, markChallengeSeen } from '../../api/partnerDash'
import { ChallengeCard, RewardIcon, WinDialog } from '../../components/partners/challengeParts'
import { Panel, Stat } from '../../components/partners/dashParts'
import { DashPage } from '../../components/partners/DashShell'
import { usePartner } from '../../components/partners/partnerContext'
import { Empty, PButton, PLink, Skeleton, Tag } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { PARTNERS_APP_PATH } from '../../config/routes'
import { ApiError } from '../../lib/api'
import type { ChallengeWin, ChallengesPayload } from '../../types/partnerDash'
import { challengeName, dayLabel, egp, num, rewardText, challengePath } from '../../utils/partnerDash'

const LIMIT = 10

export function PartnerChallengesPage() {
  const { t } = useTranslation('hub')
  const { shell } = usePartner()
  const { data, failed, error, reload, setData } = useLoad(getPartnerChallenges)
  const wonRef = useRef<HTMLDivElement>(null)
  const [wonKey, setWonKey] = useState(0)
  if (!shell.tabs.challenges || shell.suspended) return <Navigate to={PARTNERS_APP_PATH} replace />

  const closed = error instanceof ApiError && (error.code === 'TAB_HIDDEN' || error.code === 'NOT_PARTNER')
  const closeWin = (scroll: boolean) => {
    setData((d: ChallengesPayload | null) => (d ? { ...d, win: null } : d))
    setWonKey((n) => n + 1)
    void markChallengeSeen().catch(() => undefined)
    if (scroll) window.setTimeout(() => wonRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
  }

  return (
    <DashPage title={t('dash.challenges')} sub={t('pChal.sub')}>
      {closed ? (
        <Empty icon={Lock} title={t('pChal.hiddenTitle')} text={t('pChal.hiddenText')}>
          <PLink kind="l" to={PARTNERS_APP_PATH}>{t('pNews.toHome')}</PLink>
        </Empty>
      ) : failed && !data ? (
        <div role="alert" className="pp-alert flex flex-wrap items-center justify-between gap-3">{t('loadFailed')}<PButton kind="w" size="sm" onClick={reload}>{t('retry')}</PButton></div>
      ) : !data ? (
        <><Skeleton className="h-40" /><Skeleton className="h-40" /></>
      ) : (
        <>
          <Active data={data} />
          <div ref={wonRef} className="scroll-mt-20"><Won key={wonKey} total={data.wonCount} /></div>
          {data.win ? <WinDialog win={data.win} onClose={() => closeWin(false)} onSee={() => closeWin(true)} /> : null}
        </>
      )}
    </DashPage>
  )
}

function Active({ data }: { data: ChallengesPayload }) {
  const { t } = useTranslation('hub')
  if (data.active.length === 0) return <Empty icon={Trophy} title={t('pChal.emptyTitle')} text={t('pChal.emptyText')} />
  return <div className="grid gap-3 lg:grid-cols-2 lg:gap-4">{data.active.map((c) => <ChallengeCard key={c._id} c={c} />)}</div>
}

function Won({ total }: { total: number }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const { data, failed, reload } = useLoad(() => getPartnerWon(page, LIMIT), [page])
  const pages = Math.max(1, Math.ceil((data?.totals.count ?? total) / LIMIT))
  const open = (w: ChallengeWin) => void navigate(challengePath(w.challenge._id))
  return (
    <Panel flat title={t('pChal.wonTitle')} side={<span className="pp-m pp-s">{t('pChal.wonSub')}</span>}>
      {failed && !data ? (
        <div role="alert" className="pp-alert m-4 flex flex-wrap items-center justify-between gap-3">{t('loadFailed')}<PButton kind="w" size="sm" onClick={reload}>{t('retry')}</PButton></div>
      ) : !data ? (
        <div className="px-4 pb-4"><Skeleton className="h-24" /></div>
      ) : data.rows.length === 0 ? (
        <p className="pp-m px-5 py-10 text-center">{t('pChal.wonEmpty')}</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2.5 px-4 pb-3 lg:grid-cols-4 lg:gap-3 lg:px-5">
            <Stat label={t('pChal.total.count')} value={num(data.totals.count)} />
            <Stat label={t('pChal.total.cashPaid')} value={egp(t, data.totals.cashPaid)} note={data.totals.cashPending ? `${t('pChal.total.cashPending')}: ${egp(t, data.totals.cashPending)}` : undefined} />
            <Stat label={t('pChal.total.points')} value={num(data.totals.points)} />
            <Stat label={t('pChal.total.boosts')} value={num(data.totals.boosts)} />
          </div>
          <ul className="pp-lines px-4 lg:px-5">
            {data.rows.map((w) => (
              <li key={w._id}>
                <button type="button" className="flex w-full items-center gap-3 py-3 text-start" onClick={() => open(w)}>
                  <span className="pp-ic"><RewardIcon type={w.rewardType} size={20} /></span>
                  <span className="min-w-0 flex-1">
                    <b className="block truncate font-semibold">{challengeName(w.challenge, lang)}</b>
                    <span className="pp-m pp-s">{[dayLabel(w.at, lang), t('pChal.wonRow', { period: t(`pChal.period.${w.challenge.period}`), level: w.level, total: w.levelCount })].join(' · ')}</span>
                  </span>
                  <span className="flex flex-none flex-col items-end gap-0.5">
                    <b className="text-[var(--pp-ok)]"><bdi>{rewardText(t, w.rewardType, w.value)}</bdi></b>
                    <Tag tone={w.status === 'confirmed' ? 'ok' : 'wa'}>{t(`pChal.${w.status}`)}</Tag>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {pages > 1 ? (
            <div className="flex items-center justify-between gap-3 border-t border-[var(--pp-line)] px-4 py-3 lg:px-5">
              <PButton kind="l" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('pMoney.prev')}</PButton>
              <span className="pp-m pp-s">{t('pMoney.pageOf', { page, pages })}</span>
              <PButton kind="l" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>{t('pMoney.next')}</PButton>
            </div>
          ) : null}
        </>
      )}
      <div className="h-1.5" />
    </Panel>
  )
}
