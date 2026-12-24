// src/pages/admin/AdminPartnerChallengesPage.tsx — the live ranking: every running challenge, and who is where in the chosen one.
import { Pencil, Settings2, Trophy } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { getChallengeList, getChallengeRanking } from '../../api/partnerAdmin'
import { ChallengeModal } from '../../components/admin/partners/challenges/ChallengeModal'
import { ChallengeCards, LiveRanking, RewardLine } from '../../components/admin/partners/challenges/LiveBoard'
import { useChLabels, useRoundLabel } from '../../components/admin/partners/challenges/labels'
import { TimeLeft } from '../../components/admin/partners/challenges/shared'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { AdminPageHeader, ErrorBlock, LoadingBlock, SectionCard } from '../../components/admin/partners/hub/kit'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { adminButtonClasses } from '../../components/admin/ui/adminButtonStyles'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { ADMIN_PARTNER_CHALLENGE_MANAGE_PATH, ADMIN_PARTNER_MESSAGES_PATH } from '../../config/routes'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import type { ChListItem, ChStatus } from '../../types/partnerAdmin'

const ORDER: Record<ChStatus, number> = { waiting: 4, running: 0, upcoming: 1, paused: 2, ended: 3 }
/** The busiest running challenge comes first, and is the one the page opens on. */
const byActivity = (a: ChListItem, b: ChListItem) =>
  ORDER[a.status] - ORDER[b.status] || b.stats.joined - a.stats.joined || a.round.secondsLeft - b.round.secondsLeft

export function AdminPartnerChallengesPage() {
  const { t, name } = useChLabels()
  const roundLabel = useRoundLabel()
  const navigate = useNavigate()
  const { can } = useAdminPermissions()
  const [params, setParams] = useSearchParams()
  const [editing, setEditing] = useState<ChListItem | null>(null)
  const { data, error, reload } = useApi((signal) => getChallengeList({ signal }), [])
  const list = useMemo(() => (data?.challenges ?? []).filter((c) => c.status !== 'ended').sort(byActivity), [data])
  const sel = list.find((c) => c._id === params.get('challenge')) ?? list[0] ?? null

  // The cards follow orders as they come in.
  useEffect(() => {
    const id = window.setInterval(reload, 60000)
    return () => window.clearInterval(id)
  }, [reload])

  return (
    <div className="pa flex flex-col gap-5">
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

      {!data && (error ? <SectionCard><ErrorBlock onRetry={reload} /></SectionCard> : <LoadingBlock />)}

      {data && !sel && (
        <SectionCard>
          <EmptyState
            bare
            icon={<Trophy size={22} aria-hidden />}
            title={t('ch.live.none')}
            description={t('ch.ranking.noneHelp')}
            action={<Link to={ADMIN_PARTNER_CHALLENGE_MANAGE_PATH} className={adminButtonClasses()}>{t('ch.manage.title')}</Link>}
          />
        </SectionCard>
      )}

      {sel && (
        <>
          <ChallengeCards list={list} selected={sel._id} onSelect={(id) => setParams({ challenge: id }, { replace: true })} />
          <SectionCard
            title={name(sel)}
            subtitle={
              <>
                {roundLabel(sel.period, sel.round.start, sel.round.end)} · {sel.status === 'paused' ? t('ch.status.paused') : <TimeLeft round={sel.round} />}
              </>
            }
            actions={
              can('partners', 'update') && (
                <AdminButton variant="secondary" size="sm" onClick={() => setEditing(sel)}>
                  <Pencil size={13} aria-hidden />
                  {t('ch.live.edit')}
                </AdminButton>
              )
            }
          >
            <RewardLine challenge={sel} />
            <Board
              key={sel._id}
              challenge={sel}
              onMessage={
                can('partners', 'create')
                  ? (rows) => navigate(ADMIN_PARTNER_MESSAGES_PATH, { state: { to: rows.map((r) => ({ _id: r.partner, name: r.name, code: r.code ?? '' })) } })
                  : undefined
              }
            />
          </SectionCard>
        </>
      )}

      <ChallengeModal activePartners={data?.activePartners} open={editing !== null} challenge={editing} onClose={() => setEditing(null)} onSaved={reload} />
    </div>
  )
}

/** Keyed by challenge, so one challenge's rows never show under another's name. Reloads whenever the cards do. */
function Board({ challenge, onMessage }: { challenge: ChListItem; onMessage?: Parameters<typeof LiveRanking>[0]['onMessage'] }) {
  const { t } = useChLabels()
  const { data, error, reload } = useApi((signal) => getChallengeRanking({ challenge: challenge._id }, { signal }), [challenge])
  if (!data) return error ? <ErrorBlock onRetry={reload} /> : <LoadingBlock />
  if (data.rows.length === 0) return <EmptyState bare compact title={t('ch.live.noPartners')} />
  return <LiveRanking rows={data.rows} challenge={challenge} onMessage={onMessage} />
}
