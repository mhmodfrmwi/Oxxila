// src/pages/admin/AdminPartnerChallengesRoundsPage.tsx — finished rounds of every challenge.
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getChallengeList, getChallengeRounds } from '../../api/partnerAdmin'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { ExcelButton, PeriodPill } from '../../components/admin/partners/challenges/shared'
import { useChLabels, useRoundLabel } from '../../components/admin/partners/challenges/labels'
import { ErrorBlock, PartnerLink, SectionCard, Segmented } from '../../components/admin/partners/hub/kit'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { DataTable, type DataTableColumn } from '../../components/admin/ui/DataTable'
import { Select } from '../../components/admin/ui/Select'
import { adminChallengeRoundPath } from '../../config/routes'
import type { ChPastRound, ChPeriod } from '../../types/partnerAdmin'

type PeriodFilter = ChPeriod | 'all'

export function AdminPartnerChallengesRoundsPage() {
  const { t, name, unit, money, num } = useChLabels()
  const roundLabel = useRoundLabel()
  const navigate = useNavigate()
  const [period, setPeriod] = useState<PeriodFilter>('all')
  const [challenge, setChallenge] = useState('')
  const [page, setPage] = useState(1)
  const list = useApi((signal) => getChallengeList({ signal }), [])
  const { data, loading, error, reload } = useApi(
    (signal) => getChallengeRounds({ challenge: challenge || undefined, period: period === 'all' ? '' : period, page }, { signal }),
    [period, challenge, page],
  )

  const options = [
    { value: '', label: t('ch.rounds.allChallenges') },
    ...(list.data?.challenges ?? []).filter((c) => period === 'all' || c.period === period).map((c) => ({ value: c._id, label: name(c) })),
  ]

  const columns: DataTableColumn<ChPastRound>[] = [
    {
      id: 'round',
      header: t('ch.rounds.round'),
      cell: (r) => (
        <div className="flex min-w-0 flex-col gap-1">
          <span className="flex flex-wrap items-center gap-2 font-medium text-primary-text">
            {name(r.challenge)} <PeriodPill period={r.challenge.period} />
          </span>
          <span className="text-xs text-primary-text/55">{roundLabel(r.challenge.period, r.start, r.end)}</span>
        </div>
      ),
    },
    {
      id: 'joined',
      header: t('ch.stats.joined'),
      cell: (r) => <span className="tabular-nums">{num(r.stats.joined)}</span>,
    },
    {
      id: 'reached',
      header: t('ch.rounds.reachedOfJoined'),
      cell: (r) => (
        <span className="tabular-nums">
          {t('ch.rounds.xOfY', { x: num(r.stats.reached), y: num(r.stats.joined) })}
          {r.stats.joined > 0 && <span className="ms-1.5 text-xs text-primary-text/45">{Math.round((r.stats.reached / r.stats.joined) * 100)}%</span>}
        </span>
      ),
    },
    {
      id: 'first',
      header: t('ch.rounds.first'),
      cell: (r) =>
        r.first ? (
          <div className="flex flex-col">
            <PartnerLink id={r.first.partner} name={r.first.name} />
            <span className="text-xs text-primary-text/50 tabular-nums">{unit(r.challenge.metric, r.first.value)}</span>
          </div>
        ) : (
          <span className="text-primary-text/40">—</span>
        ),
    },
    {
      id: 'rewards',
      header: t('ch.rounds.rewards'),
      cell: (r) => (
        <div className="flex flex-col text-xs tabular-nums text-primary-text/70">
          <span className="text-sm text-primary-text">{t('ch.rounds.winners', { count: r.rewards.winners })}</span>
          {r.rewards.cash !== undefined && r.rewards.cash > 0 && <span>{money(r.rewards.cash)}</span>}
          {r.rewards.points !== undefined && r.rewards.points > 0 && <span>{t('ch.reward.points', { value: num(r.rewards.points) })}</span>}
          {r.rewards.boosts > 0 && <span>{t('ch.rounds.boosts', { count: r.rewards.boosts })}</span>}
          {r.rewards.pending > 0 && <span className="text-support-warning">{t('ch.rounds.pending', { count: r.rewards.pending })}</span>}
        </div>
      ),
    },
    {
      id: 'actions',
      header: <span className="sr-only">{t('ch.excel')}</span>,
      cell: (r) => (
        <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
          <ExcelButton id={r._id} size="sm" iconOnly />
        </div>
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader title={t('ch.rounds.title')} subtitle={t('ch.rounds.subtitle')} />

      <div className="flex flex-wrap items-center gap-3">
        <Segmented<PeriodFilter>
          value={period}
          onChange={(p) => {
            setPeriod(p)
            setChallenge('')
            setPage(1)
          }}
          label={t('ch.pickPeriod')}
          options={[{ value: 'all', label: t('common.all') }, ...(['day', 'week', 'month', 'range'] as const).map((p) => ({ value: p, label: t(`ch.periodPlural.${p}`) }))]}
        />
        <div className="w-64"><Select
          size="toolbar"
          aria-label={t('ch.pickChallenge')}
          value={challenge}
          onValueChange={(v) => {
            setChallenge(v)
            setPage(1)
          }}
          options={options}
        /></div>
      </div>

      {data && data.summary.rounds > 0 && (
        <p className="rounded-xl bg-accent/[0.07] px-4 py-3 text-sm text-primary-text/80">
          {t('ch.rounds.summary', { rounds: num(data.summary.rounds), joined: num(Math.round(data.summary.avgJoined)), reached: num(Math.round(data.summary.avgReached)) })}
        </p>
      )}

      {error && !data ? (
        <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>
      ) : (
        <DataTable<ChPastRound>
          aria-label={t('ch.rounds.title')}
          columns={columns}
          rows={data?.rows ?? []}
          getRowId={(r) => r._id}
          loading={loading && !data}
          emptyTitle={t('ch.rounds.empty')}
          emptyDescription={t('ch.rounds.emptyHelp')}
          onRowClick={(r) => navigate(adminChallengeRoundPath(r._id))}
          pagination={
            data && data.pagination.pages > 1
              ? { page: data.pagination.page, totalPages: data.pagination.pages, onPageChange: setPage, summary: t('ch.rounds.count', { count: data.pagination.total }) }
              : undefined
          }
        />
      )}
    </div>
  )
}
