// src/pages/admin/AdminPartnerChallengesPage.tsx — every challenge and who leads it, or the results of the finished rounds.
import { Gift, Plus, Trophy, Wallet } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { getChallengeList } from '../../api/partnerAdmin'
import { ChallengeRow, RemovedRow } from '../../components/admin/partners/challenges/ChallengeRows'
import { PastRounds } from '../../components/admin/partners/challenges/PastRounds'
import { useChLabels } from '../../components/admin/partners/challenges/labels'
import { useChallengeActions } from '../../components/admin/partners/challenges/useChallengeActions'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { AdminPageHeader, ErrorBlock, KpiCard, LoadingBlock, SectionCard, Segmented } from '../../components/admin/partners/hub/kit'
import { PageSwitch } from '../../components/admin/partners/people/shared'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { ADMIN_PARTNER_CHALLENGE_ROUNDS_PATH, ADMIN_PARTNER_CHALLENGES_PATH, adminChallengePath } from '../../config/routes'
import { cn } from '../../lib/cn'
import type { ChPeriod, ChStatus } from '../../types/partnerAdmin'

const LIVE: ChStatus[] = ['waiting', 'running', 'upcoming', 'paused']
const PERIODS: ChPeriod[] = ['day', 'week', 'month', 'range']

export function AdminPartnerChallengesPage({ mode }: { mode: 'list' | 'past' }) {
  const { t } = useChLabels()
  const [params] = useSearchParams()
  // Links from when every challenge shared one page.
  const old = params.get('challenge')
  if (old) return <Navigate to={adminChallengePath(old, mode === 'past' ? 'past' : undefined)} replace />
  const pages = (
    <PageSwitch
      label={t('ch.page.title')}
      items={[
        { to: ADMIN_PARTNER_CHALLENGES_PATH, label: t('ch.page.title'), on: mode === 'list' },
        { to: ADMIN_PARTNER_CHALLENGE_ROUNDS_PATH, label: t('ch.rounds.title'), on: mode === 'past' },
      ]}
    />
  )
  return mode === 'list' ? <List pages={pages} /> : <Past pages={pages} />
}

function Past({ pages }: { pages: ReactNode }) {
  const { t } = useChLabels()
  const [params, setParams] = useSearchParams()
  const period = PERIODS.find((p) => p === params.get('period'))
  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader title={t('ch.page.title')} subtitle={t('ch.rounds.subtitle')} />
      {pages}
      <div className="max-w-full overflow-x-auto">
        <Segmented
          label={t('ch.rounds.filter')}
          value={period ?? 'all'}
          onChange={(v) => setParams(v === 'all' ? {} : { period: v }, { replace: true })}
          options={(['all', ...PERIODS] as const).map((value) => ({ value, label: t(value === 'all' ? 'ch.rounds.all' : `ch.period.${value}`) }))}
        />
      </div>
      <PastRounds key={period ?? 'all'} period={period} />
    </div>
  )
}

function List({ pages }: { pages: ReactNode }) {
  const { t, money, num } = useChLabels()
  const { data, error, reload } = useApi((signal) => getChallengeList({ signal }), [])
  const act = useChallengeActions({ activePartners: data?.activePartners, onChanged: reload })

  // The numbers follow orders as they come in.
  useEffect(() => {
    const id = window.setInterval(reload, 60000)
    return () => window.clearInterval(id)
  }, [reload])

  const newButton = act.canCreate ? <AdminButton onClick={act.create}><Plus size={15} aria-hidden /> {t('ch.manage.new')}</AdminButton> : undefined
  const list = data?.challenges ?? []
  const of = (s: ChStatus) => list.filter((c) => c.status === s).sort((a, b) => PERIODS.indexOf(a.period) - PERIODS.indexOf(b.period))
  const groups = [...LIVE.map((s) => ({ key: s as string, rows: of(s), removed: [] as NonNullable<typeof data>['removed'] })), { key: 'over', rows: of('ended'), removed: data?.removed ?? [] }].filter((g) => g.rows.length + g.removed.length > 0)
  const running = of('running').length

  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader title={t('ch.page.title')} subtitle={t('ch.page.subtitle')} actions={newButton} />
      {pages}
      {!data ? (
        error ? <SectionCard><ErrorBlock onRetry={reload} /></SectionCard> : <LoadingBlock />
      ) : groups.length === 0 ? (
        <SectionCard>
          <EmptyState bare icon={<Trophy size={22} aria-hidden />} title={t('ch.manage.empty')} description={t('ch.manage.emptyHelp')} action={newButton} />
        </SectionCard>
      ) : (
        <>
          <div className={cn('grid grid-cols-2 gap-3', data.month && 'sm:grid-cols-3')}>
            <KpiCard icon={<Trophy size={16} />} label={t('ch.manage.kpiRunning')} value={t('ch.manage.challenges', { count: running, n: num(running) })} />
            <KpiCard icon={<Gift size={16} />} label={t('ch.manage.kpiWinners')} value={t('ch.manage.partners', { count: data.winners, n: num(data.winners) })} note={t('ch.manage.ofActive', { n: num(data.activePartners) })} />
            {data.month && (
              <KpiCard className="max-sm:col-span-2" icon={<Wallet size={16} />} label={t('ch.manage.kpiMonth')} value={money(data.month.cash)} note={t('ch.manage.andPoints', { count: data.month.points, n: num(data.month.points) })} />
            )}
          </div>
          {groups.map((g) => (
            <section key={g.key} className="flex flex-col gap-2.5">
              <h2 className="text-base font-bold text-primary-text">
                {t(`ch.page.group.${g.key}`)} <span className="font-normal tabular-nums text-primary-text/60">{num(g.rows.length + g.removed.length)}</span>
              </h2>
              {/* An open menu may hang over the next group. */}
              <SectionCard className="relative !gap-0 !p-0 has-[[aria-expanded=true]]:z-30">
                <ul>
                  {g.rows.map((c) => <ChallengeRow key={c._id} c={c} busy={act.busy === c._id} items={act.items(c)} />)}
                  {g.removed.map((c) => <RemovedRow key={c._id} c={c} />)}
                </ul>
              </SectionCard>
            </section>
          ))}
        </>
      )}
      {act.dialogs}
    </div>
  )
}
