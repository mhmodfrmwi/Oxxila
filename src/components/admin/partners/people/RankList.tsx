// Everyone who took part, in order: who, how far, and what it brought them. The whole row opens the partner.
import { ChevronLeft } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { cn } from '../../../../lib/cn'
import type { ChPartnerStatus, PersonTier } from '../../../../types/partnerAdmin'
import { focusRingClasses } from '../../../ui/interactionStyles'
import { ProgressBar } from '../challenges/shared'
import { RankBadge } from '../challenges/RankBadge'
import { tierLabel, useNumFmt, usePT } from '../hub/hooks'
import { Pill } from '../hub/kit'
import { tierKeyOf } from './hooks'
import { Face } from './shared'

export interface RankItem {
  id: string
  name: string
  avatar?: string
  tier: PersonTier
  rank: number | null
  /** Under the name: when they last moved. */
  sub?: ReactNode
  /** How far they got. */
  value: ReactNode
  /** Beside it, quieter: of what. */
  of?: ReactNode
  percent?: number
  tone?: ChPartnerStatus
  /** What came out of it. */
  end?: ReactNode
}

const PAGE = 15

export function RankList({ items, onOpen }: { items: RankItem[]; onOpen: (id: string) => void }) {
  const { t, i18n } = usePT()
  const num = useNumFmt()
  const [shown, setShown] = useState(PAGE)
  return (
    <div className="flex flex-col gap-2">
      <ol className="flex flex-col gap-1.5">
        {items.slice(0, shown).map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => onOpen(p.id)}
              className={cn(
                'group grid w-full grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2.5 rounded-2xl border px-3 py-3 text-start transition-colors sm:px-4',
                'lg:grid-cols-[auto_auto_minmax(0,1.1fr)_minmax(0,1.2fr)_minmax(9rem,0.8fr)_auto] lg:gap-x-4',
                focusRingClasses,
                p.rank && p.rank <= 3 ? 'border-accent/20 bg-accent/[0.06] hover:bg-accent/10' : 'border-primary-text/[0.08] hover:bg-primary-text/[0.04]',
              )}
            >
              <RankBadge rank={p.rank} />
              <Face name={p.name} src={p.avatar} />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <b className="truncate text-[15px] font-semibold text-primary-text group-hover:text-accent">{p.name}</b>
                  {tierKeyOf(p.tier) !== 'basic' && <Pill tone="accent">{tierLabel(p.tier, i18n.language)}</Pill>}
                </span>
                {p.sub && <span className="text-xs text-primary-text/65">{p.sub}</span>}
              </span>
              <span className="flex min-w-0 flex-col gap-1.5 max-lg:order-1 max-lg:col-span-4">
                <span className="text-sm tabular-nums text-primary-text"><b className="font-semibold">{p.value}</b>{p.of && <span className="text-primary-text/65"> {p.of}</span>}</span>
                {p.percent !== undefined && <ProgressBar percent={p.percent} tone={p.tone} />}
              </span>
              <span className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm text-primary-text/75 max-lg:order-1 max-lg:col-span-4 max-lg:empty:hidden">{p.end}</span>
              <ChevronLeft size={17} aria-hidden className="text-primary-text/40 ltr:rotate-180" />
            </button>
          </li>
        ))}
      </ol>
      {items.length > shown && (
        <button type="button" className={cn('self-start rounded-lg px-3 py-1.5 text-sm font-medium text-accent hover:underline', focusRingClasses)} onClick={() => setShown(shown + PAGE)}>
          {t('people.more', { n: num(Math.min(PAGE, items.length - shown)) })}
        </button>
      )}
    </div>
  )
}
