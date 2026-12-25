// Saved groups to choose from: add everyone of one to a hand-picked list, or pick the one a message goes to.
import { Check, Plus } from 'lucide-react'
import { useState } from 'react'
import { listGroups } from '../../../../api/partnerAutomation'
import { cn } from '../../../../lib/cn'
import type { GroupMember, PartnerGroup } from '../../../../types/partnerAutomation'
import { focusRingClasses } from '../../../ui/interactionStyles'
import { useApi, useNumFmt, usePT } from '../hub/hooks'
import { IconTile } from '../hub/kit'
import { AvatarStack } from '../messages/MessageParts'
import { groupLook } from './look'

export function FromGroup({ onAdd }: { onAdd: (people: GroupMember[]) => void }) {
  const { t } = usePT()
  const num = useNumFmt()
  const { data } = useApi((signal) => listGroups(signal), [])
  const [added, setAdded] = useState<PartnerGroup | null>(null)
  if (!data?.length) return null
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-primary-text/[0.04] p-3">
      <span className="text-sm font-medium text-primary-text">{t('groups.addFrom')}</span>
      <div className="flex flex-wrap gap-2">
        {data.map((g) => {
          const { icon: Icon } = groupLook(g.rules)
          const on = added?._id === g._id
          return (
            <button
              key={g._id} type="button" disabled={!g.count}
              onClick={() => {
                onAdd(g.members)
                setAdded(g)
              }}
              className={cn('inline-flex min-h-9 max-w-full items-center gap-2 rounded-full border px-3 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50', focusRingClasses, on ? 'border-accent bg-accent/15 text-accent' : 'border-primary-text/15 bg-card text-primary-text enabled:hover:border-accent/50')}
            >
              <Icon size={15} aria-hidden className="shrink-0" />
              <span className="truncate">{g.name}</span>
              <span className="tabular-nums opacity-75">{num(g.count)}</span>
              {on ? <Check size={14} aria-hidden /> : <Plus size={14} aria-hidden />}
            </button>
          )
        })}
      </div>
      <p className="text-xs leading-5 text-secondary-text" aria-live="polite">{added ? t('groups.added', { name: added.name, n: num(added.count) }) : t('groups.addFromHelp')}</p>
    </div>
  )
}

/** One saved group out of the list. */
export function GroupChoice({ groups, value, label, onChange }: { groups: PartnerGroup[]; value: string; label: string; onChange: (id: string) => void }) {
  const { t } = usePT()
  const num = useNumFmt()
  return (
    <div role="radiogroup" aria-label={label} className="grid max-h-72 gap-2 overflow-y-auto p-0.5 sm:grid-cols-2">
      {groups.map((g) => {
        const { icon: Icon, tone } = groupLook(g.rules)
        const on = g._id === value
        return (
          <button key={g._id} type="button" role="radio" aria-checked={on} onClick={() => onChange(g._id)} className={cn('flex items-center gap-3 rounded-xl border p-3 text-start transition-colors', focusRingClasses, on ? 'border-accent bg-accent/10' : 'border-primary-text/10 hover:border-accent/40')}>
            <IconTile tone={tone}><Icon size={17} /></IconTile>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-primary-text">{g.name}</span>
              <span className="block text-xs text-primary-text/70">{t('groups.count', { count: g.count, n: num(g.count) })}</span>
            </span>
            {on ? <Check size={17} className="shrink-0 text-accent" aria-hidden /> : <AvatarStack people={g.members.slice(0, 2)} total={Math.min(g.count, 2)} />}
          </button>
        )
      })}
    </div>
  )
}
