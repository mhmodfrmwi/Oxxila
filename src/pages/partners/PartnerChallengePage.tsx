// One challenge: the goal, how far the partner is, every level, the rules and past wins.
import { Check, ChevronRight, Lock, Send } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Navigate, useParams } from 'react-router-dom'
import { getPartnerChallenge } from '../../api/partnerDash'
import { RewardIcon, StateTag, TimeLine } from '../../components/partners/challengeParts'
import { Panel } from '../../components/partners/dashParts'
import { DashPage } from '../../components/partners/DashShell'
import { usePartner } from '../../components/partners/partnerContext'
import { Banner, Empty, Meter, PButton, PLink, Skeleton, Tag } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { PARTNERS_APP_PATH, PARTNERS_CHALLENGES_PATH } from '../../config/routes'
import { usePartnerShare } from '../../hooks/usePartnerShare'
import { cn } from '../../lib/cn'
import type { ChallengeDetail, ChallengeRanking, RankRow } from '../../types/partnerDash'
import { challengeName, challengeUnit, dayLabel, isArabic, rewardText } from '../../utils/partnerDash'

export function PartnerChallengePage() {
  const { t, i18n } = useTranslation('hub')
  const { shell } = usePartner()
  const { id = '' } = useParams()
  const { data, failed, error, reload } = useLoad(() => getPartnerChallenge(id), [id])
  if (!shell.tabs.challenges || shell.suspended) return <Navigate to={PARTNERS_APP_PATH} replace />
  const status = (error as { statusCode?: number } | null)?.statusCode
  const gone = failed && !data && status !== undefined && status >= 400 && status < 500
  return (
    <DashPage title={data ? challengeName(data, i18n.language) : t('dash.challenges')} back={PARTNERS_CHALLENGES_PATH}>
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
  const { share } = usePartnerShare(shell.code, shell.discount)
  const desc = isArabic(lang) ? c.descAr : c.descEn
  const done = c.state === 'done'
  const rules = c.rules.map((r) => (isArabic(lang) ? r.ar : r.en)).filter(Boolean)
  return (
    <>
      {!c.open ? <Banner tone="wa" icon={Lock} title={t('pChal.closed')} /> : null}
      <div className="grid gap-3 lg:grid-cols-[1.6fr_1fr] lg:gap-4">
        <section className="pp-card">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="pp-m pp-s flex flex-wrap items-center gap-x-3">
                <span>{t(`pChal.period.${c.period}`)}</span>
                {c.open ? <TimeLine c={c} /> : null}
                {c.exclusive ? <span>{t('pChal.exclusive')}</span> : null}
              </div>
              {desc ? <p className="mt-2 max-w-[560px]">{desc}</p> : null}
            </div>
            <StateTag state={c.state} />
          </div>
          <div className="mt-5">
            <div className="pp-m pp-s">{t('pChal.mine')}</div>
            <div className="mb-2 flex flex-wrap items-baseline gap-x-3">
              <span className="pp-num" dir="ltr">{done ? c.progress : `${c.progress} / ${c.goal}`}</span>
              <span className="pp-m">{done ? t('pChal.state.done') : t('pChal.missing', { what: challengeUnit(t, c.metric, c.missing) })}</span>
            </div>
            <Meter tall percent={done ? 100 : c.percent} label={t('pChal.mine')} />
            {c.delivered > 0 ? <p className="pp-m pp-s mt-2.5">{t('pChal.deliveredOf', { n: c.delivered })}</p> : null}
          </div>
          {c.open && shell.code ? (
            <div className="mt-5"><PButton kind="l" icon={Send} onClick={() => void share()}>{t('pChal.share')}</PButton></div>
          ) : null}
        </section>
        <Panel title={t('pChal.howTitle')}>
          <ul className="flex flex-col gap-2">
            {[1, 2, 3].map((n) => <li key={n} className="flex items-start gap-2.5"><Check size={16} strokeWidth={2.4} aria-hidden className="pp-okc mt-1 flex-none" />{t(`pChal.how${n}`)}</li>)}
          </ul>
        </Panel>
      </div>
      <div className="grid gap-3 lg:grid-cols-2 lg:gap-4">
        <Panel title={t('pChal.ladder')}>
          <ol className="pp-lines">
            {c.levels.map((l, i) => (
              <li key={l.target} className={cn('pp-step', l.reached && 'done')}>
                <span className="pp-step-n">{l.reached ? <Check size={17} strokeWidth={2.4} aria-hidden /> : i + 1}</span>
                <span className="min-w-0 flex-1">
                  <b className="block font-semibold">{challengeUnit(t, c.metric, l.target)}</b>
                  {c.levels.length > 1 ? <span className="pp-m pp-s block">{t('pChal.level', { n: i + 1 })}</span> : null}
                  {l.award ? <span className="pp-m pp-s">{l.award === 'pending' ? t('pChal.reachedPending') : t('pChal.reachedConfirmed')}</span> : null}
                </span>
                <b className="flex flex-none items-center gap-1.5 text-[var(--pp-ok)]"><RewardIcon type={l.rewardType} size={16} /><bdi>{rewardText(t, l.rewardType, l.value)}</bdi></b>
              </li>
            ))}
          </ol>
        </Panel>
        <div className="flex flex-col gap-3 lg:gap-4">
          {rules.length ? (
            <Panel title={t('pChal.rules')}>
              <ul className="flex flex-col gap-2">{rules.map((r) => <li key={r} className="flex items-start gap-2.5"><ChevronRight size={16} aria-hidden className="mt-1 flex-none text-[var(--pp-brand)] rtl:-scale-x-100" />{r}</li>)}</ul>
            </Panel>
          ) : null}
          {c.ranking ? <RankingCard r={c.ranking} metric={c.metric} /> : null}
          <Panel title={t('pChal.past')}>
            {c.history.length === 0 ? <p className="pp-m">{t('pChal.pastEmpty')}</p> : (
              <ul className="pp-lines">
                {c.history.map((h) => (
                  <li key={h._id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                    <span className="min-w-0 flex-1">
                      <b className="block font-semibold"><bdi>{rewardText(t, h.rewardType, h.value)}</bdi></b>
                      <span className="pp-m pp-s">{dayLabel(h.periodStart, lang)}{h.periodEnd && h.periodEnd !== h.periodStart ? ` → ${dayLabel(h.periodEnd, lang)}` : ''}</span>
                    </span>
                    <Tag tone={h.status === 'confirmed' ? 'ok' : 'wa'}>{t(`pChal.${h.status}`)}</Tag>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </>
  )
}

function RankingCard({ r, metric }: { r: ChallengeRanking; metric: string }) {
  const { t } = useTranslation('hub')
  const row = (x: RankRow) => (
    <li key={`${x.rank}-${x.name}`} className={cn('flex items-center gap-3 py-2.5', x.me && '-mx-2 rounded-xl bg-[var(--pp-soft)] px-2')}>
      <span className="pp-step-n !size-8">{x.rank}</span>
      <span className="min-w-0 flex-1 truncate font-semibold">{x.me ? t('pChal.rankYou') : x.name}</span>
      <b dir="ltr">{challengeUnit(t, metric, x.value)}</b>
    </li>
  )
  return (
    <Panel title={t('pChal.rankTitle')} side={<span className="pp-m pp-s">{t('pChal.rankSub', { total: r.total })}</span>}>
      <p className="mb-2 font-semibold">{r.me ? t('pChal.rankMe', { rank: r.me.rank, total: r.total }) : t('pChal.rankNone')}</p>
      <ol className="pp-lines">{r.top.map(row)}</ol>
      {r.mine ? <><div className="pp-m py-1 text-center" aria-hidden>…</div><ol>{row(r.mine)}</ol></> : null}
    </Panel>
  )
}
