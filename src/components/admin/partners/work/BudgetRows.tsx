// Budgets of what runs now: each line opens its campaign or challenge, shows how much of the limit is gone, and says what needs a decision with the button that settles it.
import { ArrowLeft, Trophy, TriangleAlert, Wallet } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { setChallengeBudget } from '../../../../api/partnerAdmin'
import { setCampaignBudget } from '../../../../api/partnerWork.admin'
import { adminCampaignPath, adminChallengePath } from '../../../../config/routes'
import { cn } from '../../../../lib/cn'
import type { ReviewWorkRow } from '../../../../types/partnerWorkAdmin'
import { focusRingClasses } from '../../../ui/interactionStyles'
import { AdminButton } from '../../ui/AdminButton'
import { adminButtonClasses } from '../../ui/adminButtonStyles'
import { EmptyState } from '../../ui/EmptyState'
import { ProgressBar } from '../challenges/shared'
import { useChLabels } from '../challenges/labels'
import { IconTile, SectionCard } from '../hub/kit'
import { NumberTiles } from '../people/shared'
import { BudgetDialog, type BudgetField } from './approval'
import { CAMPAIGN_TYPES } from './campaignTypes'
import { useDo, useWork } from './helpers'
import { CampaignStatePill } from './shared'

const isWaiting = (r: ReviewWorkRow) => r.approval?.state === 'waiting'
const pageOf = (r: ReviewWorkRow) => (r.type === 'campaign' ? adminCampaignPath(r._id) : adminChallengePath(r._id))
/** What a budget can be set for, by what it gives. */
const gives = (r: ReviewWorkRow, k: 'cash' | 'points') => (r.levels ?? []).some((l) => l.rewardType === k)

export function BudgetRows({ rows, money: showMoney, canApprove, onChanged }: { rows: ReviewWorkRow[]; money: boolean; canApprove: boolean; onChanged: () => void }) {
  const { t, pick, money, num } = useWork()
  const [setting, setSetting] = useState<ReviewWorkRow | null>(null)
  const { busy, run } = useDo(onChanged)
  if (!rows.length) return <SectionCard><EmptyState bare title={t('wr.empty')} /></SectionCard>
  const waits = rows.filter((r) => isWaiting(r) || r.warnings.length > 0)
  const fine = rows.filter((r) => !waits.includes(r))
  const sum = (of: (r: ReviewWorkRow) => number | undefined) => rows.reduce((n, r) => n + (of(r) ?? 0), 0)

  const points = (n: number) => t('ch.reward.points', { value: num(n) })
  const fieldsOf = (r: ReviewWorkRow): BudgetField[] => {
    if (r.type === 'challenge') {
      return (['cash', 'points'] as const).filter((k) => gives(r, k)).map((k) => ({ key: k, value: r.budget?.[k] ?? null, help: t('work.budget.usedPrizes', { v: k === 'cash' ? money(r.used?.cash ?? 0) : points(r.used?.points ?? 0) }) }))
    }
    if (r.kind === 'boost') return [{ key: 'cash', value: r.budget?.cash ?? null, help: t('work.budget.usedBoost', { v: money(r.used?.cash ?? 0) }) }]
    return [
      { key: 'cash', value: r.budget?.cash ?? null, help: t('work.budget.maxCash', { v: money(r.max?.cash ?? 0) }) },
      ...(r.max?.units ? [{ key: 'units' as const, value: r.budget?.units ?? null, help: t('work.budget.maxUnits', { n: num(r.max.units) }) }] : []),
    ]
  }
  const list = (items: ReviewWorkRow[]) => (
    <SectionCard className="!gap-0 !p-0"><ul>{items.map((r) => <Row key={r._id} r={r} showMoney={showMoney} canApprove={canApprove} onBudget={() => setSetting(r)} />)}</ul></SectionCard>
  )

  return (
    <>
      {showMoney && (
        <NumberTiles
          tiles={[
            { label: t('wr.used'), value: money(sum((r) => r.used?.cash)) },
            { label: t('wr.paid'), value: money(sum((r) => r.paid)) },
            { label: t('wr.g_waiting'), value: num(waits.length), tone: waits.length ? 'warning' : undefined },
          ]}
        />
      )}
      {waits.length > 0 && <Group title={t('wr.g_waiting')} count={num(waits.length)}>{list(waits)}</Group>}
      {fine.length > 0 && <Group title={t('wr.g_fine')} count={num(fine.length)}>{list(fine)}</Group>}
      {setting && (
        <BudgetDialog
          name={pick(setting.titleAr, setting.titleEn)}
          fields={fieldsOf(setting)}
          busy={busy !== null}
          onClose={() => setSetting(null)}
          onSave={(v) =>
            void run(
              'budget',
              () => (setting.type === 'campaign' ? setCampaignBudget(setting._id, { cash: v.cash ?? null, units: v.units ?? null }) : setChallengeBudget(setting._id, { cash: v.cash ?? null, points: v.points ?? null })),
              t('work.toast.saved'),
            ).then((ok) => ok && setSetting(null))
          }
        />
      )}
    </>
  )
}

