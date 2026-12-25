// Who worked on a campaign: finished, on the way, then those who haven't started. Clicking one opens their story in it.
import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { getCampaignPartner, listCampaignPeople } from '../../../../api/partnerWork.admin'
import { adminCampaignPath } from '../../../../config/routes'
import { cn } from '../../../../lib/cn'
import type { CampaignFull, CampaignIdleRow, CampaignPersonRow } from '../../../../types/partnerWorkAdmin'
import { focusRingClasses } from '../../../ui/interactionStyles'
import { StatusPill } from '../content/parts'
import { tierLabel, useApi } from '../hub/hooks'
import { ErrorBlock, LoadingBlock, SectionCard, StatusBadge } from '../hub/kit'
import { agoIn, useOpenPartner } from '../people/hooks'
import { IdleList, type IdleItem } from '../people/IdleList'
import { PanelList, PartnerPanel, type PanelFact } from '../people/PartnerPanel'
import { RankList, type RankItem } from '../people/RankList'
import { useChLabels } from '../challenges/labels'
import { useWork } from './helpers'

export function CampaignPeople({ c, tick }: { c: CampaignFull; tick: number }) {
  const { t, money, num, date, lang } = useWork()
  const { unit } = useChLabels()
  const panel = useOpenPartner()
  const { data, error, reload } = useApi((signal) => listCampaignPeople(c._id, { signal }), [c._id, tick])
  if (!data) return error ? <SectionCard><ErrorBlock onRetry={reload} /></SectionCard> : <LoadingBlock />

  const boost = c.kind === 'boost'
  const metric = c.sales?.metric ?? 'orders'
  const over = c.status === 'done' || c.status === 'cancelled'
  const amount = (n: number) => (boost ? money(n) : c.kind === 'sales' ? unit(metric, n) : num(n))

  const outcome = (r: CampaignPersonRow) => (
    <>
      {boost ? (
        <>
          {r.earned !== undefined && <span className="font-semibold text-support-success">{t('work.people.extra', { v: money(r.earned) })}</span>}
          <span className="text-xs">{unit('orders', r.orders ?? 0)}</span>
        </>
      ) : r.state === 'reached' ? (
        <span className="font-semibold text-support-success">{r.earned ? t('work.people.won', { v: money(r.earned) }) : t('work.people.finished')}</span>
      ) : c.kind === 'sales' ? (
        <span>{t(over ? 'work.people.wasLeft' : 'work.people.left', { v: amount(Math.max(0, r.goal - r.value)) })}</span>
      ) : (
        !r.late && !over && r.deliverBy && <span>{t('work.people.by', { d: date(r.deliverBy) })}</span>
      )}
      {r.waiting > 0 && <StatusBadge tone="warn">{t('work.people.waiting', { count: r.waiting, n: num(r.waiting) })}</StatusBadge>}
      {r.late && <StatusBadge tone="danger">{t('work.people.late')}</StatusBadge>}
    </>
  )
  const progress = (r: CampaignPersonRow) => (boost ? t('work.people.sold', { v: money(r.value) }) : c.kind === 'sales' ? amount(r.value) : t('work.people.delivered', { n: num(r.value) }))

  const rows = data.rows.map((r): RankItem => ({
    id: r.partner,
    name: r.name,
    avatar: r.avatar,
    tier: r.tier,
    rank: r.rank,
    sub: r.lastAt ? t('ch.live.lastMove', { ago: agoIn(r.lastAt, lang) }) : undefined,
    value: progress(r),
    of: boost || r.state === 'reached' ? undefined : t('ch.table.ofGoal', { goal: amount(r.goal) }),
    percent: r.goal ? Math.min(100, (r.value / r.goal) * 100) : 0,
    tone: r.state === 'reached' ? 'reached' : r.state === 'close' ? 'close' : 'started',
    end: outcome(r),
  }))

  const line = (r: CampaignIdleRow) => {
    if (r.group === 'noProduct') return t(r.needsAddress ? 'work.people.needsAddress' : 'work.people.onTheWay')
    if (['late', 'toDeliver', 'noSales'].includes(r.group) && r.deliverBy) return t(r.group === 'late' ? 'work.people.wasDue' : 'work.people.due', { d: date(r.deliverBy) })
    return [r.code, tierLabel(r.tier, lang)].filter(Boolean).join(' · ')
  }
  const idle = data.idle.map((r): IdleItem => ({ partner: r.partner, name: r.name, code: r.code, avatar: r.avatar, group: r.group, line: line(r) }))
  if (!rows.length && !idle.length) return null

  const row = data.rows.find((r) => r.partner === panel.shown)
  const known = row ?? data.idle.find((r) => r.partner === panel.shown)
  return (
    <>
      {rows.length > 0 && (
        <SectionCard title={t(boost ? 'work.people.titleBoost' : 'work.people.title')} subtitle={t('ch.page.rankingHelp')}>
          <RankList items={rows} onOpen={panel.open} />
        </SectionCard>
      )}
      {(idle.length > 0 || !over) && (
        <IdleList title={t(over ? 'work.people.idleOver' : 'ch.stats.notStarted')} note={rows.length || over ? undefined : t('work.people.nobodyYet')} items={idle} allDone={t('ch.page.allStarted')} onOpen={panel.open} />
      )}
      <Panel
        c={c}
        open={panel.isOpen}
        partner={panel.shown}
        name={known?.name ?? ''}
        now={row ? <>{row.rank ? t('ch.people.place', { n: num(row.rank) }) + ' · ' : ''}{progress(row)}<span className="mt-1 flex flex-wrap items-center gap-2 text-sm font-normal text-primary-text/75">{outcome(row)}</span></> : t('ch.state.notStarted')}
        tone={row ? (row.state === 'reached' ? 'success' : undefined) : 'quiet'}
        onClose={panel.close}
      />
    </>
  )
}

