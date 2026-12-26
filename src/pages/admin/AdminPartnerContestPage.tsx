// src/pages/admin/AdminPartnerContestPage.tsx — the best video of the month: rate, rank, approve the winner.
import { ChevronLeft, ChevronRight, ExternalLink, Trophy } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { approveWinner, getContest, rateContent, saveContest } from '../../api/partnerContent.admin'
import { RankBadge } from '../../components/admin/partners/challenges/RankBadge'
import { useAct, useCT } from '../../components/admin/partners/content/helpers'
import { PostPicture } from '../../components/admin/partners/content/Media'
import { Stars } from '../../components/admin/partners/content/Stars'
import { useApi, useMoneyFmt } from '../../components/admin/partners/hub/hooks'
import { AdminPageHeader, ErrorBlock, IconTile, LoadingBlock, PartnerLink, Pill, SectionCard } from '../../components/admin/partners/hub/kit'
import { ChoiceRow, NumberRow, SettingsSection, SwitchRow } from '../../components/admin/partners/SettingsParts'
import { ConfirmDialog } from '../../components/admin/partners/work/shared'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { adminInputClass } from '../../components/admin/ui/adminInputStyles'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { GlassCard } from '../../components/admin/ui/GlassCard'
import { focusRingClasses } from '../../components/ui/interactionStyles'
import { adminContentPath } from '../../config/routes'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { cn } from '../../lib/cn'
import type { ContestData, ContestRow, ContestSettings } from '../../types/partnerContentAdmin'

/** Shown big. */
const TOP = 3

/** '2026-12' moved by some months. */
const moveMonth = (key: string, by: number) => new Date(Date.UTC(Number(key.slice(0, 4)), Number(key.slice(5)) - 1 + by, 1)).toISOString().slice(0, 7)

