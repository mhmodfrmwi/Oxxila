// Who hasn't started: one group at a time, the likeliest to come back first, and a message to that group.
import { ChevronLeft, PartyPopper, Search, Send } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import { cn } from '../../../../lib/cn'
import { focusRingClasses } from '../../../ui/interactionStyles'
import { AdminButton } from '../../ui/AdminButton'
import { adminInputClass } from '../../ui/adminInputStyles'
import { useNumFmt, usePT } from '../hub/hooks'
import { SectionCard } from '../hub/kit'
import { useMessage } from './hooks'
import { Face } from './shared'

export interface IdleItem {
  partner: string
  name: string
  code?: string | null
  avatar?: string
  /** A key under `people.group`. */
  group: string
  /** Why this partner matters, in one line. */
  line: ReactNode
}

const PAGE = 12
const SEARCH_FROM = 8

export function IdleList({ title, note, items, allDone, onOpen }: { title: string; note?: string; items: IdleItem[]; allDone: string; onOpen: (id: string) => void }) {
  const { t } = usePT()
  const num = useNumFmt()
  const message = useMessage()
  const searchId = useId()
  const groups = [...new Set(items.map((x) => x.group))]
  const [picked, setPicked] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [shown, setShown] = useState(PAGE)
  const group = picked && groups.includes(picked) ? picked : groups[0]

  if (!group) {
    return (
      <SectionCard>
        <p className="flex items-center gap-2.5 text-sm font-medium text-support-success"><PartyPopper size={18} aria-hidden /> {allDone}</p>
      </SectionCard>
    )
  }

  const inGroup = items.filter((x) => x.group === group)
  const q = query.trim().toLowerCase()
  const found = q ? inGroup.filter((x) => x.name.toLowerCase().includes(q) || (x.code ?? '').toLowerCase().includes(q)) : inGroup

  return (
    <SectionCard
      title={<>{title} <span className="font-normal tabular-nums text-primary-text/60">{num(items.length)}</span></>}
      subtitle={note}
      actions={
        message && found.length > 0 && (
          <AdminButton variant="secondary" size="sm" onClick={() => message(found)}>
            <Send size={14} className="rtl:-scale-x-100" aria-hidden />
            {t('people.message', { count: found.length, n: num(found.length) })}
          </AdminButton>
        )
      }
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div role="group" aria-label={title} className="flex flex-wrap gap-2">
          {groups.map((g) => (
            <button
              key={g}
              type="button"
              aria-pressed={g === group}
              onClick={() => { setPicked(g); setShown(PAGE) }}
              className={cn('rounded-full border px-3.5 py-1.5 text-sm transition-colors', focusRingClasses, g === group ? 'border-accent/40 bg-accent/10 font-semibold text-accent' : 'border-primary-text/10 text-primary-text/75 hover:border-primary-text/25')}
            >
              {t(`people.group.${g}`)} <span className="tabular-nums opacity-75">{num(items.filter((x) => x.group === g).length)}</span>
            </button>
          ))}
        </div>
        {inGroup.length > SEARCH_FROM && (
          <div className="relative w-full md:w-60">
            <Search size={15} aria-hidden className="pointer-events-none absolute inset-y-0 start-3 my-auto text-primary-text/50" />
            <input id={searchId} type="search" value={query} onChange={(e) => { setQuery(e.target.value); setShown(PAGE) }} placeholder={t('people.search')} aria-label={t('people.search')} className={cn(adminInputClass, 'ps-9')} />
          </div>
        )}
      </div>
      <p className="text-sm text-primary-text/65">{t(`people.groupHelp.${group}`)}</p>

      {found.length === 0 ? (
        <p className="py-4 text-center text-sm text-primary-text/65">{t('people.notFound')}</p>
      ) : (
        <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {found.slice(0, shown).map((p) => (
            <li key={p.partner}>
              <button type="button" onClick={() => onOpen(p.partner)} className={cn('group flex w-full items-center gap-3 rounded-2xl border border-primary-text/[0.08] bg-primary-text/[0.02] p-3 text-start transition-colors hover:border-accent/35 hover:bg-accent/[0.05]', focusRingClasses)}>
                <Face name={p.name} src={p.avatar} quiet={group === 'never'} />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <b className="truncate text-sm font-semibold text-primary-text group-hover:text-accent">{p.name}</b>
                  <span className="truncate text-xs text-primary-text/65">{p.line}</span>
                </span>
                <ChevronLeft size={16} aria-hidden className="shrink-0 text-primary-text/35 ltr:rotate-180" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {found.length > shown && (
        <button type="button" className={cn('self-start rounded-lg px-3 py-1.5 text-sm font-medium text-accent hover:underline', focusRingClasses)} onClick={() => setShown(found.length)}>
          {t('people.more', { n: num(found.length - shown) })}
        </button>
      )}
    </SectionCard>
  )
}