function Panel({ c, open, partner, name, now, tone, onClose }: { c: CampaignFull; open: boolean; partner: string | null; name: string; now: ReactNode; tone?: 'success' | 'quiet'; onClose: () => void }) {
  const { t, pick, money, num, date } = useWork()
  const { data: answer, error, reload } = useApi((signal) => (partner ? getCampaignPartner(c._id, partner, { signal }) : Promise.resolve({ success: true, message: '' })), [c._id, partner])
  // One partner's numbers never show under another's name.
  const data = answer?.partner._id === partner ? answer : null
  const facts: PanelFact[] = data
    ? [
        { label: t('work.people.joined'), value: num(data.record.joined) },
        { label: t('work.people.done'), value: num(data.record.done) },
        ...(data.record.cash !== undefined ? [{ label: t('work.people.cash'), value: money(data.record.cash) }] : []),
      ]
    : []
  const dates = [
    data?.needsAddress ? t('work.people.needsAddress') : data?.receivedAt ? t('work.people.got', { d: date(data.receivedAt) }) : '',
    data?.deliverBy ? t('work.people.due', { d: date(data.deliverBy) }) : '',
  ].filter(Boolean)
  return (
    <PartnerPanel open={open} onClose={onClose} name={name} partner={data?.partner} failed={Boolean(error)} onRetry={reload} now={{ label: pick(c.titleAr, c.titleEn), value: now, tone }} facts={facts}>
      {dates.length > 0 && <p className="text-sm text-primary-text/75">{dates.join(' · ')}</p>}
      {data && data.posts.length > 0 && (
        <PanelList title={t('work.people.posts')}>
          {data.posts.map((p) => (
            <li key={p._id} className="flex items-center justify-between gap-3 py-3 text-sm">
              <span className="flex flex-col gap-0.5">
                <b className="font-medium text-primary-text">{t(`work.contentType.${p.format}`)}</b>
                <span className="text-xs text-primary-text/65">{date(p.createdAt)}</span>
              </span>
              <StatusPill status={p.status} />
            </li>
          ))}
        </PanelList>
      )}
      {data && data.recent.length > 0 && (
        <PanelList title={t('work.people.recent')}>
          {data.recent.map((x) => (
            <li key={x._id}>
              <Link to={adminCampaignPath(x._id)} className={cn('-mx-2 flex items-center justify-between gap-3 rounded-xl px-2 py-3 text-sm text-primary-text hover:bg-primary-text/[0.04]', focusRingClasses)}>
                <span className="min-w-0 truncate">{pick(x.titleAr, x.titleEn)}</span>
                <span className="flex shrink-0 items-center gap-1.5">
                  <span className={x.done ? 'text-support-success' : 'text-primary-text/65'}>{t(x.done ? 'work.people.finished' : 'work.people.notFinished')}</span>
                  <ChevronLeft size={15} aria-hidden className="text-primary-text/40 ltr:rotate-180" />
                </span>
              </Link>
            </li>
          ))}
        </PanelList>
      )}
    </PartnerPanel>
  )
}
