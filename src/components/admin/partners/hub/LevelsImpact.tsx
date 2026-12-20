// "If you save now" — impact of a levels change, shown before saving and again in the confirmation.
import { useState } from 'react'
import type { ImpactEntry, LevelsPreview } from '../../../../types/partnerAdmin'
import { cn } from '../../../../lib/cn'
import { PartnerLink, Pill } from './kit'
import { tierLabel, usePT } from './hooks'

function Group({ title, entry, tone }: { title: string; entry: ImpactEntry; tone: 'success' | 'danger' | 'warning' | 'accent' }) {
  const { t } = usePT()
  const [open, setOpen] = useState(false)
  if (!entry.count) return null
  return (
    <li className="flex flex-col gap-1.5">
      <button type="button" className="flex items-center gap-2 text-start text-sm" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <Pill tone={tone}>{entry.count}</Pill>
        <span className="text-primary-text">{title}</span>
        <span className="text-xs text-accent">{open ? t('common.hide') : t('common.show')}</span>
      </button>
      {open && (
        <ul className="ms-2 flex flex-col gap-1 border-s border-primary-text/10 ps-3 text-xs text-primary-text/70">
          {entry.list.map((p) => (
            <li key={p._id} className="flex flex-wrap items-center gap-2">
              <PartnerLink id={p._id} name={p.name} className="text-xs" />
              <span dir="ltr" className="text-primary-text/45">{p.from.rate}% → {p.to.rate}%</span>
            </li>
          ))}
          {entry.count > entry.list.length && <li className="text-primary-text/45">{t('levels.more', { count: entry.count - entry.list.length })}</li>}
        </ul>
      )}
    </li>
  )
}

export function LevelsImpact({ preview, className }: { preview: LevelsPreview; className?: string }) {
  const { t, i18n } = usePT()
  const lang = i18n.language
  const nobodyMoves = preview.up.count === 0 && preview.down.count === 0
  const rateLines = preview.tiers.filter((x) => x.before && x.after && x.before.commissionRate !== x.after.commissionRate && x.partners > 0)
  return (
    <div className={cn('flex flex-col gap-3 rounded-2xl border border-accent/25 bg-accent/[0.06] p-4', className)}>
      <h3 className="text-sm font-bold text-primary-text">{t('levels.impactTitle')}</h3>
      <ul className="flex flex-col gap-2 text-sm text-primary-text/80">
        {preview.wasEnabled !== preview.enabled && (
          <li className="font-medium text-support-warning">{preview.enabled ? t('levels.turnsOn') : t('levels.turnsOff')}</li>
        )}
        {rateLines.map((x) => (
          <li key={x.key}>
            {t('levels.rateLine', {
              name: tierLabel(x, lang),
              from: x.before!.commissionRate,
              to: x.after!.commissionRate,
              count: x.partners,
            })}{' '}
            <span className={x.after!.commissionRate > x.before!.commissionRate ? 'text-support-success' : 'text-support-error'}>
              {x.after!.commissionRate > x.before!.commissionRate ? t('levels.rateUp') : t('levels.rateDown')}
            </span>
          </li>
        ))}
        {preview.tiers.filter((x) => !x.before && x.after).map((x) => (
          <li key={x.key}>{t('levels.newLevel', { name: tierLabel(x, lang) })}</li>
        ))}
        {preview.removed.map((x) => (
          <li key={x.key} className="text-support-warning">{t('levels.removedLine', { name: tierLabel(x, lang) })}</li>
        ))}
        {nobodyMoves && <li>{t('levels.nobodyMoves')}</li>}
        <Group title={t('levels.willUp')} entry={preview.up} tone="success" />
        <Group title={t('levels.willDown')} entry={preview.down} tone="danger" />
        <Group title={t('levels.rateRises')} entry={preview.rateRises} tone="accent" />
        <Group title={t('levels.rateDrops')} entry={preview.rateDrops} tone="warning" />
        <Group title={t('levels.discountChanges')} entry={preview.discountChanges} tone="accent" />
      </ul>
      <p className="text-xs text-primary-text/55">{t('levels.oldOrders')}</p>
    </div>
  )
}
