// Challenges: what is running now, and everything the partner has won.
import { Banknote, ChevronLeft, Coins, Lock, Share2, ShoppingBag, Trophy, Zap } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { getPartnerChallenges, getPartnerWon, markChallengeSeen } from '../../api/partnerDash'
import { ChallengeCard, Progress, RewardIcon, WinDialog } from '../../components/partners/challengeParts'
import { METRIC_ICON, periodTone } from '../../components/partners/challengeLook'
import { Panel, Stat } from '../../components/partners/dashParts'
import { DashPage } from '../../components/partners/DashShell'
import { usePartner } from '../../components/partners/partnerContext'
import { Empty, PButton, PLink, Skeleton, Tag } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { PARTNERS_APP_PATH } from '../../config/routes'
import { usePartnerShare } from '../../hooks/usePartnerShare'
import { ApiError } from '../../lib/api'
import type { ChallengeWin, ChallengesPayload } from '../../types/partnerDash'
import { challengeName, challengeUnit, dayLabel, egp, num, rewardText, challengePath } from '../../utils/partnerDash'

const LIMIT = 10
const PERIODS = ['day', 'week', 'month', 'range']

export function PartnerChallengesPage() {
  const { t } = useTranslation('hub')
  const { shell } = usePartner()
  const { data, failed, error, reload, setData } = useLoad(getPartnerChallenges)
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
          <div className="pp-tabs" role="group" aria-label={t('dash.challenges')}>
            <button type="button" aria-pressed={tab === 'now'} onClick={() => go('now')}>{t('pChal.tabNow')} <span>{data.active.length}</span></button>
            <button type="button" aria-pressed={tab === 'won'} onClick={() => go('won')}>{t('pChal.tabWon')} <span>{data.wonCount}</span></button>
          </div>
          {tab === 'now' ? <Active data={data} /> : <Won key={wonKey} total={data.wonCount} />}
          {data.win ? <WinDialog win={data.win} onClose={() => closeWin(false)} onSee={() => closeWin(true)} /> : null}
        </>
      )}
    </DashPage>
  )
}

function Active({ data }: { data: ChallengesPayload }) {
  const { t } = useTranslation('hub')
  if (data.active.length === 0) return <Empty art="month" title={t('pChal.emptyTitle')} text={t('pChal.emptyText')} />
  const list = [...data.active].sort((a, b) => PERIODS.indexOf(a.period) - PERIODS.indexOf(b.period))
  // With an odd number the last card takes the whole row, so no half row stays empty.
  const alone = (i: number) => list.length % 2 === 1 && i === list.length - 1
  return (
    <div className="pp-side">
      <div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:gap-4">
          {list.map((c, i) => <div key={c._id} className={alone(i) ? 'md:col-span-2' : undefined}><ChallengeCard c={c} wide={alone(i)} /></div>)}
        </div>
      </div>
      <aside>
        {list.length > 1 ? <Nearest list={list} /> : null}
        <HowToWin />
      </aside>
    </div>
  )
}

/** The reward the partner is closest to. */
function Nearest({ list }: { list: ChallengesPayload['active'] }) {
  const { t, i18n } = useTranslation('hub')
  const c = list.filter((x) => x.state === 'running' || x.state === 'close').sort((a, b) => b.percent - a.percent)[0]
  if (!c || !c.progress) return null
  const step = c.levels.find((l) => !l.reached) ?? c.levels[c.levels.length - 1]
  const Icon = METRIC_ICON[c.metric] ?? METRIC_ICON.orders
  return (
    <Link to={challengePath(c._id)} className={`pp-hd pp-plain block no-underline ${periodTone(c.period)}`}>
      <span className="flex items-center justify-between text-[13px] font-semibold text-[var(--t)]">{t('pChal.nearest')}<ChevronLeft size={16} aria-hidden className="ltr:-scale-x-100" /></span>
      <b className="mt-1 block text-[24px] leading-tight font-semibold"><bdi>{rewardText(t, step.rewardType, step.value)}</bdi></b>
      <span className="mt-1.5 flex items-center gap-1.5 text-[var(--pp-body)]"><Icon size={15} strokeWidth={1.8} aria-hidden />{t('pChal.missing', { what: challengeUnit(t, c.metric, c.missing) })}</span>
      <span className="pp-s text-[var(--pp-body)]">{challengeName(c, i18n.language)}</span>
      <span className="mt-3 block"><Progress c={c} label={challengeName(c, i18n.language)} /></span>
    </Link>
  )
}

function HowToWin() {
  const { t } = useTranslation('hub')
  const { shell } = usePartner()
  const { share } = usePartnerShare(shell.code, shell.discount)
  const steps = [[Share2, 't-v'], [ShoppingBag, 't-wa'], [Banknote, 't-ok']] as const
  return (
    <Panel title={t('pChal.winHow')}>
      <ol className="flex flex-col gap-3">
        {steps.map(([Icon, tone], i) => <li key={tone} className={`${tone} flex items-center gap-3`}><span className="pp-ti"><Icon size={18} strokeWidth={1.8} aria-hidden /></span><span>{t(`pChal.winStep${i + 1}`)}</span></li>)}
      </ol>
      <PButton className="mt-4 w-full" icon={Share2} onClick={() => void share()}>{t('pChal.share')}</PButton>
    </Panel>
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
          <div className="grid grid-cols-2 gap-2.5 px-4 pb-3 lg:grid-cols-4 lg:gap-3 lg:px-5">
            <Stat icon={Trophy} tone="t-v" label={t('pChal.total.count')} value={num(data.totals.count)} />
            <Stat icon={Banknote} tone="t-ok" label={t('pChal.total.cashPaid')} value={egp(t, data.totals.cashPaid)} note={data.totals.cashPending ? `${t('pChal.total.cashPending')}: ${egp(t, data.totals.cashPending)}` : undefined} />
            <Stat icon={Coins} tone="t-wa" label={t('pChal.total.points')} value={num(data.totals.points)} />
            <Stat icon={Zap} tone="t-v" label={t('pChal.total.boosts')} value={num(data.totals.boosts)} />
          </div>
          <ul className="pp-lines px-4 lg:px-5">
            {data.rows.map((w) => (
              <li key={w._id}>
                <button type="button" className="flex w-full items-center gap-3 py-3 text-start" onClick={() => open(w)}>
                  <span className={`pp-ti ${periodTone(w.challenge.period)}`}><RewardIcon type={w.rewardType} size={19} /></span>
                  <span className="min-w-0 flex-1">
                    <b className="block truncate font-semibold">{challengeName(w.challenge, lang)}</b>
                    <span className="pp-m pp-s">{[dayLabel(w.at, lang), w.levelCount > 1 ? t('pChal.wonRow', { period: t(`pChal.period.${w.challenge.period}`), level: w.level + 1, total: w.levelCount }) : t(`pChal.period.${w.challenge.period}`)].join(' · ')}</span>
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