export function AdminPartnerContestPage() {
  const { t, num, date, lang } = useCT()
  const money = useMoneyFmt()
  const { can } = useAdminPermissions()
  const [month, setMonth] = useState<string | null>(null)
  const { data, loading, error, reload } = useApi((signal) => getContest(month, { signal }), [month])
  const { busy, run } = useAct(reload)
  const [picked, setPicked] = useState<ContestRow | null>(null)
  // The running month, learned from the first answer: there is nothing after it.
  const [now, setNow] = useState<string | null>(null)
  useEffect(() => {
    if (data && !now) setNow(data.month)
  }, [data, now])
  const canRate = can('partnerContent', 'update')
  const monthName = (key: string) => new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${key}-15T00:00:00Z`))

  if (!data) return <div className="pa flex flex-col gap-5"><AdminPageHeader title={t('contest.title')} subtitle={t('contest.subtitle')} />{loading || !error ? <LoadingBlock /> : <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>}</div>

  const { winner, settings } = data
  const day = (value: string | null) => (value ? date(`${value}T12:00:00Z`) : '')
  const entry = (r: ContestRow): EntryProps => ({
    r,
    won: winner?.content === r._id,
    teamWeight: settings.teamWeight,
    busy: busy !== null,
    onRate: canRate && !winner ? (stars) => void run(`rate:${r._id}`, () => rateContent(r._id, stars), t('content.toast.saved')) : undefined,
    onPick: data.canApprove && data.over && settings.enabled && !winner && r.rating ? () => setPicked(r) : undefined,
  })
  return (
    <div className="pa flex flex-col gap-6">
      <AdminPageHeader
        title={t('contest.title')}
        subtitle={t('contest.subtitle')}
        actions={
          <div className="flex items-center gap-1">
            <AdminButton size="sm" variant="ghost" aria-label={t('contest.prev')} onClick={() => setMonth(moveMonth(data.month, -1))}><ChevronRight size={17} className="ltr:rotate-180" aria-hidden /></AdminButton>
            <span className="min-w-32 text-center text-sm font-semibold text-primary-text" aria-live="polite">{monthName(data.month)}</span>
            <AdminButton size="sm" variant="ghost" aria-label={t('contest.next')} disabled={!now || data.month >= now} onClick={() => setMonth(moveMonth(data.month, 1))}><ChevronLeft size={17} className="ltr:rotate-180" aria-hidden /></AdminButton>
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-primary-text/10 bg-primary-text/[0.03] px-4 py-3.5">
        <IconTile tone={winner ? 'success' : settings.enabled ? 'accent' : 'neutral'}><Trophy size={18} aria-hidden /></IconTile>
        <p className="min-w-0 flex-1 text-sm text-primary-text">
          {winner ? (
            <><b className="font-semibold">{t('contest.won', { name: winner.partner })}</b> {t(winner.prize == null ? 'contest.wonScore' : 'contest.wonText', { prize: money(winner.prize ?? 0), score: num(Math.round(winner.score)) })}</>
          ) : !settings.enabled ? (
            <><b className="font-semibold">{t('contest.off')}</b> {t('contest.offText')}</>
          ) : data.state === 'scheduled' && data.month === now ? (
            <><b className="font-semibold">{t('contest.scheduled', { d: day(settings.startDay) })}</b> {t('contest.scheduledText')}</>
          ) : data.startsAt === data.endsAt ? (
            <b className="font-semibold">{t('contest.notThisMonth')}</b>
          ) : data.over ? (
            <><b className="font-semibold">{t(settings.endDay && data.state === 'ended' && settings.endDay.startsWith(data.month) ? 'contest.endedOn' : 'contest.over', { d: day(settings.endDay) })}</b> {t(data.canApprove ? 'contest.overText' : 'contest.overWait')}</>
          ) : (
            <><b className="font-semibold">{settings.prize == null ? t('contest.runningNow') : t('contest.running', { prize: money(settings.prize) })}</b> {t('contest.runningText', { d: date(new Date(new Date(data.endsAt).getTime() - 1).toISOString()) })}</>
          )}
        </p>
      </div>

      {data.rows.length === 0 ? (
        <GlassCard strong><EmptyState bare title={t('contest.empty')} description={t('contest.emptyText')} /></GlassCard>
      ) : (
        <div className={cn('flex flex-col gap-4 transition-opacity', loading && 'opacity-60')}>
          <ol className="grid gap-4 md:grid-cols-3">{data.rows.slice(0, TOP).map((r) => <TopCard key={r._id} {...entry(r)} />)}</ol>
          {data.rows.length > TOP ? (
            <GlassCard strong padding="none"><ol className="divide-y divide-primary-text/[0.07]">{data.rows.slice(TOP).map((r) => <Line key={r._id} {...entry(r)} />)}</ol></GlassCard>
          ) : null}
        </div>
      )}

      {data.winners.length > 0 && (
        <SectionCard title={t('contest.past')}>
          <ul className="flex flex-col divide-y divide-primary-text/[0.07]">
            {data.winners.map((w) => (
              <li key={w.month} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5 text-sm">
                <span className="w-36 text-primary-text/70">{monthName(w.month)}</span>
                <b className="min-w-0 flex-1 truncate font-semibold text-primary-text">{w.partner}</b>
                {w.prize == null ? null : <span className="tabular-nums text-primary-text">{money(w.prize)}</span>}
              </li>
            ))}
          </ul>
        </SectionCard>
      )}

      {data.canApprove && <ContestRules key={JSON.stringify(settings)} settings={settings} busy={busy === 'rules'} onSave={(v) => void run('rules', () => saveContest(v), t('content.toast.saved'))} />}

      <ConfirmDialog
        open={picked !== null}
        title={t('contest.pickTitle', { name: picked?.partner?.name ?? '' })}
        lines={[t('contest.pick1', { prize: money(settings.prize ?? 0) }), t('contest.pick2')]}
        confirmLabel={t('contest.pickYes')}
        cancelLabel={t('common.cancel')}
        busy={busy === 'pick'}
        onClose={() => setPicked(null)}
        onConfirm={() => picked && void run('pick', () => approveWinner(data.month, picked._id), t('contest.picked')).then((ok) => ok && setPicked(null))}
      />
    </div>
  )
}

interface EntryProps {
  r: ContestRow
  won: boolean
  teamWeight: number
  busy: boolean
  onRate?: (stars: number | null) => void
  onPick?: () => void
}

/** Where the score came from, in one line. */
function ScoreLine({ r, teamWeight }: { r: ContestRow; teamWeight: number }) {
  const { t, num } = useCT()
  return (
    <p className="text-xs leading-5 text-primary-text/70">
      {r.rating ? t('contest.scoreLine', { stars: num(r.rating), w: num(teamWeight), perf: num(Math.round(r.performance)), p: num(100 - teamWeight) }) : t('contest.rateFirst')}
    </p>
  )
}

function Facts({ r }: { r: ContestRow }) {
  const { t, num } = useCT()
  return <p className="text-xs text-primary-text/75">{r.noStats ? t('contest.noStats') : `${t('contest.views', { n: num(r.stats.views ?? 0) })} · ${t('contest.engagement', { n: num(r.engagement) })}`}</p>
}

/** One of the first three: its picture big. */
function TopCard({ r, won, teamWeight, busy, onRate, onPick }: EntryProps) {
  const { t, num } = useCT()
  return (
    <li className={cn('admin-glass-strong flex flex-col overflow-hidden', (won || r.rank === 1) && 'ring-2 ring-accent/45')} data-testid="contest-top">
      <Link to={adminContentPath(r._id)} aria-label={t('contest.details')} className={cn('relative block', focusRingClasses)}>
        <PostPicture post={r} className="h-72 w-full rounded-none" badge={false} />
        <span className="absolute start-3 top-3"><RankBadge rank={r.rank} /></span>
        {won ? <span className="absolute end-3 top-3 rounded-full bg-support-success px-3 py-1 text-xs font-bold text-white">{t('contest.winner')}</span> : null}
      </Link>
      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div className="flex items-start justify-between gap-3">
          <p className="min-w-0 truncate text-base font-bold text-primary-text">{r.partner ? <PartnerLink id={r.partner._id} name={r.partner.name} /> : '—'}</p>
          <p className="shrink-0 text-primary-text"><b className="text-xl tabular-nums">{r.rating ? num(Math.round(r.score)) : '—'}</b> <span className="text-xs text-primary-text/70">{t('contest.of100')}</span></p>
        </div>
        <Facts r={r} />
        <Stars value={r.rating} disabled={busy} onChange={onRate} />
        <ScoreLine r={r} teamWeight={teamWeight} />
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
          {onPick ? <AdminButton size="sm" variant={r.rank === 1 ? 'primary' : 'secondary'} onClick={onPick}>{t('contest.pick')}</AdminButton> : null}
          {r.url ? <a href={r.url} target="_blank" rel="noreferrer" className={cn('inline-flex h-9 items-center gap-1.5 rounded-lg text-sm text-accent hover:underline', focusRingClasses)}><ExternalLink size={14} aria-hidden /> {t('content.openPost')}</a> : null}
          {r.file.mark === 'watermark' ? <Pill tone="warning">{t('content.item.mark_watermark')}</Pill> : null}
        </div>
      </div>
    </li>
  )
}

function Line({ r, won, teamWeight, busy, onRate, onPick }: EntryProps) {
  const { t, num } = useCT()
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2.5 px-4 py-3.5 sm:px-5">
      <b className="w-6 text-center text-base text-primary-text/70 tabular-nums">{num(r.rank)}</b>
      <Link to={adminContentPath(r._id)} aria-label={t('contest.details')} className={cn('rounded-xl', focusRingClasses)}><PostPicture post={r} className="h-16 w-13" /></Link>
      <div className="flex min-w-0 flex-1 basis-48 flex-col gap-0.5">
        <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-primary-text">{r.partner ? <PartnerLink id={r.partner._id} name={r.partner.name} /> : '—'}{won ? <Pill tone="success">{t('contest.winner')}</Pill> : null}{r.file.mark === 'watermark' ? <Pill tone="warning">{t('content.item.mark_watermark')}</Pill> : null}</p>
        <Facts r={r} />
        <ScoreLine r={r} teamWeight={teamWeight} />
      </div>
      <Stars value={r.rating} disabled={busy} onChange={onRate} />
      <p className="w-20 text-end text-primary-text"><b className="text-lg tabular-nums">{r.rating ? num(Math.round(r.score)) : '—'}</b> <span className="text-xs text-primary-text/70">{t('contest.of100')}</span></p>
      {onPick ? <AdminButton size="sm" variant="secondary" onClick={onPick}>{t('contest.pick')}</AdminButton> : null}
    </li>
  )
}

function ContestRules({ settings, busy, onSave }: { settings: ContestData['settings']; busy: boolean; onSave: (v: ContestSettings) => void }) {
  const { t } = useCT()
  const [enabled, setEnabled] = useState(settings.enabled)
  const [prize, setPrize] = useState(String(settings.prize ?? ''))
  const [weight, setWeight] = useState(String(settings.teamWeight))
  const [from, setFrom] = useState(settings.startDay ?? '')
  const [to, setTo] = useState(settings.endDay ?? '')
  const badDays = Boolean(from && to && to < from)
  const bad = { prize: prize === '' || !(Number(prize) >= 1 && Number(prize) <= 100000), weight: weight === '' || !(Number(weight) >= 0 && Number(weight) <= 100) }
  const changed = enabled !== settings.enabled || prize !== String(settings.prize ?? '') || weight !== String(settings.teamWeight) || from !== (settings.startDay ?? '') || to !== (settings.endDay ?? '')
  return (
    <SettingsSection
      title={t('contest.rules')}
      subtitle={t('contest.rulesText')}
      footer={changed ? <AdminButton className="self-start" loading={busy} disabled={bad.prize || bad.weight || badDays} onClick={() => onSave({ enabled, prize: Number(prize), teamWeight: Number(weight), startDay: from || null, endDay: to || null })}>{t('common.save')}</AdminButton> : null}
    >
      <SwitchRow label={t('contest.on')} help={t('contest.onHelp')} checked={enabled} onChange={setEnabled} />
      <ChoiceRow label={t('contest.days')} help={t('contest.daysHelp')}>
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap gap-2.5">
            <label className="flex items-center gap-2 text-sm text-primary-text">{t('contest.from')}<input type="date" className={cn(adminInputClass, '!w-auto')} value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></label>
            <label className="flex items-center gap-2 text-sm text-primary-text">{t('contest.to')}<input type="date" className={cn(adminInputClass, '!w-auto')} value={to} min={from || undefined} aria-invalid={badDays || undefined} onChange={(e) => setTo(e.target.value)} /></label>
          </div>
          {badDays ? <p role="alert" className="text-xs text-support-error">{t('contest.badDays')}</p> : null}
        </div>
      </ChoiceRow>
      <NumberRow label={t('contest.prize')} help={t('contest.prizeHelp')} unit={t('common.egp')} value={prize} min={1} max={100000} error={bad.prize ? t('contest.badPrize') : undefined} onChange={setPrize} />
      <NumberRow label={t('contest.weight')} help={t('contest.weightHelp')} unit="%" value={weight} min={0} max={100} error={bad.weight ? t('contest.badWeight') : undefined} onChange={setWeight} />
    </SettingsSection>
  )
}
