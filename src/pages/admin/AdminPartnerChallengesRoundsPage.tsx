// src/pages/admin/AdminPartnerChallengesRoundsPage.tsx — finished rounds of every challenge, by month.
import { Trophy } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { getChallengeRounds } from '../../api/partnerAdmin'
import { EmptyRounds, RoundRow } from '../../components/admin/partners/challenges/PastRounds'
import { useChLabels, useRoundLabel } from '../../components/admin/partners/challenges/labels'
import { AdminPageHeader, ErrorBlock, LoadingBlock, SectionCard } from '../../components/admin/partners/hub/kit'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { AdminPagination } from '../../components/admin/ui/AdminPagination'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { Select } from '../../components/admin/ui/Select'
import type { ChPastRound } from '../../types/partnerAdmin'

export function AdminPartnerChallengesRoundsPage() {
  const { t, name, num } = useChLabels()
  const roundLabel = useRoundLabel()
  const [params, setParams] = useSearchParams()
  const challenge = params.get('challenge') ?? ''
  const [page, setPage] = useState(1)
  const { data, loading, error, reload } = useApi((signal) => getChallengeRounds({ challenge: challenge || undefined, page }, { signal }), [challenge, page])

  // A round belongs to the month of its last day.
  const months: { label: string; rows: ChPastRound[] }[] = []
  for (const r of data?.rows ?? []) {
    const lastDay = new Date(new Date(r.end).getTime() - 1).toISOString()
    const label = roundLabel('month', lastDay, r.end)
    if (months.at(-1)?.label === label) months.at(-1)!.rows.push(r)
    else months.push({ label, rows: [r] })
  }
  const nothing = data && data.pagination.total === 0

  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader title={t('ch.rounds.title')} subtitle={t('ch.rounds.subtitle')} />

      {data && data.challenges.length > 1 && (
        <div className="w-full sm:w-80">
          <Select
            size="toolbar"
            aria-label={t('ch.pickChallenge')}
            value={challenge}
            onValueChange={(v) => {
              setPage(1)
              setParams(v ? { challenge: v } : {}, { replace: true })
            }}
            options={[
              { value: '', label: t('ch.rounds.allChallenges') },
              ...data.challenges.map((c) => ({ value: c._id, label: `${name(c)} · ${t(c.removed ? 'ch.rounds.removed' : `ch.period.${c.period}`)}` })),
            ]}
          />
        </div>
      )}

      {!data && (error ? <SectionCard><ErrorBlock onRetry={reload} /></SectionCard> : <LoadingBlock />)}

      {nothing && (
        <SectionCard>
          <EmptyState
            bare
            icon={<Trophy size={22} aria-hidden />}
            title={t(data.empty > 0 ? 'ch.rounds.nobodyJoined' : 'ch.rounds.empty')}
            description={t(data.empty > 0 ? 'ch.rounds.nobodyJoinedHelp' : 'ch.rounds.emptyHelp')}
          />
        </SectionCard>
      )}

      {data && !nothing && (
        <div className="flex flex-col gap-5" aria-busy={loading}>
          {months.map((m) => (
            <SectionCard key={m.label} title={m.label}>
              <ul className="-my-2">{m.rows.map((r) => <RoundRow key={r._id} round={r} />)}</ul>
            </SectionCard>
          ))}
          {data.pagination.pages > 1 && (
            <AdminPagination page={data.pagination.page} totalPages={data.pagination.pages} onPageChange={setPage} summary={t('ch.rounds.count', { count: num(data.pagination.total) })} />
          )}
        </div>
      )}

      {data && data.empty > 0 && <EmptyRounds key={challenge} count={data.empty} challenge={challenge} />}
    </div>
  )
}
