// src/pages/admin/AdminPartnerContestPage.tsx — the best video of the month: rate, rank, approve the winner.
import { ChevronLeft, ChevronRight, ExternalLink, Trophy } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { approveWinner, getContest, rateContent, saveContest } from '../../api/partnerContent.admin'
import { useAct, useCT } from '../../components/admin/partners/content/helpers'
import { Stars } from '../../components/admin/partners/content/Stars'
import { useApi, useMoneyFmt } from '../../components/admin/partners/hub/hooks'
import { AdminPageHeader, ErrorBlock, IconTile, LoadingBlock, PartnerLink, Pill, SectionCard } from '../../components/admin/partners/hub/kit'
import { NumberRow, SettingsSection, SwitchRow } from '../../components/admin/partners/SettingsParts'
import { ConfirmDialog } from '../../components/admin/partners/work/shared'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { GlassCard } from '../../components/admin/ui/GlassCard'
import { adminContentPath } from '../../config/routes'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { cn } from '../../lib/cn'
import type { ContestData, ContestRow, ContestSettings } from '../../types/partnerContentAdmin'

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
            <><b className="font-semibold">{t('contest.won', { name: winner.partner })}</b> {t('contest.wonText', { prize: money(winner.prize), score: num(Math.round(winner.score)) })}</>
          ) : !settings.enabled ? (
            <><b className="font-semibold">{t('contest.off')}</b> {t('contest.offText')}</>
          ) : data.over ? (
            <><b className="font-semibold">{t('contest.over')}</b> {t(data.canApprove ? 'contest.overText' : 'contest.overWait')}</>
          ) : (
            <><b className="font-semibold">{t('contest.running', { prize: money(settings.prize) })}</b> {t('contest.runningText', { d: date(new Date(new Date(data.endsAt).getTime() - 1).toISOString()) })}</>
          )}
        </p>
      </div>

      {data.rows.length === 0 ? (
        <GlassCard strong><EmptyState title={t('contest.empty')} description={t('contest.emptyText')} /></GlassCard>
      ) : (
        <GlassCard strong padding="none" className={cn('transition-opacity', loading && 'opacity-60')}>
          <ol className="divide-y divide-primary-text/[0.07]">
            {data.rows.map((r) => {
              const won = winner?.content === r._id
              return (
                <li key={r._id} className="grid grid-cols-[2rem_minmax(0,1fr)] items-center gap-x-4 gap-y-2 px-4 py-4 sm:px-5 lg:grid-cols-[2rem_minmax(0,1.4fr)_minmax(0,1fr)_auto_5.5rem_8.5rem]">
                  <b className={cn('text-center text-xl tabular-nums', r.rank === 1 && r.rating ? 'text-accent' : 'text-primary-text/70')}>{num(r.rank)}</b>
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-primary-text">
                      {r.partner && <PartnerLink id={r.partner._id} name={r.partner.name} />}
                      {won && <Pill tone="success">{t('contest.winner')}</Pill>}
                      {r.file.mark === 'watermark' && <Pill tone="warning">{t('content.item.mark_watermark')}</Pill>}
                    </p>
                    <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-primary-text/70">
                      <Link to={adminContentPath(r._id)} className="text-accent hover:underline">{t('contest.details')}</Link>
                      {r.url && <a href={r.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">{t(`content.platform.${r.platform}`)} <ExternalLink size={11} aria-hidden /></a>}
                    </p>
                  </div>
                  <p className="text-xs leading-5 text-primary-text/70 max-lg:col-start-2">
                    {r.noStats ? t('contest.noStats') : <>{t('contest.views', { n: num(r.stats.views ?? 0) })}<br />{t('contest.engagement', { n: num(r.engagement) })}</>}
                  </p>
                  <div className="max-lg:col-start-2">
                    <Stars value={r.rating} disabled={busy !== null} onChange={canRate && !winner ? (stars) => void run(`rate:${r._id}`, () => rateContent(r._id, stars), t('content.toast.saved')) : undefined} />
                  </div>
                  <p className="text-sm max-lg:col-start-2 lg:text-center"><b className="text-lg tabular-nums text-primary-text">{r.rating ? num(Math.round(r.score)) : '—'}</b> <span className="text-xs text-primary-text/70">{t('contest.of100')}</span></p>
                  <div className="max-lg:col-start-2 lg:text-end">
                    {data.canApprove && data.over && settings.enabled && !winner && r.rating ? <AdminButton size="sm" variant={r.rank === 1 ? 'primary' : 'secondary'} onClick={() => setPicked(r)}>{t('contest.pick')}</AdminButton> : null}
                  </div>
                </li>
              )
            })}
          </ol>
        </GlassCard>
      )}

      {data.canApprove && <ContestRules key={JSON.stringify(settings)} settings={settings} busy={busy === 'rules'} onSave={(v) => void run('rules', () => saveContest(v), t('content.toast.saved'))} />}

      {data.winners.length > 0 && (
        <SectionCard title={t('contest.past')}>
          <ul className="flex flex-col divide-y divide-primary-text/[0.07]">
            {data.winners.map((w) => (
              <li key={w.month} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5 text-sm">
                <span className="w-36 text-primary-text/70">{monthName(w.month)}</span>
                <b className="min-w-0 flex-1 truncate font-semibold text-primary-text">{w.partner}</b>
                <span className="tabular-nums text-primary-text">{money(w.prize)}</span>
              </li>
            ))}
          </ul>
        </SectionCard>
      )}

      <ConfirmDialog
        open={picked !== null}
        title={t('contest.pickTitle', { name: picked?.partner?.name ?? '' })}
        lines={[t('contest.pick1', { prize: money(settings.prize) }), t('contest.pick2')]}
        confirmLabel={t('contest.pickYes')}
        cancelLabel={t('common.cancel')}
        busy={busy === 'pick'}
        onClose={() => setPicked(null)}
        onConfirm={() => picked && void run('pick', () => approveWinner(data.month, picked._id), t('contest.picked')).then((ok) => ok && setPicked(null))}
      />
    </div>
  )
}

