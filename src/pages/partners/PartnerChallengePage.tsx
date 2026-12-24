// One challenge: the goal, how far the partner is, every level, the rules and past wins.
import { Check, ChevronRight, Lock, Share2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Navigate, useParams } from 'react-router-dom'
import { getPartnerChallenge } from '../../api/partnerDash'
import { METRIC_ICON } from '../../components/partners/challengeLook'
import { Progress, RewardIcon, StateTag, TimeLine } from '../../components/partners/challengeParts'
import { Panel } from '../../components/partners/dashParts'
import { DashPage } from '../../components/partners/DashShell'
import { Hint } from '../../components/partners/help/Hint'
import { usePartner } from '../../components/partners/partnerContext'
import { Banner, Empty, PButton, PLink, Skeleton, Tag } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { PARTNERS_APP_PATH, PARTNERS_CHALLENGES_PATH } from '../../config/routes'
import { usePartnerShare } from '../../hooks/usePartnerShare'
import { cn } from '../../lib/cn'
import type { ChallengeDetail, ChallengeRanking, RankRow } from '../../types/partnerDash'
import { challengeName, challengeUnit, dayLabel, isArabic, lastDayLabel, num, rewardText } from '../../utils/partnerDash'

export function PartnerChallengePage() {
  const { t, i18n } = useTranslation('hub')
  const { shell } = usePartner()
  const { id = '' } = useParams()
  const { data, failed, error, reload } = useLoad(() => getPartnerChallenge(id), [id])
  if (!shell.tabs.challenges || shell.suspended) return <Navigate to={PARTNERS_APP_PATH} replace />
  const status = (error as { statusCode?: number } | null)?.statusCode
  const gone = failed && !data && status !== undefined && status >= 400 && status < 500
  return (
    <DashPage how="challenges" title={data ? challengeName(data, i18n.language) : t('dash.challenges')} back={PARTNERS_CHALLENGES_PATH}>
      {gone ? (
        <Empty icon={Lock} title={t('pChal.notFoundTitle')} text={t('pChal.notFoundText')}>
          <PLink kind="l" to={PARTNERS_CHALLENGES_PATH}>{t('pChal.all')}</PLink>
        </Empty>
      ) : failed && !data ? (
        <div role="alert" className="pp-alert flex flex-wrap items-center justify-between gap-3">{t('loadFailed')}<PButton kind="w" size="sm" onClick={reload}>{t('retry')}</PButton></div>
      ) : !data ? (
        <><Skeleton className="h-44" /><Skeleton className="h-52" /></>
      ) : (
        <Body c={data} />
      )}
    </DashPage>
  )
}

