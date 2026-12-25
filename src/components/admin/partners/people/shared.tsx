// Small pieces the lists of partners share: the face, the numbers on top, and the switch between two pages.
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '../../../../lib/cn'
import { focusRingClasses } from '../../../ui/interactionStyles'
import { AdminInitialsAvatar } from '../../ui/AdminInitialsAvatar'
import { GlassCard } from '../../ui/GlassCard'

const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((x) => x[0]).join(' ')
const FACE = { sm: 'size-8', md: 'size-11', lg: 'size-14' } as const

/** The partner's picture, else the first letters of the name. */
export function Face({ name, src, size = 'md', quiet }: { name: string; src?: string | null; size?: keyof typeof FACE; quiet?: boolean }) {
  if (src) return <img src={src} alt="" loading="lazy" className={cn('shrink-0 rounded-full object-cover', FACE[size])} />
  return <AdminInitialsAvatar initials={size === 'sm' ? name.trim().charAt(0) : initials(name)} className={cn(FACE[size], size === 'lg' ? 'text-base' : 'text-xs', quiet && 'bg-primary-text/[0.07] text-primary-text/65')} />
}

/** The faces of the first few, for a card. */
export function Faces({ people }: { people: { partner: string; name: string; avatar?: string }[] }) {
  return (
    <span className="flex shrink-0 items-center gap-1" aria-hidden>
      {people.map((p) => <Face key={p.partner} name={p.name} src={p.avatar} size="sm" />)}
    </span>
  )
}

export interface NumberTile {
  label: ReactNode
  value: ReactNode
  tone?: 'success' | 'accent' | 'warning'
}
const NUMBER = { success: 'text-support-success', accent: 'text-accent', warning: 'text-support-warning' }

/** What happened, in a few numbers. */
export function NumberTiles({ tiles }: { tiles: NumberTile[] }) {
  return (
    <dl className={cn('grid grid-cols-2 gap-3', tiles.length === 3 ? 'sm:grid-cols-3' : 'lg:grid-cols-4')}>
      {tiles.map((x, i) => (
        <GlassCard key={i} strong padding="none" className={cn('flex min-w-0 flex-col-reverse justify-end gap-0.5 px-4 py-3.5', tiles.length === 3 && i === 2 && 'max-sm:col-span-2')}>
          <dd className={cn('text-xl font-bold tabular-nums sm:text-2xl', x.tone ? NUMBER[x.tone] : 'text-primary-text')}>{x.value}</dd>
          <dt className="text-xs text-primary-text/70 sm:text-sm">{x.label}</dt>
        </GlassCard>
      ))}
    </dl>
  )
}

/** Two pages of one section, side by side. */
export function PageSwitch({ label, items }: { label: string; items: { to: string; label: string; on: boolean }[] }) {
  return (
    <nav aria-label={label} className="inline-flex self-start rounded-xl border border-primary-text/10 bg-primary-text/[0.04] p-1">
      {items.map((x) => (
        <Link
          key={x.to}
          to={x.to}
          aria-current={x.on ? 'page' : undefined}
          className={cn('rounded-[9px] px-4 py-1.5 text-sm font-medium transition-colors', focusRingClasses, x.on ? 'bg-accent text-on-emphasis' : 'text-primary-text/70 hover:text-primary-text')}
        >
          {x.label}
        </Link>
      ))}
    </nav>
  )
}
