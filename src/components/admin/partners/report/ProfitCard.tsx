// What the store keeps from the partners' sales: the sales, each thing taken off them, and what is left.
import { AlertTriangle, ArrowUpLeft, Coins, Gift, Package, Star, Trophy, Truck, Wallet } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ADMIN_PARTNER_RULES_PATH, ADMIN_PRODUCTS_PATH } from '../../../../config/routes'
import { cn } from '../../../../lib/cn'
import type { PartnersReport } from '../../../../types/partner'
import { useCT } from '../content/helpers'
import { useMoneyFmt } from '../hub/hooks'
import { IconTile, Pill, SectionCard } from '../hub/kit'
import { Roi } from './parts'

const COSTS = [
  { key: 'goods', icon: Package },
  { key: 'commission', icon: Wallet },
  { key: 'rewards', icon: Trophy },
  { key: 'points', icon: Star },
  { key: 'free', icon: Gift },
  { key: 'shipping', icon: Truck },
] as const

export function ProfitCard({ profit }: { profit: NonNullable<PartnersReport['profit']> }) {
  const { t, num, lang } = useCT()
  const money = useMoneyFmt()
  const { missing, complete, net } = profit
  const loss = net != null && net < 0
  const top = Math.max(profit.sales, ...COSTS.map((c) => profit[c.key]), 1)

  return (
    <SectionCard title={t('report.profit.title')} subtitle={t('report.profit.subtitle')} actions={<Pill tone="neutral">{t('report.profit.onlyCosts')}</Pill>}>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)]">
        <div className={cn('flex flex-col justify-center gap-3 rounded-2xl p-5', !complete ? 'bg-support-warning/10' : loss ? 'bg-support-error/10' : 'bg-support-success/10')}>
          <IconTile tone={!complete ? 'warning' : loss ? 'danger' : 'success'} className="size-11">{complete ? <Coins size={20} /> : <AlertTriangle size={20} />}</IconTile>
          <div>
            <p className="text-sm text-primary-text/70">{t('report.profit.net')}</p>
            <p className="text-3xl font-bold leading-tight tabular-nums text-primary-text">{net == null ? t('report.incomplete') : <bdi>{money(net)}</bdi>}</p>
          </div>
          {complete ? (
            profit.roi != null && <p className="flex flex-wrap items-center gap-2 text-sm text-primary-text/70"><Roi value={profit.roi} label />{t('report.profit.roiHelp', { paid: money(profit.paid) })}</p>
          ) : (
            <p className="text-sm leading-6 text-primary-text/80">{t('report.profit.missingText')}</p>
          )}
        </div>

        <ul className="flex flex-col gap-3.5">
          <Row icon={<Coins size={16} />} label={t('report.profit.sales')} value={money(profit.sales)} share={profit.sales / top} strong />
          {COSTS.map(({ key, icon: Icon }) => {
            const partial = key in profit.partial && profit.partial[key as keyof typeof profit.partial]
            return (
              <Row key={key} icon={<Icon size={16} />} label={t(`report.profit.${key}`)} share={profit[key] / top} partial={partial ? t('report.partial') : undefined} value={profit[key] ? <bdi>{money(-profit[key])}</bdi> : partial ? '—' : money(0)} />
            )
          })}
        </ul>
      </div>

      {missing.products.length > 0 && (
        <div className="flex flex-col gap-2 rounded-2xl border border-support-warning/25 bg-support-warning/10 p-4">
          <p className="text-sm font-semibold text-primary-text">{t('report.profit.noCost', { count: missing.products.length, n: num(missing.products.length) })}</p>
          <ul className="flex flex-wrap gap-2">
            {missing.products.slice(0, 12).map((p) => (
              <li key={p._id}>
                <Link to={`${ADMIN_PRODUCTS_PATH}?open=${encodeURIComponent(p._id)}`} className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-card px-3 py-1.5 text-sm text-primary-text ring-1 ring-inset ring-primary-text/10 hover:text-accent">
                  {(lang === 'ar' ? p.nameAr || p.nameEn : p.nameEn || p.nameAr) || t('report.profit.goneProduct')}
                  <ArrowUpLeft size={14} aria-hidden className="ltr:-scale-x-100" />
                </Link>
              </li>
            ))}
            {missing.products.length > 12 && <li className="self-center text-sm text-primary-text/70">{t('report.profit.more', { n: num(missing.products.length - 12) })}</li>}
          </ul>
        </div>
      )}
      <ul className="flex flex-col gap-1 text-xs leading-5 text-primary-text/70">
        {missing.shipping > 0 && <li>{t('report.profit.noShipping', { count: missing.shipping, n: num(missing.shipping) })}</li>}
        {profit.estimated > 0 && <li>{t('report.profit.estimated', { count: profit.estimated, n: num(profit.estimated) })}</li>}
        {profit.pointsCount > 0 && <li>{profit.pointValue.value == null ? t('report.profit.noPointValue', { n: num(profit.pointsCount) }) : t(`report.profit.pointsFrom_${profit.pointValue.source}`, { n: num(profit.pointsCount), v: num(profit.pointValue.value) })} <Link to={ADMIN_PARTNER_RULES_PATH} className="font-medium text-accent hover:underline">{t('report.profit.setPoint')}</Link></li>}
        <li>{t('report.profit.how')}</li>
      </ul>
    </SectionCard>
  )
}

function Row({ icon, label, value, share, strong, partial }: { icon: React.ReactNode; label: string; value: React.ReactNode; share: number; strong?: boolean; partial?: string }) {
  return (
    <li className="flex items-center gap-3">
      <IconTile tone={strong ? 'accent' : 'neutral'}>{icon}</IconTile>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
          <span className={cn('text-primary-text', strong && 'font-semibold')}>{label}{partial && <span className="ms-2 text-xs font-medium text-support-warning">{partial}</span>}</span>
          <span className="font-semibold tabular-nums text-primary-text">{value}</span>
        </p>
        <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-primary-text/[0.07]">
          <span className={cn('block h-full rounded-full', strong ? 'bg-accent' : 'bg-primary-text/35')} style={{ width: `${Math.max(0, Math.min(1, share)) * 100}%` }} />
        </span>
      </div>
    </li>
  )
}