function Body({ c }: { c: ChallengeDetail }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const { shell } = usePartner()
  const { share } = usePartnerShare()
  const desc = isArabic(lang) ? c.descAr : c.descEn
  const done = c.state === 'done'
  const step = c.levels.find((l) => !l.reached) ?? c.levels[c.levels.length - 1]
  const rules = c.rules.map((r) => (isArabic(lang) ? r.ar : r.en)).filter(Boolean)
  const Icon = METRIC_ICON[c.metric] ?? METRIC_ICON.orders
  const line = c.levels.length > 1 && c.levels.length <= 5
  return (
    <>
      {!c.open ? <Banner tone="wa" icon={Lock} title={t('pChal.closed')} /> : c.spent && !done ? <Banner tone="wa" icon={Lock} title={t('pChal.spent')} /> : null}
      <section className="pp-hd grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-8 lg:p-6">
        <div className="min-w-0">
          <div className="flex items-start gap-3">
            <span className="pp-ti !bg-[var(--pp-card)]"><Icon size={19} strokeWidth={1.8} aria-hidden /></span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-3 text-[13px] font-semibold text-[var(--pp-link)]">
                <span>{t(`pChal.period.${c.period}`)}</span>
                {c.open ? <TimeLine c={c} /> : null}
                {c.exclusive ? <span>{t('pChal.exclusive')}</span> : null}
              </div>
              {desc ? <p className="mt-0.5 max-w-[560px] text-[var(--pp-body)]">{desc}</p> : null}
            </div>
            {c.state === 'running' ? null : <StateTag state={c.state} single={c.levels.length === 1} />}
          </div>
          <div className="mt-5 flex flex-wrap items-baseline gap-x-3">
            <span className="text-[32px] leading-tight font-semibold" dir="ltr">{done ? num(c.progress) : `${num(c.progress)} / ${num(c.goal)}`}</span>
            <span className="text-[var(--pp-body)]">{done ? t(c.levels.length === 1 ? 'pChal.doneOne' : 'pChal.state.done') : t('pChal.missing', { what: challengeUnit(t, c.metric, c.missing) })}</span>
          </div>
          <div className="mt-2.5"><Progress c={c} label={t('pChal.mine')} /></div>
          {c.delivered > 0 ? <p className="pp-s mt-2 text-[var(--pp-body)]">{t('pChal.deliveredOf', { n: num(c.delivered) })}</p> : null}
        </div>
        <div className="rounded-[var(--pp-r2,14px)] bg-[var(--pp-tint)] p-4">
          <div className="ph-line pp-m pp-s">{t('pChal.reward')}<Hint topic="challenges" step="reward" about={t('pChal.reward')} /></div>
          <div className="text-[26px] leading-[1.3] font-semibold text-[var(--pp-plum)]"><bdi>{rewardText(t, step.rewardType, step.value)}</bdi></div>
          <div className="pp-m pp-s">{t('pChal.onTop')}</div>
          <dl className="mt-3 flex flex-wrap gap-x-5 text-[13px]">
            <div><dt className="pp-m inline">{t('pChal.goal')}: </dt><dd className="inline font-semibold">{challengeUnit(t, c.metric, c.goal)}</dd></div>
            {c.endsAt ? <div><dt className="pp-m inline">{t('pChal.endsOn')}: </dt><dd className="inline font-semibold">{lastDayLabel(c.endsAt, lang)}</dd></div> : null}
          </dl>
          {c.open && shell.code ? <PButton className="mt-3 w-full" icon={Share2} onClick={share}>{t('pChal.share')}</PButton> : null}
        </div>
      </section>
      <div className="pp-side">
        <div>
          <Panel title={t(c.levels.length === 1 ? 'pChal.goalAndReward' : 'pChal.ladder')}>
            <ol className={line ? 'pp-lad' : 'pp-lines'}>
              {c.levels.map((l, i) => (
                <li key={l.target} className={cn('pp-step', l.reached && 'done', !l.reached && i === c.levelsReached && 'now')}>
                  <span className="pp-step-n">{l.reached ? <Check size={17} strokeWidth={2.4} aria-hidden /> : c.levels.length === 1 ? <Icon size={16} aria-hidden /> : i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <b className="block font-semibold">{challengeUnit(t, c.metric, l.target)}</b>
                    {l.award ? <span className="pp-m pp-s block">{l.award === 'pending' ? t('pChal.reachedPending') : t('pChal.reachedConfirmed')}</span> : null}
                  </span>
                  <span className="pp-pill"><RewardIcon type={l.rewardType} size={15} /><bdi>{rewardText(t, l.rewardType, l.value)}</bdi></span>
                </li>
              ))}
            </ol>
          </Panel>
          {c.ranking ? <RankingCard r={c.ranking} metric={c.metric} /> : null}
          <Panel title={t('pChal.past')}>
            {c.history.length === 0 ? <p className="pp-m">{t('pChal.pastEmpty')}</p> : (
              <ul className="pp-lines">
                {c.history.map((h) => (
                  <li key={h._id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                    <span className="pp-ti"><RewardIcon type={h.rewardType} size={18} /></span>
                    <span className="min-w-0 flex-1">
                      <b className="block font-semibold"><bdi>{rewardText(t, h.rewardType, h.value)}</bdi></b>
                      <span className="pp-m pp-s">{[...new Set([dayLabel(h.periodStart, lang), ...(h.periodEnd ? [lastDayLabel(h.periodEnd, lang)] : [])])].join(' → ')}</span>
                    </span>
                    <Tag tone={h.status === 'confirmed' ? 'ok' : 'wa'}>{t(`pChal.${h.status}`)}</Tag>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
        <aside>
          {rules.length ? (
            <Panel title={t('pChal.rules')}>
              <ul className="flex flex-col gap-2">{rules.map((r) => <li key={r} className="flex items-start gap-2.5"><ChevronRight size={16} aria-hidden className="mt-1 flex-none text-[var(--pp-brand)] rtl:-scale-x-100" />{r}</li>)}</ul>
            </Panel>
          ) : null}
          <Panel title={t('pChal.howTitle')} hint={<Hint topic="challenges" step="count" about={t('pChal.howTitle')} />}>
            <ul className="flex flex-col gap-2">
              {[1, 2, 3].map((n) => <li key={n} className="flex items-start gap-2.5"><Check size={16} strokeWidth={2.4} aria-hidden className="pp-okc mt-1 flex-none" />{t(`pChal.how${n}`)}</li>)}
            </ul>
          </Panel>
        </aside>
      </div>
    </>
  )
}

function RankingCard({ r, metric }: { r: ChallengeRanking; metric: string }) {
  const { t } = useTranslation('hub')
  const row = (x: RankRow) => (
    <li key={`${x.rank}-${x.name}`} className={cn('flex items-center gap-3 py-2.5', x.me && '-mx-2 rounded-[var(--pp-r2,14px)] bg-[var(--pp-soft)] px-2')}>
      <span className="pp-step-n !size-8">{x.rank}</span>
      <span className="min-w-0 flex-1 truncate font-semibold">{x.me ? t('pChal.rankYou') : x.name}</span>
      <b><bdi>{challengeUnit(t, metric, x.value)}</bdi></b>
    </li>
  )
  return (
    <Panel hint={<Hint topic="challenges" step="rank" about={t('pChal.rankTitle')} />} title={t('pChal.rankTitle')} side={<span className="pp-m pp-s">{t('pChal.rankSub', { total: r.total })}</span>}>
      <p className="mb-2 font-semibold">{r.me ? t('pChal.rankMe', { rank: r.me.rank, total: r.total }) : t('pChal.rankNone')}</p>
      <ol className="pp-lines">{r.top.map(row)}</ol>
      {r.mine ? <><div className="pp-m py-1 text-center" aria-hidden>…</div><ol>{row(r.mine)}</ol></> : null}
    </Panel>
  )
}
