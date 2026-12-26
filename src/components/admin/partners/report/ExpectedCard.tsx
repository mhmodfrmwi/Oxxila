// What is final next to what is still expected: the same lines on both sides, and the orders behind them.
import { CircleCheck, Hourglass } from 'lucide-react'
import type { PartnersReport, ProfitLine } from '../../../../types/partner'
import { cn } from '../../../../lib/cn'
import { useCT } from '../content/helpers'
import { useMoneyFmt } from '../hub/hooks'
import { IconTile, SectionCard } from '../hub/kit'
import { Net } from './parts'

const COSTS = ['goods', 'commission', 'rewards', 'points', 'free', 'shipping'] as const

export function ExpectedCard({ profit, standing }: { profit: NonNullable<PartnersReport['profit']>; standing: PartnersReport['standing'] }) {
  const { t, num } = useCT()
  const money = useMoneyFmt()
  const cell = 'px-3 py-2.5 text-end tabular-nums'
  return (
    <SectionCard title={t('report.split.title')} subtitle={t('report.split.subtitle')}>
      <div className="grid gap-4 md:grid-cols-2">
        <Side icon={<CircleCheck size={18} />} tone="success" label={t('report.split.realised')} help={t('report.split.realisedHelp')} line={profit.realised} />
        <Side icon={<Hourglass size={18} />} tone="neutral" label={t('report.split.expected')} help={t('report.split.expectedHelp')} line={profit.expected} />
      </div>
      <div className="overflow-x-auto rounded-2xl border border-primary-text/10">
        <table className="w-full min-w-[460px] text-sm text-primary-text">
          <caption className="px-3 pt-3 pb-1 text-start text-sm font-semibold">{t('report.split.orders')}</caption>
          <thead className="text-xs text-primary-text/70"><tr><th scope="col" className="px-3 py-2 text-start font-medium">{t('report.split.state')}</th>{(['orders', 'sales', 'commission'] as const).map((k) => <th key={k} scope="col" className="px-3 py-2 text-end font-medium">{t(`report.col.${k}`)}</th>)}</tr></thead>
          <tbody>
            {standing.map((s) => (
              <tr key={s.state} className={cn('border-t border-primary-text/[0.07]', s.state === 'reversed' && 'text-primary-text/65')}>
                <th scope="row" className="px-3 py-2.5 text-start font-normal">{t(`report.split.${s.state}`)}</th>
                <td className={cell}>{num(s.orders)}</td><td className={cell}>{money(s.sales)}</td><td className={cell}>{money(s.commission)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs leading-5 text-primary-text/70">{t('report.split.how')}</p>
    </SectionCard>
  )
}

function Side({ icon, tone, label, help, line }: { icon: React.ReactNode; tone: 'success' | 'neutral'; label: string; help: string; line: ProfitLine }) {
  const { t } = useCT()
  const money = useMoneyFmt()
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-primary-text/10 p-4" aria-label={label}>
      <div className="flex items-start gap-3">
        <IconTile tone={tone}>{icon}</IconTile>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-bold text-primary-text">{label}</h3>
          <p className="text-xs leading-5 text-primary-text/70">{help}</p>
        </div>
        <p className="text-xl font-bold tabular-nums"><Net value={line.net} /></p>
      </div>
      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 text-sm text-primary-text">
        <dt>{t('report.profit.sales')}</dt><dd className="text-end font-semibold tabular-nums">{money(line.sales)}</dd>
        {COSTS.map((k) => {
          const partial = k in line.partial && line.partial[k as keyof ProfitLine['partial']]
          return [<dt key={`${k}t`} className="text-primary-text/75">{t(`report.profit.${k}`)}{partial ? <span className="ms-2 text-xs font-medium text-support-warning">{t('report.partial')}</span> : null}</dt>, <dd key={k} className="text-end tabular-nums"><bdi>{line[k] || !partial ? money(-line[k] || 0) : '—'}</bdi></dd>]
        })}
      </dl>
    </section>
  )
}
