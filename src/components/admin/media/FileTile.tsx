import { Check, Image as ImageIcon, Package, Play, Share2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../../lib/cn'
import type { MediaFile } from '../../../types/mediaLibrary'
import { focusRingClasses } from '../../ui/interactionStyles'
import { lengthText } from './format'
import { FilePicture } from './VideoTile'

const badge = 'flex items-center gap-1 rounded-full bg-black/65 px-2 py-1 text-xs leading-none text-white'

interface FileTileProps {
  file: MediaFile
  onOpen: () => void
  selected: boolean
  /** Something is already selected: a press on any picture selects too. */
  selecting: boolean
  /** Left out when nothing could be done with a selection. */
  onSelect?: () => void
}

/** A file in the grid: its picture and name. Everything else is one press away. */
export function FileTile({ file, onOpen, selected, selecting, onSelect }: FileTileProps) {
  const { t } = useTranslation()
  const title = file.partner?.name ?? file.name
  const presses = selecting && onSelect
  return (
    <li className="group relative min-w-0" data-testid="library-file">
      <button
        type="button"
        onClick={presses ? onSelect : onOpen}
        aria-label={presses ? t('admin.media.select.one', { name: title }) : t('admin.media.open', { name: title })}
        aria-pressed={presses ? selected : undefined}
        className={cn('relative block aspect-[4/5] w-full overflow-hidden rounded-2xl bg-primary-text/[0.07] ring-offset-2 ring-offset-card', selected && 'ring-2 ring-accent', focusRingClasses)}
      >
        <FilePicture file={file} className="transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
        {file.waiting ? <span className="absolute end-2 top-2 rounded-full bg-amber-300 px-2 py-1 text-xs leading-none font-semibold text-black">{t('admin.media.waiting')}</span> : null}
        <span className="absolute inset-x-2 bottom-2 flex flex-wrap items-center gap-1.5">
          {file.mime.startsWith('video/') ? <span className={badge}><Play size={10} aria-hidden fill="currentColor" />{file.duration ? <span dir="ltr">{lengthText(file.duration)}</span> : null}</span> : null}
          {file.products.length ? <span className={badge} title={t('admin.media.used.yes')}><Package size={11} aria-hidden /><span className="sr-only">{t('admin.media.used.yes')}</span>{file.products.length}</span> : null}
          {file.covers.length ? <span className={badge} title={t('admin.media.cover.on')}><ImageIcon size={11} aria-hidden /><span className="sr-only">{t('admin.media.cover.on')}</span>{file.covers.length}</span> : null}
          {file.shared ? <span className={badge} title={t('admin.media.share.on')}><Share2 size={11} aria-hidden /><span className="sr-only">{t('admin.media.share.on')}</span></span> : null}
        </span>
      </button>
      {onSelect ? (
        <button
          type="button"
          role="checkbox"
          aria-checked={selected}
          aria-label={t('admin.media.select.one', { name: title })}
          onClick={onSelect}
          className={cn(
            'absolute start-1 top-1 grid size-11 place-items-center rounded-full transition-opacity',
            !selecting && 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100',
            focusRingClasses,
          )}
        >
          <span className={cn('grid size-6 place-items-center rounded-full border-2', selected ? 'border-accent bg-accent text-on-emphasis' : 'border-white bg-black/45')}>{selected ? <Check size={14} aria-hidden strokeWidth={3} /> : null}</span>
        </button>
      ) : null}
      <p className="mt-2 px-1 text-sm text-primary-text/80" title={title}><bdi className="inline-block max-w-full truncate align-bottom">{title}</bdi></p>
      {file.task ? <p className="truncate px-1 text-xs text-secondary-text" title={file.task}>{file.task}</p> : null}
    </li>
  )
}
