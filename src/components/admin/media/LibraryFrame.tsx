import { ArrowRight, Clapperboard, Folder, FolderOpen, Images, Users, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { ADMIN_MEDIA_PATH, adminLibraryFolderPath } from '../../../config/routes'
import { cn } from '../../../lib/cn'
import { focusRingClasses } from '../../ui/interactionStyles'
import type { MediaSource } from '../../../types/mediaLibrary'
import { AdminPageHeader } from '../layout/AdminPageHeader'
import { Segmented } from '../partners/hub/kit'
import type { LibraryNavData } from './libraryNav'

export type LibrarySection = 'all' | MediaSource
const sectionPath = (section: LibrarySection) => (section === 'all' ? ADMIN_MEDIA_PATH : `${ADMIN_MEDIA_PATH}?tab=${section}`)

function Row({ to, icon: Icon, label, count, on, inner }: { to: string; icon: LucideIcon; label: string; count?: number; on: boolean; inner?: boolean }) {
  return (
    <li>
      <Link
        to={to}
        aria-current={on ? 'page' : undefined}
        className={cn(
          'flex min-h-10 items-center gap-2.5 rounded-xl px-3 text-sm transition-colors',
          inner && 'ms-3',
          on ? 'bg-accent/12 font-semibold text-primary-text' : 'text-primary-text/75 hover:bg-primary-text/[0.05] hover:text-primary-text',
          focusRingClasses,
        )}
      >
        <Icon size={16} aria-hidden className={cn('shrink-0', on ? 'text-accent' : 'text-secondary-text')} />
        <span className="min-w-0 flex-1 truncate" title={label}>{label}</span>
        {count != null ? <span className="text-xs text-secondary-text tabular-nums">{count}</span> : null}
      </Link>
    </li>
  )
}

const heading = 'px-3 pt-4 pb-1 text-xs font-semibold text-secondary-text'

interface LibraryFrameProps {
  nav: LibraryNavData
  section: LibrarySection
  /** The open store or partner folder, when it is not a whole section. */
  folder?: string
  toolbar?: ReactNode
  children: ReactNode
}

/** The library: its title and sections, then one panel with a toolbar, the folders on the side, and what is open. */
export function LibraryFrame({ nav, section, folder, toolbar, children }: LibraryFrameProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const active = folder || section
  const both = nav.seesStore && nav.seesPartners
  return (
    <>
    <AdminPageHeader
      title={t('admin.media.title')}
      subtitle={t('admin.media.subtitle')}
      actions={
        both ? (
          <Segmented<LibrarySection>
            label={t('admin.media.source.label')}
            value={section}
            onChange={(next) => navigate(sectionPath(next))}
            options={(['all', 'store', 'partners'] as const).map((value) => ({
              value,
              label: <>{t(`admin.media.source.${value}`)}{nav.counts[value] != null ? <span className="ms-1.5 hidden text-xs opacity-75 tabular-nums sm:inline">{nav.counts[value]}</span> : null}</>,
            }))}
          />
        ) : undefined
      }
    />
    <div className="admin-glass-strong rounded-3xl p-3 sm:p-6">
      {toolbar ? <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">{toolbar}</div> : null}
      <div className="lg:grid lg:grid-cols-[14.5rem_minmax(0,1fr)] lg:gap-7">
        <nav aria-label={t('admin.media.nav.label')} className="hidden lg:sticky lg:top-28 lg:block lg:max-h-[calc(100dvh-9rem)] lg:self-start lg:overflow-y-auto">
          <ul className="flex flex-col gap-0.5">
            {both ? <Row to={sectionPath('all')} icon={Images} label={t('admin.media.nav.all')} count={nav.counts.all} on={active === 'all'} /> : null}
            {nav.seesStore ? <Row to={sectionPath('store')} icon={Clapperboard} label={t('admin.media.source.store')} count={nav.counts.store} on={active === 'store'} /> : null}
            {nav.seesPartners ? <Row to={sectionPath('partners')} icon={Users} label={t('admin.media.source.partners')} count={nav.counts.partners} on={active === 'partners'} /> : null}
          </ul>
          {nav.folders?.length ? (
            <>
              <h2 className={heading}>{t('admin.media.nav.folders')}</h2>
              <ul className="flex flex-col gap-0.5">
                {nav.folders.map((folder) => <Row key={folder._id} inner to={`${ADMIN_MEDIA_PATH}?folder=${folder._id}`} icon={active === folder._id ? FolderOpen : Folder} label={folder.name} count={folder.files} on={active === folder._id} />)}
              </ul>
            </>
          ) : null}
          {nav.partnerFolders.length ? (
            <>
              <h2 className={heading}>{t('admin.media.nav.partnerFolders')}</h2>
              <ul className="flex flex-col gap-0.5">
                {nav.partnerFolders.map((folder) => <Row key={folder.key} inner to={adminLibraryFolderPath('partner', folder.key)} icon={active === folder.key ? FolderOpen : Folder} label={folder.label} count={folder.count} on={active === folder.key} />)}
              </ul>
            </>
          ) : null}
        </nav>
        <div className="flex min-w-0 flex-col gap-5">{children}</div>
      </div>
    </div>
    </>
  )
}

/** The open place's name, and what can be done with it as a whole. On small screens, also the way back. */
export function LibraryPlace({ title, note, back, actions }: { title: string; note?: string; back?: { to: string; label: string }; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      {back ? (
        <Link to={back.to} className={cn('flex min-h-9 items-center gap-1.5 self-start rounded-lg text-sm font-medium text-accent hover:underline lg:hidden', focusRingClasses)}>
          <ArrowRight size={14} aria-hidden className="ltr:rotate-180" />
          {back.label}
        </Link>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h2 className="text-lg font-bold break-words text-primary-text">{title}</h2>
          {note ? <p className="mt-0.5 text-xs text-secondary-text">{note}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </div>
  )
}
