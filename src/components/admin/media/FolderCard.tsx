import { Folder } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { cn } from '../../../lib/cn'
import { focusRingClasses } from '../../ui/interactionStyles'
import { AdminButton } from '../ui/AdminButton'

const SHOWN = 6

/** Folders above the files; the first ones, so the files stay in sight. */
export function FolderCards<T>({ rows, label, children }: { rows: readonly T[]; label: string; children: (row: T) => ReactNode }) {
  const { t } = useTranslation()
  const [all, setAll] = useState(false)
  return (
    <div className="flex flex-col items-start gap-2">
      <ul aria-label={label} className="grid w-full grid-cols-2 gap-2 sm:gap-2.5 xl:grid-cols-3">{(all ? rows : rows.slice(0, SHOWN)).map(children)}</ul>
      {rows.length > SHOWN ? <AdminButton size="sm" variant="ghost" aria-expanded={all} onClick={() => setAll(!all)}>{all ? t('admin.media.nav.fewer') : t('admin.media.nav.showAll', { n: rows.length })}</AdminButton> : null}
    </div>
  )
}

export function FolderCard({ to, name, summary, children }: { to: string; name: string; summary: string; children?: ReactNode }) {
  return (
    <li>
      <Link to={to} className={cn('flex h-full flex-wrap items-center gap-2.5 rounded-2xl bg-primary-text/[0.04] p-2.5 sm:gap-3 sm:p-3.5 transition-colors hover:bg-accent/10', focusRingClasses)}>
        <span className="grid size-9 shrink-0 sm:size-10 place-items-center rounded-full bg-accent/12 text-accent"><Folder size={18} aria-hidden /></span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-primary-text" title={name}>{name}</span>
          <span className="mt-0.5 block text-xs text-secondary-text">{summary}</span>
        </span>
        {children}
      </Link>
    </li>
  )
}
