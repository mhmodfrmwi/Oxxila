import { Folder } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '../../../lib/cn'
import { focusRingClasses } from '../../ui/interactionStyles'

export const folderGridClass = 'grid gap-3 sm:grid-cols-2 xl:grid-cols-3'

export function FolderCard({ to, name, summary, children }: { to: string; name: string; summary: string; children?: ReactNode }) {
  return (
    <li>
      <Link to={to} className={cn('flex h-full items-center gap-3 rounded-2xl border border-primary-text/10 bg-primary-text/[0.025] p-4 transition-colors hover:border-accent/40 hover:bg-accent/5', focusRingClasses)}>
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent"><Folder size={20} aria-hidden /></span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-primary-text">{name}</span>
          <span className="mt-0.5 block text-xs text-secondary-text">{summary}</span>
          {children}
        </span>
      </Link>
    </li>
  )
}
