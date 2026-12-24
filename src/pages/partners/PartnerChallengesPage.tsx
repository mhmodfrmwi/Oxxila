// Challenges: what is running now, and everything the partner has won.
import { Lock, Share2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { getPartnerChallenges, getPartnerWon, markChallengeSeen } from '../../api/partnerDash'
import { ContestCard, PeriodGroup, RewardIcon, WinDialog } from '../../components/partners/challengeParts'
import { REWARD_TINT } from '../../components/partners/challengeLook'
import { Panel } from '../../components/partners/dashParts'
import { DashPage } from '../../components/partners/DashShell'
import { Hint } from '../../components/partners/help/Hint'
import { usePartner } from '../../components/partners/partnerContext'
import { Empty, PButton, PLink, Skeleton, Tag } from '../../components/partners/ui'
import '../../styles/partners-challenges.css'
import { useLoad } from '../../components/partners/useLoad'
import { PARTNERS_APP_PATH, PARTNERS_POINTS_PATH } from '../../config/routes'
import { usePartnerShare } from '../../hooks/usePartnerShare'
import { ApiError } from '../../lib/api'
import type { ChallengeWin, ChallengesPayload } from '../../types/partnerDash'
import { challengeName, dayLabel, egp, num, rewardText, challengePath } from '../../utils/partnerDash'

const LIMIT = 10
const PERIODS = ['day', 'week', 'month', 'range'] as const

export function PartnerChallengesPage() {
  const { t } = useTranslation('hub')
  const { shell } = usePartner()
  const { data, failed, error, reload, setData } = useLoad(getPartnerChallenges, [], 'challenges')
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'won' ? 'won' : 'now'
  const go = (next: 'now' | 'won') => setParams(next === 'won' ? { tab: 'won' } : {}, { replace: true })
  const [wonKey, setWonKey] = useState(0)
  if (!shell.tabs.challenges || shell.suspended) return <Navigate to={PARTNERS_APP_PATH} replace />

  const closed = error instanceof ApiError && (error.code === 'TAB_HIDDEN' || error.code === 'NOT_PARTNER')
  const closeWin = (see: boolean) => {
    setData((d: ChallengesPayload | null) => (d ? { ...d, win: null } : d))
    setWonKey((n) => n + 1)
    void markChallengeSeen().catch(() => undefined)
    if (see) go('won')
  }

  return (
    <DashPage title={t('dash.challenges')} how="challenges" sub={t('pChal.sub')}>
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
          <div><div data-pt="challenges-tabs" className="pp-seg2" role="group" aria-label={t('dash.challenges')}>
            <button type="button" aria-pressed={tab === 'now'} onClick={() => go('now')}>{t('pChal.tabNow')} <span>{data.active.length}</span></button>
            <button type="button" aria-pressed={tab === 'won'} onClick={() => go('won')}>{t('pChal.tabWon')} <span>{data.wonCount}</span></button>
          </div></div>
          {tab === 'now' ? <Active data={data} /> : <Won key={wonKey} total={data.wonCount} />}
          {data.win ? <WinDialog win={data.win} onClose={() => closeWin(false)} onSee={() => closeWin(true)} /> : null}
        </>
      )}
    </DashPage>
  )
}

function Active({ data }: { data: ChallengesPayload }) {
  const { t } = useTranslation('hub')
  const contest = data.contest ? <ContestCard contest={data.contest} /> : null
  if (data.active.length === 0) return <>{contest}<Empty art="month" title={t('pChal.emptyTitle')} text={t('pChal.emptyText')} /></>
  const first = PERIODS.find((p) => data.active.some((c) => c.period === p))
  return (
    <div className="flex flex-col gap-3 lg:gap-4">
      <Legend />
      {contest}
      <div data-pt="challenges-list" className="flex flex-col gap-3 lg:gap-4">
        {PERIODS.map((p) => {
          const list = data.active.filter((c) => c.period === p)
          return list.length ? <PeriodGroup key={p} period={p} list={list} hint={p === first} /> : null
        })}
      </div>
    </div>
  )
}

/** The three kinds of reward in one line, with the share button at its end. */
function Legend() {
  const { t } = useTranslation('hub')
  const { share } = usePartnerShare()
  const items = [['cash', 'pChal.legendCash'], ['points', 'pChal.legendPoints'], ['boost', 'pChal.legendBoost']] as const
  return (
    <div data-pt="challenges-rewards" className="pc-legend">
      {items.map(([type, key]) => <span key={type}><span className={`pc-ic ${type}`}><RewardIcon type={type} size={15} /></span>{t(key)}</span>)}
      <Hint topic="challenges" step="reward" about={t('pChal.reward')} />
      <span className="pc-share"><PButton kind="l" size="sm" icon={Share2} onClick={share}>{t('pChal.share')}</PButton></span>
    </div>
  )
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
          <div className="px-4 pb-3 lg:px-5">
            <div className="pp-kpis c4 !shadow-none">
              <div><div className="pp-m pp-s">{t('pChal.total.count')}</div><div className="pp-num">{num(data.totals.count)}</div></div>
              <div><div className="pp-m pp-s">{t('pChal.total.cashPaid')}</div><div className="pp-num">{egp(t, data.totals.cashPaid)}</div>{data.totals.cashPending ? <div className="pp-m pp-s">{`${t('pChal.total.cashPending')}: ${egp(t, data.totals.cashPending)}`}</div> : null}</div>
              <div><div className="pp-m pp-s">{t('pChal.total.points')}</div><div className="pp-num">{num(data.totals.points)}</div>{data.totals.points ? <Link to={PARTNERS_POINTS_PATH} className="pp-s font-semibold text-[var(--pp-link)] underline underline-offset-4">{t('pChal.pointsUse')}</Link> : null}</div>
              <div><div className="pp-m pp-s">{t('pChal.total.boosts')}</div><div className="pp-num">{num(data.totals.boosts)}</div></div>
            </div>
          </div>
          <ul className="pp-lines px-4 lg:px-5">
            {data.rows.map((w) => (
              <li key={w._id}>
                <button type="button" className="flex w-full items-center gap-3 py-3 text-start" onClick={() => open(w)}>
                  <span className={`pc-ic ${REWARD_TINT[w.rewardType]} !h-[38px] !w-[38px]`}><RewardIcon type={w.rewardType} size={19} /></span>
                  <span className="min-w-0 flex-1">
                    <b className="block truncate font-semibold">{challengeName(w.challenge, lang)}</b>
                    <span className="pp-m pp-s">{[dayLabel(w.at, lang), w.levelCount > 1 ? t('pChal.wonRow', { period: t(`pChal.period.${w.challenge.period}`), level: w.level + 1, total: w.levelCount }) : t(`pChal.period.${w.challenge.period}`)].join(' · ')}</span>
                  </span>
                  <span className="flex flex-none flex-col items-end gap-0.5">
                    <b className="font-semibold"><bdi>{rewardText(t, w.rewardType, w.value)}</bdi></b>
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
