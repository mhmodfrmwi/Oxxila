// The side panel for one partner in one challenge: this round, every round before it, and what they won.
import { Link } from 'react-router-dom'
import { getChallengePartner } from '../../../../api/partnerAdmin'
import { adminChallengeRoundPath } from '../../../../config/routes'
import { cn } from '../../../../lib/cn'
import type { ChMetric, ChRoundRow } from '../../../../types/partnerAdmin'
import { focusRingClasses } from '../../../ui/interactionStyles'
import { useApi } from '../hub/hooks'
import { PanelList, PartnerPanel } from '../people/PartnerPanel'
import { useChLabels, useRoundLabel } from './labels'
import { useChPeople } from './usePeople'

interface Props {
  challenge: { _id: string; period: 'day' | 'week' | 'month' | 'range'; metric: ChMetric }
  open: boolean
  partner: string | null
  name: string
  /** Their row in the round on the page; none if they haven't started. */
  row?: ChRoundRow
  /** Which round the page shows, for the first line. */
  round?: string
  live: boolean
  onClose: () => void
}

export function ChallengePartner({ challenge: c, open, partner, name, row, round, live, onClose }: Props) {
  const { t, unit, num } = useChLabels()
  const roundLabel = useRoundLabel()
  const { earned, outcome } = useChPeople()
  const { data: answer, error, reload } = useApi((signal) => (partner ? getChallengePartner(c._id, partner, { signal }) : Promise.resolve({ success: true, message: '' })), [c._id, partner])
  // One partner's numbers never show under another's name.
  const data = answer?.partner._id === partner ? answer : null
  const r = data?.record
  const place = row ? [row.rank ? t('ch.people.place', { n: num(row.rank) }) : '', unit(c.metric, row.value)].filter(Boolean).join(' · ') : t(live ? 'ch.state.notStarted' : 'ch.people.didNotJoin')
  return (
    <PartnerPanel
      open={open}
      onClose={onClose}
      name={name}
      partner={data?.partner}
      failed={Boolean(error)}
      onRetry={reload}
      now={{ label: round ?? '', value: <>{place}{row && <span className="mt-0.5 flex flex-wrap gap-x-2 text-sm font-normal text-primary-text/75">{outcome(row, c.metric, live)}</span>}</>, tone: row ? (row.status === 'reached' ? 'success' : undefined) : 'quiet' }}
      facts={[
        { label: t('ch.people.joined'), value: t('ch.people.times', { count: r?.joined ?? 0, n: num(r?.joined ?? 0) }) },
        { label: t('ch.state.reached'), value: t('ch.people.times', { count: r?.reached ?? 0, n: num(r?.reached ?? 0) }) },
        data?.money
          ? { label: t('ch.people.earned'), value: (r && earned(r)) || t('ch.people.nothingYet') }
          : { label: t('ch.people.first'), value: t('ch.people.times', { count: r?.firsts ?? 0, n: num(r?.firsts ?? 0) }) },
      ]}
    >
      {data && data.rounds.length > 0 && (
        <PanelList title={t('ch.people.lastRounds')}>
          {data.rounds.map((x) => (
            <li key={x._id}>
              <Link to={adminChallengeRoundPath(x._id)} className={cn('-mx-2 flex items-center justify-between gap-3 rounded-xl px-2 py-3 text-sm hover:bg-primary-text/[0.04]', focusRingClasses)}>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <b className="font-medium text-primary-text">{roundLabel(c.period, x.start, x.end)}</b>
                  <span className="text-xs text-primary-text/65">{t('ch.people.place', { n: num(x.rank) })} · {unit(c.metric, x.value)}</span>
                </span>
                <span className="flex flex-col items-end gap-0.5 text-end text-sm text-primary-text/75">{outcome(x, c.metric, false)}</span>
              </Link>
            </li>
          ))}
        </PanelList>
      )}
    </PartnerPanel>
  )
}