const Group = ({ title, count, children }: { title: string; count: string; children: ReactNode }) => (
  <section className="flex flex-col gap-2.5">
    <h2 className="text-base font-bold text-primary-text">{title} <span className="font-normal tabular-nums text-primary-text/60">{count}</span></h2>
    {children}
  </section>
)

/** Alerts a new limit settles; the rest are settled on the page of the campaign or challenge itself. */
const BY_BUDGET = ['overBudget', 'spent']

function Row({ r, showMoney, canApprove, onBudget }: { r: ReviewWorkRow; showMoney: boolean; canApprove: boolean; onBudget: () => void }) {
  const { t, pick, num, date } = useWork()
  const { reward } = useChLabels()
  const campaign = r.type === 'campaign'
  const type = campaign ? CAMPAIGN_TYPES.find((x) => x.key === r.kind) : null
  const Icon = type?.icon ?? Trophy
  const waiting = isWaiting(r)
  const facts = [
    campaign ? t(`work.kind.${r.kind}`) : `${t('wr.challenge')} ${t(`ch.period.${r.period}`)}`,
    campaign && r.places ? t('wr.chosen', { n: num(r.chosen ?? 0), of: num(r.places) }) : '',
    ...(r.levels ?? []).filter((l) => l.value !== null).map((l) => reward({ rewardType: l.rewardType, value: l.value! })),
    r.held ? t('work.types.held', { n: num(r.held) }) : '',
    r.endsAt ? t('wr.ends', { d: date(r.endsAt) }) : '',
  ].filter(Boolean)
  const alerts = [
    ...(waiting ? [{ key: 'waiting', text: r.approval?.askedBy ? t('wr.askedBy', { name: r.approval.askedBy.name, d: date(r.approval.askedAt) }) : t('work.todo.waitApproval') }] : []),
    ...r.warnings.map((key) => ({ key, text: t(`wr.warn.${key}`) })),
  ]
  return (
    <li className="relative border-t border-primary-text/10 px-4 py-4 transition-colors first:border-t-0 hover:bg-primary-text/[0.03] sm:px-5">
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-3 lg:grid-cols-[auto_minmax(0,1.2fr)_minmax(0,1fr)_auto]">
        {type ? <span className={cn('flex size-9 items-center justify-center rounded-xl', type.tile)}><Icon size={18} aria-hidden /></span> : <IconTile><Icon size={18} /></IconTile>}
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2">
            <Link to={pageOf(r)} className={cn('rounded text-[15px] font-semibold text-primary-text after:absolute after:inset-0 hover:text-accent', focusRingClasses)}>{pick(r.titleAr, r.titleEn)}</Link>
            <CampaignStatePill status={r.status} />
          </p>
          <p className="mt-0.5 text-xs leading-5 text-primary-text/70">{facts.join(' · ')}</p>
        </div>
        {showMoney && <div className="min-w-0 max-lg:order-1 max-lg:col-span-3"><Spend r={r} canApprove={canApprove} onBudget={onBudget} /></div>}
        <ArrowLeft size={16} aria-hidden className="text-primary-text/40 max-lg:col-start-3 ltr:rotate-180" />
      </div>
      {alerts.map((a) => (
        <div key={a.key} className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl bg-support-warning/[0.09] px-3.5 py-2.5">
          <p className="flex min-w-0 items-center gap-2 text-sm text-primary-text"><TriangleAlert size={15} aria-hidden className="shrink-0 text-support-warning" />{a.text}</p>
          {BY_BUDGET.includes(a.key) ? (
            canApprove && <AdminButton size="sm" className="relative z-10" onClick={onBudget}>{t(`wr.fix.${a.key}`)}</AdminButton>
          ) : (
            <Link to={pageOf(r)} className={cn(adminButtonClasses({ size: 'sm', variant: a.key === 'waiting' && canApprove ? 'primary' : 'secondary' }), 'relative z-10')}>{t(a.key === 'waiting' && !canApprove ? 'wr.fix.look' : `wr.fix.${a.key}`)}</Link>
          )}
        </div>
      ))}
    </li>
  )
}