function ContestRules({ settings, busy, onSave }: { settings: ContestData['settings']; busy: boolean; onSave: (v: ContestSettings) => void }) {
  const { t } = useCT()
  const [enabled, setEnabled] = useState(settings.enabled)
  const [prize, setPrize] = useState(String(settings.prize))
  const [weight, setWeight] = useState(String(settings.teamWeight))
  const bad = { prize: prize === '' || !(Number(prize) >= 1 && Number(prize) <= 100000), weight: weight === '' || !(Number(weight) >= 0 && Number(weight) <= 100) }
  const changed = enabled !== settings.enabled || prize !== String(settings.prize) || weight !== String(settings.teamWeight)
  return (
    <SettingsSection
      title={t('contest.rules')}
      subtitle={t('contest.rulesText')}
      footer={changed ? <AdminButton className="self-start" loading={busy} disabled={bad.prize || bad.weight} onClick={() => onSave({ enabled, prize: Number(prize), teamWeight: Number(weight) })}>{t('common.save')}</AdminButton> : null}
    >
      <SwitchRow label={t('contest.on')} help={t('contest.onHelp')} checked={enabled} onChange={setEnabled} />
      <NumberRow label={t('contest.prize')} help={t('contest.prizeHelp')} unit={t('common.egp')} value={prize} min={1} max={100000} error={bad.prize ? t('contest.badPrize') : undefined} onChange={setPrize} />
      <NumberRow label={t('contest.weight')} help={t('contest.weightHelp')} unit="%" value={weight} min={0} max={100} error={bad.weight ? t('contest.badWeight') : undefined} onChange={setWeight} />
    </SettingsSection>
  )
}
