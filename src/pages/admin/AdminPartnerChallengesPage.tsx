// src/pages/admin/AdminPartnerChallengesPage.tsx — the live ranking of a challenge's current round.
import { Settings2, Trophy } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getChallengeRanking } from '../../api/partnerAdmin'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { PeriodPill, RewardsFacts, StatsGrid, TimeLeft } from '../../components/admin/partners/challenges/shared'
import { useChLabels, useRoundLabel } from '../../components/admin/partners/challenges/labels'
import { Podium, RankTable } from '../../components/admin/partners/challenges/RankTable'
import { ErrorBlock, LoadingBlock, SectionCard, Segmented } from '../../components/admin/partners/hub/kit'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { adminButtonClasses } from '../../components/admin/ui/adminButtonStyles'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { ADMIN_PARTNER_CHALLENGE_MANAGE_PATH } from '../../config/routes'
import { cn } from '../../lib/cn'
import type { ChPeriod } from '../../types/partnerAdmin'

type Filter = 'joined' | 'reached' | 'close' | 'notStarted'

export function AdminPartnerChallengesPage() {
  const { t, name, levelsText } = useChLabels()
  const roundLabel = useRoundLabel()
  const [period, setPeriod] = useState<ChPeriod>('day')
  const [challenge, setChallenge] = useState<string>('')
  const [filter, setFilter] = useState<Filter>('joined')
  const { data, error, loading, reload } = useApi(
    (signal) => getChallengeRanking({ period, challenge: challenge || undefined }, { signal }),
    [period, challenge],
  )

  // The board follows orders as they come in.
  useEffect(() => {
    const id = window.setInterval(reload, 60000)
    return () => window.clearInterval(id)
  }, [reload])

  const sel = data?.selected ?? null
  // Nobody has started yet: show the people who can, rather than an empty table.
  useEffect(() => {
    if (data && data.stats.joined === 0 && data.stats.notStarted > 0) setFilter('notStarted')
  }, [data?.selected?._id, data?.stats.joined]) // eslint-disable-line react-hooks/exhaustive-deps

  const rows = useMemo(() => {
    const all = data?.rows ?? []
    if (filter === 'joined') return all.filter((r) => r.status !== 'notStarted')
    return all.filter((r) => r.status === filter)
  }, [data, filter])

  function pickPeriod(p: ChPeriod) {
    setPeriod(p)
    setChallenge('')
    setFilter('joined')
  }

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        title={t('ch.ranking.title')}
        subtitle={t('ch.ranking.subtitle')}
        actions={
          <Link to={ADMIN_PARTNER_CHALLENGE_MANAGE_PATH} className={adminButtonClasses({ variant: 'secondary' })}>
            <Settings2 size={15} aria-hidden />
            {t('ch.manage.title')}
          </Link>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <Segmented<ChPeriod>
          value={period}
          onChange={pickPeriod}
          label={t('ch.pickPeriod')}
          options={(['day', 'week', 'month', 'range'] as const).map((p) => ({ value: p, label: t(`ch.periodPlural.${p}`) }))}
        />
        {data && data.challenges.length > 0 && (
          <div role="radiogroup" aria-label={t('ch.pickChallenge')} className="flex flex-wrap gap-2">
            {data.challenges.map((c) => {
              const on = sel?._id === c._id
              return (
                <button
                  key={c._id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setChallenge(c._id)}
                  className={cn(
                    'rounded-full border px-3.5 py-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40',
                    on ? 'border-accent/60 bg-accent/10 font-medium text-accent' : 'border-primary-text/10 text-primary-text/70 hover:border-primary-text/25',
                  )}
                >
                  {name(c)}
                  {!c.isActive && <span className="ms-1.5 text-xs text-primary-text/40">{t('ch.status.paused')}</span>}
                </button>
              )
            })}
          </div>
        )}
      </div>

      {!data && loading && <LoadingBlock />}
      {!data && error && <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>}

      {data && !sel && (
        <SectionCard>
          <EmptyState
            bare
            icon={<Trophy size={22} aria-hidden />}
            title={t('ch.ranking.none', { period: t(`ch.periodPlural.${period}`) })}
            description={t('ch.ranking.noneHelp')}
            action={<Link to={ADMIN_PARTNER_CHALLENGE_MANAGE_PATH} className={adminButtonClasses()}>{t('ch.manage.title')}</Link>}
          />
        </SectionCard>
      )}

      {data && sel && data.round && (
        <>
          <SectionCard
            title={
              <span className="flex flex-wrap items-center gap-2">
                {name(sel)}
                <PeriodPill period={sel.period} />
              </span>
            }
            subtitle={
              <>
                {levelsText(sel).join(' · ')}
                <span className="mx-1.5 text-primary-text/30">|</span>
                {roundLabel(sel.period, data.round.start, data.round.end)}
                <span className="mx-1.5 text-primary-text/30">|</span>
                <TimeLeft round={data.round} />
              </>
            }
          >
            <StatsGrid stats={data.stats} filter={filter} onFilter={setFilter} />
          </SectionCard>

          <div className="grid items-start gap-5 xl:grid-cols-[1fr_320px]">
            <SectionCard title={t('ch.ranking.table', { name: name(sel) })} subtitle={t(`ch.filterHint.${filter}`, { count: rows.length })}>
              {rows.length === 0 ? (
                <EmptyState bare compact title={t('ch.ranking.emptyFilter')} />
              ) : (
                <RankTable rows={rows} metric={sel.metric} levels={sel.levels.length} />
              )}
            </SectionCard>
            <div className="flex flex-col gap-5">
              {data.top3.length > 0 && (
                <SectionCard title={t('ch.top3')}>
                  <Podium rows={data.top3} metric={sel.metric} />
                </SectionCard>
              )}
              <SectionCard title={t('ch.rewards.title')} subtitle={t('ch.rewards.help')}>
                <RewardsFacts rewards={data.rewards} className="sm:grid-cols-2 xl:grid-cols-2" />
              </SectionCard>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