/** How much of the limit is gone; with no limit, a quiet line and the button that sets one. */
function Spend({ r, canApprove, onBudget }: { r: ReviewWorkRow; canApprove: boolean; onBudget: () => void }) {
  const { t, money, num } = useWork()
  const points = (n: number) => t('ch.reward.points', { value: num(n) })
  const paid = r.paid ? <span className="text-xs text-primary-text/70">{t('wr.paidLine', { v: money(r.paid) })}</span> : null
  const limits = [
    ...(r.budget?.cash != null ? [{ key: 'cash', used: r.used?.cash ?? 0, max: r.budget.cash, text: money }] : []),
    ...(r.budget?.points != null ? [{ key: 'points', used: r.used?.points ?? 0, max: r.budget.points, text: points }] : []),
  ]
  if (limits.length > 0) {
    return (
      <div className="flex flex-col gap-2">
        {limits.map((l) => {
          const share = l.max > 0 ? (l.used / l.max) * 100 : 100
          return (
            <div key={l.key} className="flex flex-col gap-1.5">
              <span className="text-sm tabular-nums text-primary-text"><b className="font-semibold">{l.text(l.used)}</b> <span className="text-primary-text/65">{t('ch.table.ofGoal', { goal: l.text(l.max) })}</span></span>
              <ProgressBar percent={share} tone={share >= 90 ? 'close' : undefined} />
            </div>
          )
        })}
        {paid}
      </div>
    )
  }
  if (r.type === 'challenge' && !gives(r, 'cash') && !gives(r, 'points')) return <p className="text-sm text-primary-text/70">{t('wr.onlyBoost')}</p>
  const spent = [r.used?.cash ? money(r.used.cash) : '', r.used?.points ? points(r.used.points) : ''].filter(Boolean).join(' · ')
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
      <span className="flex min-w-0 flex-col gap-0.5 text-sm text-primary-text/75">
        <span>{r.limited ? t('wr.noCash') : t(r.max?.cash ? 'wr.noLimitMax' : 'wr.noLimit', { v: money(r.max?.cash ?? 0) })}</span>
        {spent && <span className="text-xs">{t('wr.usedLine', { v: spent })}</span>}
        {paid}
      </span>
      {canApprove && !r.limited && (
        <AdminButton size="sm" variant="secondary" className="relative z-10 shrink-0" onClick={onBudget}><Wallet size={14} aria-hidden /> {t('wr.setLimit')}</AdminButton>
      )}
    </div>
  )
}
